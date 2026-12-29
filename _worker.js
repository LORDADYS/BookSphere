const SESSION_COOKIE = "bs_session";
const SESSION_SECONDS = 365 * 24 * 60 * 60;
const RENEW_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const PBKDF2_ITERATIONS = 100000;
const encoder = new TextEncoder();

function json(data, status = 200, headers = {}) {
  const h = new Headers(headers);
  h.set("Content-Type", "application/json; charset=utf-8");
  if (!h.has("Cache-Control")) h.set("Cache-Control", "no-store");
  h.set("X-Content-Type-Options", "nosniff");
  return new Response(JSON.stringify(data), { status, headers: h });
}

function base64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}

function hex(bytes) {
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(value) {
  return hex(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}

async function derivePbkdf2(secret, salt, iterations) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    key,
    256
  );
  return new Uint8Array(bits);
}

async function hashSecret(secret, setStage = () => {}) {
  setStage("salt");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  setStage("derive-pbkdf2");
  const derived = await derivePbkdf2(secret, salt, PBKDF2_ITERATIONS);
  setStage("encode-hash");
  return `pbkdf2-sha256$${PBKDF2_ITERATIONS}$${base64url(salt)}$${base64url(derived)}`;
}

async function verifySecret(secret, stored) {
  try {
    const [scheme, iterationsText, saltText, expectedText] = stored.split("$");
    if (scheme !== "pbkdf2-sha256") return false;
    const iterations = Number(iterationsText);
    if (!Number.isInteger(iterations) || iterations < 100000 || iterations > 1000000) return false;
    const actual = await derivePbkdf2(secret, fromBase64url(saltText), iterations);
    const expected = fromBase64url(expectedText);
    if (actual.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
    return diff === 0;
  } catch {
    return false;
  }
}

function getCookie(request, name) {
  const cookie = request.headers.get("Cookie") || "";
  for (const part of cookie.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return "";
}

function sessionCookie(token, expiresAt) {
  const maxAge = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
  return `${SESSION_COOKIE}=${token}; Path=/; Max-Age=${maxAge}; Expires=${expiresAt.toUTCString()}; HttpOnly; Secure; SameSite=Lax`;
}

function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax`;
}

function normalize(value) {
  return String(value || "").trim().toLowerCase();
}

async function readJson(request) {
  const type = request.headers.get("Content-Type") || "";
  if (!type.toLowerCase().includes("application/json")) return null;
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function getSession(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token || token.length < 30 || token.length > 100) return null;
  const tokenHash = await sha256(token);
  const now = new Date();
  const shared = await env.ACCOUNTS_DB.prepare(
    "SELECT id AS session_id, admin_user_id AS user_id, login, author_today_nickname, 'admin' AS role, 'active' AS status, expires_at, 1 AS is_shared_admin FROM admin_sessions WHERE token_hash = ? AND admin_user_id = 1 AND lower(login) = 'vitya-pupkin' AND expires_at > ? LIMIT 1"
  ).bind(tokenHash, now.toISOString()).first();
  if (shared) return shared;
  return null;
}

async function createSession(userId, env) {
  const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
  const token = base64url(tokenBytes);
  const tokenHash = await sha256(token);
  const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000);
  await env.ACCOUNTS_DB.prepare(
    "INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)"
  ).bind(userId, tokenHash, expiresAt.toISOString()).run();
  return { token, expiresAt };
}

async function recordLoginAttempt(env, loginNormalized, request, succeeded) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const ipHash = await sha256(ip);
  await env.ACCOUNTS_DB.prepare(
    "INSERT INTO login_attempts (login_normalized, ip_hash, succeeded) VALUES (?, ?, ?)"
  ).bind(loginNormalized, ipHash, succeeded ? 1 : 0).run();
}

async function isRateLimited(env, loginNormalized, request) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const ipHash = await sha256(ip);
  const row = await env.ACCOUNTS_DB.prepare(
    `SELECT COUNT(*) AS attempts FROM login_attempts
      WHERE (login_normalized = ? OR ip_hash = ?)
        AND julianday(attempted_at) >= julianday('now', '-15 minutes')`
  ).bind(loginNormalized, ipHash).first();
  return Number(row?.attempts || 0) >= 10;
}

async function handleRegister(request, env) {
  const data = await readJson(request);
  if (!data) return json({ error: "Ожидается JSON." }, 400);
  const login = String(data.login || "").trim();
  const loginNormalized = normalize(login);
  const nickname = String(data.authorTodayNickname || "").trim();
  const authorId = String(data.authorTodayId || "").trim();
  const authorIdNormalized = normalize(authorId);
  const password = String(data.password || "");
  const recoveryPassword = String(data.recoveryPassword || "");

  if (!/^[\p{L}\p{N}_.-]{3,32}$/u.test(login)) {
    return json({ error: "Логин должен содержать от 3 до 32 букв, цифр или символов _ . -" }, 400);
  }
  if (!nickname || nickname.length > 80 || !authorId || authorId.length > 120) {
    return json({ error: "Заполни ник и ID профиля Author.Today." }, 400);
  }
  if (password.length < 12 || password.length > 256) {
    return json({ error: "Основной пароль должен содержать не менее 12 символов." }, 400);
  }
  if (recoveryPassword.length < 12 || recoveryPassword.length > 256) {
    return json({ error: "Резервный пароль должен содержать не менее 12 символов." }, 400);
  }
  if (password === recoveryPassword) {
    return json({ error: "Основной и резервный пароли должны различаться." }, 400);
  }

  let userId = null;
  let registrationStage = "password-hash";
  try {
    const passwordHash = await hashSecret(password, stage => { registrationStage = "password-" + stage; });
    const recoveryHash = await hashSecret(recoveryPassword, stage => { registrationStage = "recovery-" + stage; });
    registrationStage = "database-insert";
    const existingUsers = await env.ACCOUNTS_DB.prepare("SELECT COUNT(*) AS total FROM users").first();
    const isFirstUser = Number(existingUsers?.total || 0) === 0;
    if (isFirstUser && (!env.EXPERIMENTAL_ADMIN_SETUP_KEY || String(data.adminSetupKey || "") !== env.EXPERIMENTAL_ADMIN_SETUP_KEY)) {
      return json({ error: "Для первого тестового аккаунта нужен код администратора." }, 403);
    }
    const initialRole = isFirstUser ? "admin" : "user";
    const inserted = await env.ACCOUNTS_DB.prepare(
      `INSERT INTO users
        (login, login_normalized, author_today_nickname, author_today_user_id,
         author_today_user_id_normalized, password_hash, recovery_secret_hash, role)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(login, loginNormalized, nickname, authorId, authorIdNormalized, passwordHash, recoveryHash, initialRole).run();
    userId = inserted.meta?.last_row_id;
    if (!userId) return json({ error: "Не удалось создать аккаунт. Попробуй ещё раз." }, 500);
    registrationStage = "session-create";
    const session = await createSession(userId, env);
    return json({
      ok: true,
      user: { id: userId, login, authorTodayNickname: nickname, role: initialRole }
    }, 201, { "Set-Cookie": sessionCookie(session.token, session.expiresAt) });
  } catch (error) {
    if (userId) {
      try {
        await env.ACCOUNTS_DB.prepare("DELETE FROM users WHERE id = ?").bind(userId).run();
      } catch (cleanupError) {
        console.error("Registration cleanup failed", cleanupError);
      }
    }
    const message = String(error?.message || error).toLowerCase();
    if (message.includes("unique") || message.includes("constraint")) {
      return json({ error: "Этот логин или ID Author.Today уже зарегистрирован." }, 409);
    }
    const diagnosticCode = "REG-" + registrationStage.toUpperCase().replace(/[^A-Z0-9]+/g, "-");
    const errorType = String(error?.name || "Error").replace(/[^A-Za-z0-9]/g, "").slice(0, 24) || "Error";
    console.error("Registration failed", diagnosticCode, errorType, error);
    return json({ error: "Не удалось завершить регистрацию. Диагностический код: " + diagnosticCode + "-" + errorType.toUpperCase() + ". Сообщи его поддержке, не отправляя пароли." }, 500);
  }
}

