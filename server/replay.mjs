import http from 'node:http';
import https from 'node:https';
import dns from 'node:dns/promises';
import net from 'node:net';
import ipaddr from 'ipaddr.js';

const blockedHeaders = new Set(['host','connection','content-length','transfer-encoding','accept-encoding','proxy-authorization','proxy-connection','upgrade','te','trailer','keep-alive','expect']);
const MAX_REQUEST = 128 * 1024;
const MAX_RESPONSE = 100 * 1024 * 1024;
export function publicAddress(address) {
  try { const ip = ipaddr.process(address); return ip.range() === 'unicast'; } catch { return false; }
}
export function sanitizeHeaders(headers) {
  const result = Object.create(null);
  if (!Array.isArray(headers) || headers.length > 200) throw new Error('Invalid request headers');
  for (const entry of headers) {
    if (!entry || typeof entry.name !== 'string' || typeof entry.value !== 'string') throw new Error('Invalid request header');
    const name = entry.name.trim().toLowerCase();
    if (!name || name.startsWith(':') || blockedHeaders.has(name) || name.startsWith('proxy-') || name.startsWith('sec-')) continue;
    if (!/^[!#$%&'*+.^_`|~0-9a-z-]+$/.test(name) || /[^\t\x20-\x7e\x80-\xff]/.test(entry.value)) throw new Error('Invalid request header');
    result[name] = result[name] ? result[name] + (name === 'cookie' ? '; ' : ', ') + entry.value : entry.value;
  }
  result['accept-encoding'] = 'identity';
  return result;
}
function fail(res, status, message) { if (!res.headersSent) { res.writeHead(status, {'content-type':'text/plain; charset=utf-8','cache-control':'no-store'}); res.end(message); } else res.destroy(); }
export function replayMiddleware(req, res, next) {
  if (req.url?.split('?')[0] !== '/api/replay') return next();
  // Only requests initiated by this app's origin can invoke the proxy.
  let origin;
  try { origin = new URL(req.headers.origin); } catch { return fail(res, 403, 'Same-origin request required'); }
  if (req.method !== 'POST' || origin.host !== req.headers.host || !['http:','https:'].includes(origin.protocol) || !/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return fail(res, 403, 'Same-origin JSON POST required');
  let body = '', size = 0, tooLarge = false;
  req.on('data', chunk => { size += chunk.length; if (size > MAX_REQUEST) { tooLarge = true; } else body += chunk; });
  req.on('end', async () => {
    if (tooLarge) return fail(res, 413, 'Request too large');
    let url, headers;
    try {
      const data = JSON.parse(body); url = new URL(data.url);
      if (!['http:','https:'].includes(url.protocol) || url.username || url.password) throw new Error('Only HTTP(S) URLs without credentials are supported');
      headers = sanitizeHeaders(data.headers);
    } catch (error) { return fail(res, 400, error.message || 'Invalid request'); }
    try {
      const host = url.hostname.replace(/^\[|\]$/g, '');
      const addresses = net.isIP(host) ? [{address:host, family:net.isIP(host)}] : await dns.lookup(host, {all:true, verbatim:true});
      if (!addresses.length || addresses.some(x => !publicAddress(x.address))) return fail(res, 403, 'Private or reserved network addresses are not allowed');
      const address = addresses[0];
      const upstream = (url.protocol === 'https:' ? https : http).request(url, {method:'GET', headers, lookup: (_hostname, _options, callback) => callback(null, address.address, address.family), timeout:30000}, response => {
        if (response.statusCode < 200 || response.statusCode >= 300) { response.resume(); return fail(res, 502, `Upstream HTTP ${response.statusCode}${response.statusCode >= 300 && response.statusCode < 400 ? ' (redirects are not followed)' : ''}`); }
        const length = Number(response.headers['content-length']);
        if (length > MAX_RESPONSE) { response.destroy(); return fail(res, 413, 'Response exceeds 100 MB limit'); }
        const outHeaders = {'content-type':'application/octet-stream','cache-control':'no-store','x-content-type-options':'nosniff'};
        if (Number.isFinite(length) && length >= 0 && response.headers['content-length']) outHeaders['content-length'] = String(length);
        res.writeHead(200, outHeaders);
        let received = 0;
        response.on('data', chunk => { received += chunk.length; if (received > MAX_RESPONSE) { response.destroy(); res.destroy(); } });
        response.on('error', () => res.destroy());
        response.pipe(res);
      });
      upstream.on('timeout', () => upstream.destroy(new Error('Upstream request timed out')));
      upstream.on('error', () => fail(res, 502, 'Upstream request failed'));
      res.on('close', () => upstream.destroy());
      upstream.end();
    } catch { fail(res, 502, 'Could not resolve or reach the requested host'); }
  });
}
