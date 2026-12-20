const ALLOWED_ORIGINS = new Set([
  "https://lordadys.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000"
]);

function corsHeaders(origin) {
  const headers = new Headers({
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Accept, Content-Type",
    "Access-Control-Max-Age": "86400"
  });
  if (ALLOWED_ORIGINS.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  return headers;
}

function json(data, status, headers, cache = "no-store") {
  const resultHeaders = new Headers(headers);
  resultHeaders.set("Content-Type", "application/json; charset=utf-8");
  resultHeaders.set("Cache-Control", cache);
  return new Response(JSON.stringify(data), { status, headers: resultHeaders });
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

export default {
  async fetch(request) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);
    if (request.method === "OPTIONS") {
      if (origin && !ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "GET") return json({ error: "Method not allowed" }, 405, headers);
    if (origin && !ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin not allowed" }, 403, headers);

    const url = new URL(request.url);
    const catalogMatch = url.pathname.match(/^\/audiobooks\/?$/);
    const workMatch = url.pathname.match(/^\/work\/(\d+)\/details\/?$/);

    if (catalogMatch) {
      const page = Number(url.searchParams.get("page") || 1);
      if (!Number.isSafeInteger(page) || page < 1 || page > 400) {
        return json({ error: "Invalid page; expected 1..400" }, 400, headers);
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
          return json({ error: "Audiobook catalogue request failed", upstreamStatus: upstream.status }, 502, headers);
        }
        const result = parseAudiobookCatalog(html, page);
        if (!result.ids.length) {
          return json({ error: "No audiobook IDs found in catalogue HTML", page, upstreamStatus: upstream.status }, 502, headers);
        }
        return json(result, 200, headers, "public, max-age=300");
      } catch (error) {
        return json({ error: "Could not fetch audiobook catalogue", message: String(error?.message || error) }, 502, headers);
      }
    }

    if (!workMatch) return json({ error: "Not found" }, 404, headers);
    const id = Number(workMatch[1]);
    if (!Number.isSafeInteger(id) || id < 1 || id > 1000000) return json({ error: "Invalid work ID" }, 400, headers);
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
        }, 502, headers);
      }
      const responseHeaders = new Headers(headers);
      responseHeaders.set("Content-Type", contentType);
      responseHeaders.set("Cache-Control", "no-store");
      return new Response(body, { status: upstream.status, headers: responseHeaders });
    } catch (error) {
      return json({ error: "Could not reach Author.Today", message: String(error?.message || error) }, 502, headers);
    }
  }
};