async function verifyAdminBridgeAssertion(assertion, env) {
  try {
    if (!env.ADMIN_BRIDGE_SECRET || String(env.ADMIN_BRIDGE_SECRET).length < 32) return null;
    const parts = String(assertion || "").split(".");
    if (parts.length !== 3) return null;
    const unsigned = parts[0] + "." + parts[1];
    const key = await crypto.subtle.importKey("raw", encoder.encode(env.ADMIN_BRIDGE_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    if (!await crypto.subtle.verify("HMAC", key, fromBase64url(parts[2]), encoder.encode(unsigned))) return null;
    const decode = value => JSON.parse(new TextDecoder().decode(fromBase64url(value)));
    const header = decode(parts[0]), claims = decode(parts[1]), now = Math.floor(Date.now() / 1000);
    if (header.alg !== "HS256" || claims.iss !== "booksphere-main" || claims.aud !== "booksphere-experimental" || claims.sub !== "1" || claims.role !== "admin" || normalize(claims.login) !== "vitya-pupkin" || !claims.jti || !Number.isInteger(claims.iat) || !Number.isInteger(claims.exp) || claims.iat > now + 5 || claims.exp < now || claims.exp - claims.iat > 60) return null;
    return claims;
  } catch { return null; }
}

async function handleLogin(request, env) {
  const data = await readJson(request);
  if (!data) return json({ error: "Ожидается JSON." }, 400);
  const login = String(data.login || "").trim();
  const password = String(data.password || "");
  if (!login || !password || login.length > 80 || password.length > 256) return json({ error: "Проверь логин и пароль." }, 400);
  let upstream;
  try {
    upstream = await fetch("https://booksphere-main.pages.dev/api/auth/admin-bridge", {
      method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ login, password })
    });
  } catch { return json({ error: "Не удалось связаться с публичной авторизацией." }, 502); }
  const result = await upstream.json().catch(() => null);
  if (!upstream.ok || !result?.assertion) return json({ error: result?.error || "Вход администратора не подтверждён." }, upstream.status || 502);
  const claims = await verifyAdminBridgeAssertion(result.assertion, env);
  if (!claims) return json({ error: "Не удалось проверить подтверждение администратора." }, 401);
  try {
    const nowIso = new Date().toISOString();
    await env.ACCOUNTS_DB.prepare("DELETE FROM admin_bridge_assertions WHERE expires_at <= ?").bind(nowIso).run();
    await env.ACCOUNTS_DB.prepare("INSERT INTO admin_bridge_assertions (jti, expires_at) VALUES (?, ?)").bind(claims.jti, new Date(claims.exp * 1000).toISOString()).run();
  } catch {
    return json({ error: "Подтверждение уже использовано или не прошло проверку." }, 401);
  }
  const token = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const tokenHash = await sha256(token);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await env.ACCOUNTS_DB.prepare(
    "INSERT INTO admin_sessions (token_hash, admin_user_id, login, author_today_nickname, expires_at) VALUES (?, ?, ?, ?, ?)"
  ).bind(tokenHash, Number(claims.sub), claims.login, claims.nickname || "", expiresAt.toISOString()).run();
  const response = json({ ok: true, user: { id: Number(claims.sub), login: claims.login, authorTodayNickname: claims.nickname || "", role: "admin" } }, 200, { "Set-Cookie": sessionCookie(token, expiresAt) });
  response.headers.append("Set-Cookie", "bs_fresh=1; Path=/; Max-Age=30; HttpOnly; Secure; SameSite=Lax");
  return response;
}

