/** Binary range proxy adapted from PosteGrid's mapa/pmtiles-proxy.php.
 * The upstream is fixed: callers cannot turn this into an arbitrary URL proxy.
 * Cartography is public data; the private Site's access policy protects this route.
 * It intentionally does not require a second application/database session.
 */
export const PMTILES_ORIGIN = 'https://mapa.alexandrepicinato.com.br/pmtiles.php';
export const MAX_RANGE_LENGTH = 16 * 1024 * 1024;
class ProxyFailure extends Error {
  constructor(public status: number, message: string, public contentRange?: string) { super(message); }
}
export function parseRange(request: Request) {
  const query = new URL(request.url).searchParams;
  let offsetRaw = query.get('offset'), lengthRaw = query.get('length');
  if (query.getAll('offset').length > 1 || query.getAll('length').length > 1)
    throw new ProxyFailure(416, 'Informe apenas um offset e um length.');
  if (offsetRaw === null && lengthRaw === null) {
    const match = request.headers.get('range')?.match(/^bytes=(\d+)-(\d+)$/);
    if (match) { offsetRaw = match[1]; lengthRaw = String(Number(match[2]) - Number(match[1]) + 1); }
  }
  if (!offsetRaw || !lengthRaw || !/^\d+$/.test(offsetRaw) || !/^\d+$/.test(lengthRaw))
    throw new ProxyFailure(416, 'offset e length devem ser inteiros positivos (offset pode ser zero).');
  const offset = Number(offsetRaw), length = Number(lengthRaw);
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) || offset < 0 || length <= 0 || length > MAX_RANGE_LENGTH || !Number.isSafeInteger(offset + length))
    throw new ProxyFailure(416, 'Intervalo inválido ou maior que 16 MiB.');
  return { offset, length };
}
const baseHeaders = () => new Headers({
  'Content-Type': 'application/vnd.pmtiles',
  'Content-Encoding': 'identity',
  'Accept-Ranges': 'bytes',
  'X-Content-Type-Options': 'nosniff',
  'X-PMTiles-Proxy': 'vertice-postegrid-v2',
  'X-PMTiles-Transport': 'query-range-proxy',
  'Access-Control-Expose-Headers': 'Content-Length, Content-Range, ETag, Last-Modified, X-PMTiles-Error, X-PMTiles-Proxy',
});
export async function proxyPMTiles(request: Request, transport: typeof fetch = fetch): Promise<Response> {
  const headers = baseHeaders();
  if (!['GET', 'HEAD'].includes(request.method)) {
    headers.set('Allow', 'GET, HEAD'); return new Response(null, { status: 405, headers });
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  try {
    const { offset, length } = parseRange(request);
    const url = new URL(PMTILES_ORIGIN);
    url.searchParams.set('offset', String(offset)); url.searchParams.set('length', String(length));
    const remote = await transport(url.href, {
      method: request.method, signal: controller.signal, redirect: 'manual',
      headers: { 'Accept': 'application/vnd.pmtiles', 'Accept-Encoding': 'identity', 'User-Agent': 'Vertice-PMTiles-Proxy/0.1.1' },
    });
    const contentRange = remote.headers.get('content-range');
    if (remote.status !== 206) {
      await remote.body?.cancel();
      throw new ProxyFailure([400,404,405,416].includes(remote.status) ? remote.status : 502, `A ponte PMTiles respondeu HTTP ${remote.status}.`, contentRange ?? undefined);
    }
    const match = contentRange?.match(/^bytes (\d+)-(\d+)\/(\d+|\*)$/);
    if (!match || Number(match[1]) !== offset || Number(match[2]) < offset || Number(match[2]) >= offset + length)
      throw new ProxyFailure(502, 'Content-Range da ponte remota incompatível com o intervalo solicitado.');
    const expectedLength = Number(match[2]) - offset + 1;
    headers.set('Content-Range', contentRange!);
    headers.set('Content-Length', String(expectedLength));
    headers.set('Cache-Control', 'private, max-age=3600, no-transform');
    for (const name of ['etag', 'last-modified', 'expires']) {
      const value = remote.headers.get(name); if (value) headers.set(name, value);
    }
    if (request.method === 'HEAD') return new Response(null, { status: 206, headers });
    if (!remote.body) throw new ProxyFailure(502, 'A ponte retornou um corpo vazio.');
    // Limit the body before buffering it, even if an upstream ignores the requested range.
    const reader = remote.body.getReader(), chunks: Uint8Array[] = []; let size = 0;
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.byteLength;
      if (size > expectedLength) { await reader.cancel(); throw new ProxyFailure(502, 'A ponte retornou mais bytes que o intervalo solicitado.'); }
      chunks.push(value);
    }
    if (size !== expectedLength) throw new ProxyFailure(502, 'A ponte retornou um intervalo incompleto.');
    const data = new Uint8Array(size); let position = 0;
    for (const chunk of chunks) { data.set(chunk, position); position += chunk.byteLength; }
    return new Response(data, { status: 206, headers });
  } catch (error) {
    const known = error instanceof ProxyFailure;
    const detail = known ? error.message : controller.signal.aborted ? 'Tempo limite ao acessar a ponte PMTiles.' : 'Falha no transporte da ponte PMTiles.';
    if (!known) console.error('PMTiles proxy transport error', error instanceof Error ? error.message : String(error));
    headers.set('Cache-Control', 'no-store'); headers.set('Content-Length', '0');
    headers.set('X-PMTiles-Error', encodeURIComponent(detail));
    if (known && error.contentRange) headers.set('Content-Range', error.contentRange);
    else headers.delete('Content-Range');
    return new Response(null, { status: known ? error.status : controller.signal.aborted ? 504 : 502, headers });
  } finally { clearTimeout(timeout); }
}
