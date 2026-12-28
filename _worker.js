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
  const row = await env.ACCOUNTS_DB.prepare(
    `SELECT s.id AS session_id, s.user_id, s.expires_at,
            u.login, u.author_today_nickname, u.role, u.status
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > ? LIMIT 1`
  ).bind(tokenHash, now.toISOString()).first();
  if (!row || row.status !== "active") return null;

  const expiry = new Date(row.expires_at);
  if (expiry.getTime() - now.getTime() < RENEW_WINDOW_MS) {
    const nextExpiry = new Date(now.getTime() + SESSION_SECONDS * 1000);
    await env.ACCOUNTS_DB.prepare(
      "UPDATE sessions SET expires_at = ?, last_seen_at = ? WHERE id = ?"
    ).bind(nextExpiry.toISOString(), now.toISOString(), row.session_id).run();
    row.expires_at = nextExpiry.toISOString();
  }
  return row;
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
    const inserted = await env.ACCOUNTS_DB.prepare(
      `INSERT INTO users
        (login, login_normalized, author_today_nickname, author_today_user_id,
         author_today_user_id_normalized, password_hash, recovery_secret_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(login, loginNormalized, nickname, authorId, authorIdNormalized, passwordHash, recoveryHash).run();
    userId = inserted.meta?.last_row_id;
    if (!userId) return json({ error: "Не удалось создать аккаунт. Попробуй ещё раз." }, 500);
    registrationStage = "session-create";
    const session = await createSession(userId, env);
    return json({
      ok: true,
      user: { id: userId, login, authorTodayNickname: nickname, role: "user" }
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

async function handleLogin(request, env) {
  const data = await readJson(request);
  if (!data) return json({ error: "Ожидается JSON." }, 400);
  const loginNormalized = normalize(data.login);
  const password = String(data.password || "");
  if (!loginNormalized || !password || loginNormalized.length > 80 || password.length > 256) {
    return json({ error: "Проверь логин и пароль." }, 400);
  }
  if (await isRateLimited(env, loginNormalized, request)) {
    return json({ error: "Слишком много попыток. Подожди 15 минут и попробуй снова." }, 429);
  }

  const user = await env.ACCOUNTS_DB.prepare(
    "SELECT id, login, author_today_nickname, password_hash, role, status FROM users WHERE login_normalized = ? LIMIT 1"
  ).bind(loginNormalized).first();
  const valid = !!user && user.status === "active" && await verifySecret(password, user.password_hash);
  await recordLoginAttempt(env, loginNormalized, request, valid);
  if (!valid) return json({ error: "Неверный логин или пароль." }, 401);

  const session = await createSession(user.id, env);
  return json({
    ok: true,
    user: { id: user.id, login: user.login, authorTodayNickname: user.author_today_nickname, role: user.role }
  }, 200, { "Set-Cookie": sessionCookie(session.token, session.expiresAt) });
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
    await env.ACCOUNTS_DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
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

async function handleGreeting(request,env){
 const u=new URL(request.url),admin=u.searchParams.get("admin");
 if(admin){
  if(!["users","gifts"].includes(admin))return json({error:"Unsupported admin section."},400);
  const session=await getSession(request,env);
  if(!session||Number(session.user_id)!==1||session.role!=="admin")return json({error:"Доступ к админ-панели запрещён."},403);
  const target=new URL(request.url);target.hostname="booksphere-api.booksphere.workers.dev";target.protocol="https:";
  const headers=new Headers({Accept:"application/json"});
  const cookie=request.headers.get("Cookie");if(cookie)headers.set("Cookie",cookie);
  try{
   const upstream=await fetch(new Request(target.toString(),{method:"GET",headers,redirect:"manual"}));
   const responseHeaders=new Headers(upstream.headers);responseHeaders.set("Cache-Control","private, no-store");responseHeaders.set("X-Content-Type-Options","nosniff");
   return new Response(upstream.body,{status:upstream.status,statusText:upstream.statusText,headers:responseHeaders});
  }catch(error){return json({error:"Не удалось связаться с сервисом администрирования."},502);}
 }
 const headers=new Headers({Accept:"application/json"});const cookie=request.headers.get("Cookie");if(cookie)headers.set("Cookie",cookie);try{const r=await fetch(new Request("https://booksphere-api.booksphere-vitya.workers.dev"+u.pathname+u.search,{method:"GET",headers,redirect:"manual"}));const h=new Headers(r.headers);h.set("Cache-Control","no-store");h.set("X-Content-Type-Options","nosniff");return new Response(r.body,{status:r.status,headers:h});}catch(error){return json({error:"Greeting API request failed",detail:String(error?.message||error)},502);}
}
export default {async fetch(request,env){
 const u=new URL(request.url),p=u.pathname,m=request.method;
 if(p.startsWith("/api/auth/")&&m!=="OPTIONS"){
  if(m==="POST"&&request.headers.get("Origin")&&request.headers.get("Origin")!==u.origin)return json({error:"Origin not allowed."},403);
  if(p==="/api/auth/register"&&m==="POST")return handleRegister(request,env);
  if(p==="/api/auth/login"&&m==="POST")return handleLogin(request,env);
  if(p==="/api/auth/recover"&&m==="POST")return handleRecovery(request,env);
  if(p==="/api/auth/logout"&&m==="POST")return handleLogout(request,env);
  if(p==="/api/auth/session"&&m==="GET")return handleSession(request,env);
  return json({error:"Not found."},404);
 }
 if(p==="/health")return json({ok:true,service:"booksphere-main"});
 if(p==="/greeting"&&m==="GET")return handleGreeting(request,env);
 if(p==="/vendor/three.module.js"||p==="/vendor/CSS3DRenderer.js"){
  const target=p.endsWith("three.module.js")?"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/renderers/CSS3DRenderer.js";
  const r=await fetch(target,{cf:{cacheTtl:86400,cacheEverything:true}});if(!r.ok)return new Response("Dependency unavailable",{status:502});
  const h=new Headers(r.headers);h.set("Content-Type","application/javascript; charset=utf-8");h.set("Cache-Control","public,max-age=86400");return new Response(r.body,{headers:h});
 }
 if(p==="/secret"||p==="/secret/"){const session=await getSession(request,env);if(!session)return new Response("Для доступа к секретной комнате необходимо войти в зарегистрированный аккаунт.",{status:401,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});return env.ASSETS.fetch(new Request(new URL("/",u),request));}
 if(p==="/test"||p==="/test/"){const s=await getSession(request,env);if(!s)return json({error:"Authentication required."},401);if(Number(s.user_id)!==1||s.role!=="admin")return new Response("Forbidden",{status:403});return Response.redirect("https://booksphere-experimental.pages.dev/",302);}
 return env.ASSETS.fetch(request);
}};