async function handleRecovery(request, env) {
  const data = await readJson(request);
  if (!data) return json({ error: "Ожидается JSON." }, 400);
  const loginNormalized = normalize(data.login);
  const recoveryPassword = String(data.recoveryPassword || "");
  const newPassword = String(data.newPassword || "");
  if (!loginNormalized || !recoveryPassword || newPassword.length < 12 || newPassword.length > 256) {
    return json({ error: "Проверь данные. Новый пароль должен содержать не менее 12 символов." }, 400);
  }
  if (newPassword === recoveryPassword) {
    return json({ error: "Новый основной пароль должен отличаться от резервного." }, 400);
  }
  if (await isRateLimited(env, loginNormalized, request)) {
    return json({ error: "Слишком много попыток. Подожди 15 минут и попробуй снова." }, 429);
  }
  const user = await env.ACCOUNTS_DB.prepare(
    "SELECT id, recovery_secret_hash FROM users WHERE login_normalized = ? AND status = 'active' LIMIT 1"
  ).bind(loginNormalized).first();
  const valid = !!user && await verifySecret(recoveryPassword, user.recovery_secret_hash);
  await recordLoginAttempt(env, loginNormalized, request, valid);
  if (!valid) return json({ error: "Не удалось подтвердить данные для восстановления." }, 401);
  const passwordHash = await hashSecret(newPassword);
  await env.ACCOUNTS_DB.batch([
    env.ACCOUNTS_DB.prepare("UPDATE users SET password_hash = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?").bind(passwordHash, user.id),
    env.ACCOUNTS_DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(user.id)
  ]);
  return json({ ok: true, message: "Пароль обновлён. Теперь войди с новым паролем." });
}

async function handleLogout(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (token) {
    const tokenHash = await sha256(token);
    await env.ACCOUNTS_DB.batch([
      env.ACCOUNTS_DB.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").bind(tokenHash),
      env.ACCOUNTS_DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash)
    ]);
  }
  return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie() });
}

