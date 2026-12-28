const ALLOWED_ORIGIN = "https://booksphere-experimental.pages.dev";

function allowedOrigin(origin) {
  try {
    const u = new URL(origin);
    return u.protocol === "https:" && (
      u.origin === ALLOWED_ORIGIN ||
      u.hostname.endsWith(".booksphere-experimental.pages.dev")
    );
  } catch {
    return false;
  }
}

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Accept",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers
    }
  });
}

function parseAudiobookCatalog(html, page) {
  // Match real audiobook URLs in Author.Today's catalogue HTML.
  // Use regex literals so digit groups are not double-escaped.
  const ids = [...new Set(
    [...html.matchAll(/audiobook\/(\d+)/gi)]
      .map(match => Number(match[1]))
      .filter(id => Number.isSafeInteger(id) && id > 0)
  )];

  const pageNumbers = [...html.matchAll(/[?&]page=(\d+)/gi)]
    .map(match => Number(match[1]))
    .filter(n => Number.isSafeInteger(n) && n > 0);

  const dataPageNumbers = [...html.matchAll(/(?:data-page|data-total-pages|totalPages|lastPage)=["']?(\d+)/gi)]
    .map(match => Number(match[1]))
    .filter(n => Number.isSafeInteger(n) && n > 0);

  return {
    ids,
    page,
    lastPage: Math.max(page, ...pageNumbers, ...dataPageNumbers),
    count: ids.length
  };
}

async function proxyAudiobooks(url, headers) {
  const page = Number(url.searchParams.get("page") || 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 400) {
    return json({ error: "Invalid page; expected 1..400" }, 400, headers);
  }

  try {
    const upstream = await fetch(
      "https://author.today/work/genre/all/audiobook?page=" + page,
      {
        headers: {
          "Accept": "text/html,application/xhtml+xml",
          "Accept-Language": "ru-RU,ru;q=0.9,en;q=0.8",
          "User-Agent": "Mozilla/5.0 (compatible; BookSphere/0.5)"
        },
        redirect: "follow"
      }
    );

    const html = await upstream.text();

    if (!upstream.ok || !html.toLowerCase().includes("author.today")) {
      return json({
        error: "Audiobook catalogue request failed",
        upstreamStatus: upstream.status
      }, 502, headers);
    }

    const result = parseAudiobookCatalog(html, page);

    if (!result.ids.length) {
      return json({
        error: "No audiobook IDs found in catalogue HTML",
        page,
        upstreamStatus: upstream.status
      }, 502, headers);
    }

    return json(result, 200, {
      ...headers,
      "Cache-Control": "private, max-age=300"
    });
  } catch (error) {
    return json({
      error: "Could not fetch audiobook catalogue",
      message: String(error?.message || error)
    }, 502, headers);
  }
}

async function proxyWorkDetails(id, headers) {
  if (!Number.isSafeInteger(id) || id < 1 || id > 1000000) {
    return json({ error: "Invalid work ID" }, 400, headers);
  }

  try {
    const upstream = await fetch(
      "https://api.author.today/v1/work/" + id + "/details",
      {
        headers: {
          "Authorization": "Bearer guest",
          "Accept": "application/json"
        },
        redirect: "follow"
      }
    );

    const body = await upstream.text();
    const contentType = upstream.headers.get("Content-Type") || "";

    if (!contentType.toLowerCase().includes("json")) {
      return json({
        error: "Author.Today returned a non-JSON response",
        upstreamStatus: upstream.status,
        upstreamContentType: contentType || "not provided"
      }, 502, headers);
    }

    return new Response(body, {
      status: upstream.status,
      headers: {
        ...headers,
        "Content-Type": contentType,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    return json({
      error: "Could not reach Author.Today",
      message: String(error?.message || error)
    }, 502, headers);
  }
}

export default {
  async fetch(request) {
    const origin = request.headers.get("Origin") || "";

    if (!allowedOrigin(origin)) {
      return new Response("Forbidden", { status: 403 });
    }

    const headers = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== "GET") {
      return json({ error: "Method not allowed" }, 405, headers);
    }

    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return json({ ok: true, service: "booksphere-experimental-data" }, 200, headers);
    }

    if (url.pathname === "/audiobooks") {
      return proxyAudiobooks(url, headers);
    }

    const parts = url.pathname.split("/");
    const id = Number(parts[2]);

    if (
      parts.length === 4 &&
      parts[1] === "work" &&
      parts[3] === "details" &&
      Number.isSafeInteger(id) &&
      id > 0 &&
      String(id) === parts[2]
    ) {
      return proxyWorkDetails(id, headers);
    }

    return json({ error: "Not found" }, 404, headers);
  }
};
