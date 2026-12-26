// A small relay for chat services that turn away requests from web pages (CORS). For a Cloudflare Worker:
// paste this file into a new Worker, deploy it, and enter one of these as the API address in the game:
//   https://<your worker>.workers.dev/blablador/v1   or   https://<your worker>.workers.dev/zenmux/v1
// It only talks to the services below, only for the pages below, and keeps nothing: the key comes with each request and goes straight on.
const SERVICES = { blablador: 'https://api.helmholtz-blablador.fz-juelich.de/v1', zenmux: 'https://zenmux.ai/api/v1' };
const PAGES = ['https://nishparadox.com', 'https://www.nishparadox.com'];
const PATHS = { '/models': 'GET', '/chat/completions': 'POST' };

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin') || '', [, name, path] = /^\/(\w+)\/v1(\/.*)$/.exec(new URL(request.url).pathname) || [], service = Object.hasOwn(SERVICES, name || '') && SERVICES[name], method = Object.hasOwn(PATHS, path || '') && PATHS[path], cors = { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' };
    if (!PAGES.includes(origin)) return new Response('Not for this page', { status: 403 });
    if (!service || !method) return new Response('Not found', { status: 404, headers: cors });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Max-Age': '86400' } });
    if (request.method !== method) return new Response('Wrong method', { status: 405, headers: cors });
    const headers = {}; for (const k of ['authorization', 'content-type', 'accept']) if (request.headers.get(k)) headers[k] = request.headers.get(k);
    let r; try { r = await fetch(service + path, { method: request.method, headers, body: request.method === 'POST' ? await request.text() : undefined }); } catch { return new Response('The chat service does not answer', { status: 502, headers: cors }); }
    const out = new Headers(cors); for (const k of ['content-type', 'retry-after']) if (r.headers.get(k)) out.set(k, r.headers.get(k));
    return new Response(r.body, { status: r.status, headers: out });
  },
};