async function handleSession(request, env) {
  const session = await getSession(request, env);
  if (!session) return json({ authenticated: false }, 200, { "Set-Cookie": clearSessionCookie() });
  return json({
    authenticated: true,
    user: {
      id: session.user_id,
      login: session.login,
      authorTodayNickname: session.author_today_nickname,
      role: session.role
    }
  });
}


function parseAudiobookCatalog(html, page) {
  const ids = [...new Set([...html.matchAll(/href=["'](?:https?:\/\/author\.today)?\/audiobook\/(\d+)(?:[^"']*)?["']/gi)]
    .map(match => Number(match[1])).filter(id => Number.isSafeInteger(id) && id > 0))];
  const pageNumbers = [...html.matchAll(/[?&]page=(\d+)/gi)]
    .map(match => Number(match[1])).filter(n => Number.isSafeInteger(n) && n > 0);
  const dataPageNumbers = [...html.matchAll(/(?:data-page|data-total-pages|totalPages|lastPage)=["']?(\d+)/gi)]
    .map(match => Number(match[1])).filter(n => Number.isSafeInteger(n) && n > 0);
  return { ids, page, lastPage: Math.max(page, ...pageNumbers, ...dataPageNumbers), count: ids.length };
}

async function proxyAudiobooks(url) {
  const page = Number(url.searchParams.get("page") || 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 400) {
    return json({ error: "Invalid page; expected 1..400" }, 400);
  }
  try {
    const upstream = await fetch("https://author.today/work/genre/all/audiobook?page=" + page, {
      headers: {
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "ru-RU,ru;q=0.9,en;q=0.8",
        "User-Agent": "Mozilla/5.0 (compatible; BookSphere/0.5)"
      },
      redirect: "follow"
    });
    const html = await upstream.text();
    if (!upstream.ok || !html.toLowerCase().includes("author.today")) {
      return json({ error: "Audiobook catalogue request failed", upstreamStatus: upstream.status }, 502);
    }
    const result = parseAudiobookCatalog(html, page);
    if (!result.ids.length) {
      return json({ error: "No audiobook IDs found in catalogue HTML", page, upstreamStatus: upstream.status }, 502);
    }
    return json(result, 200, { "Cache-Control": "private, max-age=300" });
  } catch (error) {
    return json({ error: "Could not fetch audiobook catalogue", message: String(error?.message || error) }, 502);
  }
}

async function proxyWorkDetails(id) {
  if (!Number.isSafeInteger(id) || id < 1 || id > 1000000) return json({ error: "Invalid work ID" }, 400);
  try {
    const upstream = await fetch("https://api.author.today/v1/work/" + id + "/details", {
      headers: { "Authorization": "Bearer guest", "Accept": "application/json" },
      redirect: "follow"
    });
    const body = await upstream.text();
    const contentType = upstream.headers.get("Content-Type") || "";
    if (!contentType.toLowerCase().includes("json")) {
      return json({
        error: "Author.Today returned a non-JSON response",
        upstreamStatus: upstream.status,
        upstreamContentType: contentType || "not provided",
        hint: "The API may be returning an edge-protection or maintenance page instead of book data."
      }, 502);
    }
    return new Response(body, {
      status: upstream.status,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    return json({ error: "Could not reach Author.Today", message: String(error?.message || error) }, 502);
  }
}

async function isOwnerAdmin(request, env) {
  const session = await getSession(request, env);
  return !!session && Number(session.user_id) === 1 && session.role === "admin" && !!session.is_shared_admin;
}

async function handleAdminUserUpdate(request, env) {
  if (!await isOwnerAdmin(request, env)) return json({ error: "Доступ запрещён." }, 403);
  const data = await readJson(request);
  if (!data) return json({ error: "Ожидается JSON." }, 400);
  const id = Number(data.id);
  if (!Number.isSafeInteger(id) || id <= 1) return json({ error: "Главный аккаунт владельца нельзя изменять." }, 400);
  const role = data.role;
  const status = data.status;
  if (role !== undefined && !["user", "admin"].includes(role)) return json({ error: "Недопустимая роль." }, 400);
  if (status !== undefined && !["active", "blocked"].includes(status)) return json({ error: "Недопустимый статус." }, 400);
  if (role === undefined && status === undefined) return json({ error: "Нет изменений." }, 400);
  const existing = await env.ACCOUNTS_DB.prepare("SELECT id, role, status FROM users WHERE id = ?").bind(id).first();
  if (!existing) return json({ error: "Аккаунт не найден." }, 404);
  const nextRole = role ?? existing.role;
  const nextStatus = status ?? existing.status;
  const changes = [
    env.ACCOUNTS_DB.prepare("UPDATE users SET role = ?, status = ?, updated_at = ? WHERE id = ?")
      .bind(nextRole, nextStatus, new Date().toISOString(), id)
  ];
  if (nextStatus === "blocked") {
    changes.push(env.ACCOUNTS_DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(id));
  }
  // Apply the block and session revocation atomically so a failed revocation
  // cannot leave an account marked blocked while old sessions remain valid.
  await env.ACCOUNTS_DB.batch(changes);
  return json({ ok: true, user: { id, role: nextRole, status: nextStatus } });
}

async function handleAdminData(request, env) {
  if (!await isOwnerAdmin(request, env)) return json({ error: "Доступ к админ-панели запрещён." }, 403);
  const url = new URL(request.url);
  const tab = url.searchParams.get("admin") === "gifts" ? "gifts" : "users";
  const page = Math.max(1, Math.min(10000, Number(url.searchParams.get("page") || 1) || 1));
  const limit = 50;
  const q = String(url.searchParams.get("q") || "").trim().slice(0, 100);
  const like = "%" + q + "%";
  if (tab === "gifts") {
    const from = "FROM gifts g LEFT JOIN gift_open_events e ON e.gift_id = g.id";
    const filter = "WHERE (? = '' OR g.recipient LIKE ? OR g.profile_slug LIKE ? OR g.status LIKE ? OR COALESCE(g.redeemed_by, '') LIKE ? OR COALESCE(g.greeting, '') LIKE ? OR COALESCE(e.opened_at, '') LIKE ? OR COALESCE(e.opened_by, '') LIKE ?)";
    const filterArgs = [q, like, like, like, like, like, like, like];
    const totalRow = await env.ACCOUNTS_DB.prepare("SELECT COUNT(*) AS total, COUNT(DISTINCT CASE WHEN g.status='redeemed' THEN g.id END) AS redeemed " + from + " " + filter).bind(...filterArgs).first();
    const items = await env.ACCOUNTS_DB.prepare("SELECT g.id, e.id AS event_id, g.recipient, g.profile_slug, NULL AS code, g.status, g.redeemed_by, g.redeemed_at, e.opened_at, e.opened_by, g.created_at, g.greeting " + from + " " + filter + " ORDER BY g.id DESC, e.opened_at ASC, e.id ASC LIMIT ? OFFSET ?").bind(...filterArgs, limit, (page - 1) * limit).all();
    return json({ items: items.results || [], total: Number(totalRow?.total || 0), redeemed: Number(totalRow?.redeemed || 0), limit });
  }
  const role = String(url.searchParams.get("role") || "").trim();
  const status = String(url.searchParams.get("status") || "").trim();
  const roleFilter = ["user", "admin"].includes(role) ? role : "";
  const statusFilter = ["active", "blocked"].includes(status) ? status : "";
  const userId = Number(url.searchParams.get("userId") || 0);
  if (Number.isSafeInteger(userId) && userId > 0) {
    const user = await env.ACCOUNTS_DB.prepare("SELECT id, login, author_today_nickname, author_today_user_id, role, status, created_at, updated_at FROM users WHERE id = ?").bind(userId).first();
    return user ? json({ user }) : json({ error: "Аккаунт не найден." }, 404);
  }
  const where = "WHERE (? = '' OR login LIKE ? OR author_today_nickname LIKE ? OR author_today_user_id LIKE ?) AND (? = '' OR role = ?) AND (? = '' OR status = ?)";
  const args = [q, like, like, like, roleFilter, roleFilter, statusFilter, statusFilter];
  const totalRow = await env.ACCOUNTS_DB.prepare("SELECT COUNT(*) AS total FROM users " + where).bind(...args).first();
  const items = await env.ACCOUNTS_DB.prepare("SELECT id, login, author_today_nickname, author_today_user_id, role, status, created_at, updated_at FROM users " + where + " ORDER BY id DESC LIMIT ? OFFSET ?").bind(...args, limit, (page - 1) * limit).all();
  return json({ items: items.results || [], total: Number(totalRow?.total || 0), limit });
}

async function serveAsset(request, env) {
  if (!env.ASSETS || typeof env.ASSETS.fetch !== "function") {
    console.error("Pages ASSETS binding is unavailable");
    return new Response("Static assets are temporarily unavailable.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
    });
  }
  return env.ASSETS.fetch(request);
}

const LOGIN_PAGE_HTML = "<!doctype html>\n<html lang=\"ru\">\n<head>\n  <meta charset=\"UTF-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <meta name=\"theme-color\" content=\"#080b14\">\n  <title>Вход — BookSphere Experimental</title>\n  <style>\n    *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(circle at 50% 0,#1c2942,#080b14 62%);color:#eef2fb;font:16px/1.5 system-ui,sans-serif}\n    main{width:min(100%,460px);padding:30px;border:1px solid #35415a;border-radius:22px;background:#101827ed;box-shadow:0 24px 80px #0008}\n    h1{margin:0 0 6px;font-size:28px}p{color:#aebbd0;margin:0 0 20px}.tabs{display:flex;gap:8px;margin:20px 0}.tabs button,form button{border:0;border-radius:10px;padding:11px 15px;background:#26354e;color:#eaf0fb;font:inherit;cursor:pointer}.tabs button[aria-pressed=true],form button[type=submit]{background:#d6b779;color:#17130b;font-weight:700}\n    label{display:block;margin:13px 0 6px;color:#cbd5e5;font-size:14px}form>input{display:block;width:100%;min-width:0;padding:12px 13px;border:1px solid #3c4b65;border-radius:10px;background:#0b1220;color:#fff;font:inherit}form>input:focus{outline:2px solid #d6b779;outline-offset:1px}.password-field{display:flex;gap:8px;align-items:stretch}.password-field input{flex:1;min-width:0;width:100%;padding:12px 13px;border:1px solid #3c4b65;border-radius:10px;background:#0b1220;color:#fff;font:inherit}.password-field input:focus{outline:2px solid #d6b779;outline-offset:1px}.password-toggle{flex:0 0 auto;border:1px solid #3c4b65;border-radius:10px;padding:0 12px;background:#26354e;color:#eaf0fb;font:inherit;font-size:13px;cursor:pointer}.password-toggle:focus-visible{outline:2px solid #d6b779;outline-offset:2px}\n    form button[type=submit]{width:100%;margin-top:20px}.warning{padding:10px 12px;border-left:3px solid #d6b779;background:#27271f;color:#f1dfb8;font-size:13px;margin:10px 0}.error{min-height:24px;color:#ffaaa7;margin-top:14px;font-size:14px}.hidden{display:none!important}.note{font-size:12px;color:#8492a9;margin-top:18px}.site-version{margin-top:26px;padding-top:14px;border-top:1px solid #35415a;text-align:center;color:#8492a9;font-size:11px;letter-spacing:.08em}\n  </style>\n</head>\n<body>\n<main>\n  <h1>BookSphere</h1>\n  <p>Экспериментальная версия · доступ по аккаунту</p>\n  <div class=\"tabs\">\n    <button id=\"login-tab\" type=\"button\" aria-pressed=\"true\">Войти</button>\n    <button id=\"register-tab\" type=\"button\" aria-pressed=\"false\">Регистрация</button>\n    <button id=\"recover-tab\" type=\"button\" aria-pressed=\"false\">Восстановить</button>\n  </div>\n  <form id=\"login-form\">\n    <label for=\"login\">Логин</label><input id=\"login\" name=\"login\" autocomplete=\"username\" required maxlength=\"32\">\n    <label for=\"password\">Пароль</label><input id=\"password\" name=\"password\" type=\"password\" autocomplete=\"current-password\" required>\n    <button type=\"submit\">Войти</button>\n  </form>\n  <form id=\"register-form\" class=\"hidden\">\n    <label for=\"reg-login\">Логин</label><input id=\"reg-login\" name=\"login\" autocomplete=\"username\" required minlength=\"3\" maxlength=\"32\">\n    <label for=\"nickname\">Никнейм Author.Today</label><input id=\"nickname\" name=\"nickname\" required maxlength=\"80\">\n    <label for=\"author-id\">ID профиля Author.Today</label><input id=\"author-id\" name=\"authorId\" required maxlength=\"120\">\n    <div class=\"warning\">Не меняйте айди иначе ваш аккаунт будет утерян!</div>\n    <div class=\"warning\">Указывайте только свои данные с автор тудей иначе вы можете быть забанены!</div>\n    <label for=\"admin-setup-key\">Код администратора для первого аккаунта</label><input id=\"admin-setup-key\" name=\"adminSetupKey\" autocomplete=\"off\" required>\n    <label for=\"reg-password\">Основной пароль (не менее 12 символов)</label><input id=\"reg-password\" name=\"password\" type=\"password\" autocomplete=\"new-password\" required minlength=\"12\">\n    <label for=\"recovery-password\">Резервный пароль (не менее 12 символов, должен отличаться)</label><input id=\"recovery-password\" name=\"recoveryPassword\" type=\"password\" autocomplete=\"new-password\" required minlength=\"12\">\n    <button type=\"submit\">Создать аккаунт</button>\n  </form>\n  <form id=\"recover-form\" class=\"hidden\">\n    <label for=\"recover-login\">Логин</label><input id=\"recover-login\" name=\"login\" required>\n    <label for=\"recover-secret\">Резервный пароль</label><input id=\"recover-secret\" name=\"recoveryPassword\" type=\"password\" required>\n    <label for=\"new-password\">Новый основной пароль (не менее 12 символов)</label><input id=\"new-password\" name=\"newPassword\" type=\"password\" minlength=\"12\" required>\n    <button type=\"submit\">Сменить пароль</button>\n  </form>\n  <div id=\"message\" class=\"error\" role=\"status\" aria-live=\"polite\"></div>\n  <div class=\"note\"></div>\n  <footer class=\"site-version\">BOOKSPHERE · ВЕРСИЯ САЙТА: 6.2.1.7</footer>\n</main>\n<script>\nconst forms={login:document.querySelector(\"#login-form\"),register:document.querySelector(\"#register-form\"),recover:document.querySelector(\"#recover-form\")};\nconst tabs={login:document.querySelector(\"#login-tab\"),register:document.querySelector(\"#register-tab\"),recover:document.querySelector(\"#recover-tab\")};\nconst message=document.querySelector(\"#message\");\nfor(const input of document.querySelectorAll('input[type=\"password\"]')){\n  const wrapper=document.createElement(\"div\");\n  wrapper.className=\"password-field\";\n  input.parentNode.insertBefore(wrapper,input);\n  wrapper.appendChild(input);\n  const toggle=document.createElement(\"button\");\n  toggle.type=\"button\";\n  toggle.className=\"password-toggle\";\n  toggle.textContent=\"Показать\";\n  toggle.setAttribute(\"aria-label\",\"Показать пароль\");\n  toggle.setAttribute(\"aria-pressed\",\"false\");\n  toggle.addEventListener(\"click\",()=>{\n    const visible=input.type===\"password\";\n    input.type=visible?\"text\":\"password\";\n    toggle.textContent=visible?\"Скрыть\":\"Показать\";\n    toggle.setAttribute(\"aria-label\",visible?\"Скрыть пароль\":\"Показать пароль\");\n    toggle.setAttribute(\"aria-pressed\",String(visible));\n  });\n  wrapper.appendChild(toggle);\n}\nfunction show(mode){for(const [key,form] of Object.entries(forms))form.classList.toggle(\"hidden\",key!==mode);for(const [key,tab] of Object.entries(tabs))tab.setAttribute(\"aria-pressed\",String(key===mode));message.textContent=\"\";}\nfor(const [key,tab] of Object.entries(tabs))tab.addEventListener(\"click\",()=>show(key));\nasync function send(path,data){message.textContent=\"\";const response=await fetch(path,{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},credentials:\"same-origin\",body:JSON.stringify(data)});const raw=await response.text();let result;try{result=JSON.parse(raw);}catch{throw new Error(\"Сервер вернул некорректный ответ (HTTP \"+response.status+\"). Попробуй позже.\");}if(!response.ok)throw new Error(result.error||\"Ошибка запроса.\");return result;}\nforms.login.addEventListener(\"submit\",async event=>{event.preventDefault();const data=Object.fromEntries(new FormData(forms.login));try{await send(\"/api/auth/login\",data);location.replace(\"/\");}catch(error){message.textContent=error.message;}});\nforms.register.addEventListener(\"submit\",async event=>{event.preventDefault();const f=new FormData(forms.register);const data={login:f.get(\"login\"),authorTodayNickname:f.get(\"nickname\"),authorTodayId:f.get(\"authorId\"),password:f.get(\"password\"),recoveryPassword:f.get(\"recoveryPassword\")};try{await send(\"/api/auth/register\",data);location.replace(\"/\");}catch(error){message.textContent=error.message;}});\nforms.recover.addEventListener(\"submit\",async event=>{event.preventDefault();const data=Object.fromEntries(new FormData(forms.recover));try{await send(\"/api/auth/recover\",data);show(\"login\");message.textContent=\"Пароль обновлён. Теперь войди.\";}catch(error){message.textContent=error.message;}});\n</script>\n</body>\n</html>\n";

function serveLoginPageWithClearedSession() {
  const response = serveLoginPage();
  response.headers.append("Set-Cookie", clearSessionCookie());
  response.headers.append("Set-Cookie", "bs_fresh=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax");
  return response;
}

function serveLoginPage() {
  // UTF-8 BOM makes character encoding unambiguous in browsers and intermediaries.
  return new Response("\uFEFF" + LOGIN_PAGE_HTML, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Frame-Options": "DENY"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    if (path.startsWith("/api/auth/") && method !== "OPTIONS") {
      if (["POST"].includes(method) && request.headers.get("Origin") && request.headers.get("Origin") !== url.origin) {
        return json({ error: "Origin not allowed." }, 403);
      }
      if (path === "/api/auth/register" && method === "POST") return json({ error: "Регистрация в экспериментальной версии отключена." }, 403);
      if (path === "/api/auth/login" && method === "POST") return handleLogin(request, env);
      if (path === "/api/auth/recover" && method === "POST") return json({ error: "Восстановление выполняется в публичной версии." }, 403);
      if (path === "/api/auth/logout" && method === "POST") return handleLogout(request, env);
      if (path === "/api/auth/session" && method === "GET") return handleSession(request, env);
      return json({ error: "Not found." }, 404);
    }

    if (path === "/health" && method === "GET") return json({ ok: true, service: "booksphere-experimental" });

    if (method === "GET" && (path === "/vendor/three.module.js" || path === "/vendor/CSS3DRenderer.js")) {
      const vendorUrl = path === "/vendor/three.module.js"
        ? "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"
        : "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/renderers/CSS3DRenderer.js";
      try {
        const upstream = await fetch(vendorUrl, { cf: { cacheTtl: 86400, cacheEverything: true } });
        if (!upstream.ok) return new Response("Three.js dependency unavailable", { status: 502 });
        const headers = new Headers(upstream.headers);
        headers.set("Content-Type", "application/javascript; charset=utf-8");
        headers.set("Cache-Control", "public, max-age=86400");
        headers.set("X-Content-Type-Options", "nosniff");
        return new Response(upstream.body, { status: 200, headers });
      } catch (error) {
        console.error("Three.js dependency proxy failed", error);
        return new Response("Three.js dependency unavailable", { status: 502 });
      }
    }

    if (path === "/api/admin/users/update" && method === "POST") {
      if (request.headers.get("Origin") && request.headers.get("Origin") !== url.origin) return json({ error: "Origin not allowed." }, 403);
      return handleAdminUserUpdate(request, env);
    }

    if (path === "/greeting" && method === "GET" && url.searchParams.has("code")) {
      const code = String(url.searchParams.get("code") || "").replace(/[^a-z0-9]/gi, "").toUpperCase();
      if (code.length !== 12) return json({ error: "Invalid code" }, 400);
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
      const hash = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
      const gift = await env.ACCOUNTS_DB.prepare("SELECT id, recipient, greeting FROM gifts WHERE code_hash = ? LIMIT 1").bind(hash).first();
      if (!gift) return json({ error: "Invalid code" }, 404);
      await env.ACCOUNTS_DB.prepare("INSERT INTO gift_open_events (gift_id) VALUES (?)").bind(gift.id).run();
      return json({ name: gift.recipient, greeting: gift.greeting });
    }

    if (path === "/greeting" && method === "GET") return handleAdminData(request, env);

    // Static frontend assets must remain available even when the user's session is absent or expired.
    // Otherwise the auth fallback returns the login HTML for CSS/JS files, breaking page styling and startup.
    if (method === "GET" && /\.(?:css|js|mjs|svg|png|jpe?g|webp|ico|woff2?|ttf)$/i.test(path)) {
      const asset = await serveAsset(request, env);
      const headers = new Headers(asset.headers);
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
      headers.set("X-Frame-Options", "DENY");
      return new Response(asset.body, { status: asset.status, statusText: asset.statusText, headers });
    }

    const isDocumentNavigation = method === "GET"
      && (request.headers.get("Accept") || "").includes("text/html")
      && !path.startsWith("/api/")
      && !(path === "/greeting" && url.searchParams.has("code"));
    const session = await getSession(request, env);
    if (isDocumentNavigation && session && getCookie(request, "bs_fresh") !== "1") {
      const token = getCookie(request, SESSION_COOKIE);
      if (token) {
        const tokenHash = await sha256(token);
        await env.ACCOUNTS_DB.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").bind(tokenHash).run();
      }
      return serveLoginPageWithClearedSession();
    }
    if (!session) {
      if (method === "GET" && !path.startsWith("/api/")) {
        return serveLoginPage();
      }
      return json({ error: "Authentication required." }, 401);
    }

    if (method === "GET" && path === "/audiobooks") return proxyAudiobooks(url);
    const workMatch = path.match(/^\/work\/(\d+)\/details\/?$/);
    if (method === "GET" && workMatch) return proxyWorkDetails(Number(workMatch[1]));

    const response = await serveAsset(request, env);
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "private, no-store");
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    headers.set("X-Frame-Options", "DENY");
    if (isDocumentNavigation && getCookie(request, "bs_fresh") === "1") {
      headers.append("Set-Cookie", "bs_fresh=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax");
    }
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }
};
