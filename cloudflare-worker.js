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
  if (ALLOWED_ORIGINS.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
  }
  return headers;
}

function json(data, status, headers) {
  const resultHeaders = new Headers(headers);
  resultHeaders.set("Content-Type", "application/json; charset=utf-8");
  resultHeaders.set("Cache-Control", "no-store");
  return new Response(JSON.stringify(data), { status, headers: resultHeaders });
}

export default {
  async fetch(request) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      if (!ALLOWED_ORIGINS.has(origin)) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== "GET") {
      return json({ error: "Method not allowed" }, 405, headers);
    }

    if (!ALLOWED_ORIGINS.has(origin)) {
      return json({ error: "Origin not allowed" }, 403, headers);
    }

    const match = new URL(request.url).pathname.match(/^\/work\/(\d+)\/details\/?$/);
    if (!match) {
      return json({ error: "Not found" }, 404, headers);
    }

    const id = Number(match[1]);
    if (!Number.isSafeInteger(id) || id < 1 || id > 1000000) {
      return json({ error: "Invalid work ID" }, 400, headers);
    }

    const upstreamUrl = `https://api.author.today/v1/work/${id}/details`;

    try {
      const upstream = await fetch(upstreamUrl, {
        headers: {
          "Authorization": "Bearer guest",
          "Accept": "application/json"
        },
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
      return new Response(body, {
        status: upstream.status,
        headers: responseHeaders
      });
    } catch (error) {
      return json({
        error: "Could not reach Author.Today",
        message: String(error?.message || error)
      }, 502, headers);
    }
  }
};
