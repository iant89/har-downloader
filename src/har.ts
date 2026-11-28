export type Header = { name: string; value: string };
type Request = { headers?: Header[]; cookies?: Header[] };
export function harHeaders(request?: Request): Header[] {
  const headers = Array.isArray(request?.headers) ? request.headers.filter(h => h && typeof h.name === 'string' && typeof h.value === 'string').map(h => ({name:h.name, value:h.value})) : [];
  if (!headers.some(h => h.name.toLowerCase() === 'cookie') && Array.isArray(request?.cookies)) {
    const cookies = request.cookies.filter(c => c && typeof c.name === 'string' && typeof c.value === 'string' && !/[;\r\n=]/.test(c.name) && !/[;\r\n]/.test(c.value));
    if (cookies.length) headers.push({name:'Cookie',value:cookies.map(c => `${c.name}=${c.value}`).join('; ')});
  }
  return headers;
}
export function parseOverrides(text: string): Header[] {
  return text.split(/\r?\n/).filter(line => line.trim()).map(line => {
    const i = line.indexOf(':');
    if (i < 1) throw new Error('Each override must be a header name followed by a colon and value.');
    const name = line.slice(0,i).trim(), value = line.slice(i+1).trim();
    if (!/^[!#$%&'*+.^_`|~0-9a-z-]+$/i.test(name) || /[^\t\x20-\x7e\x80-\xff]/.test(value)) throw new Error('Invalid override header.');
    return {name,value};
  });
}
export function mergeHeaders(original: Header[], overrides: Header[]): Header[] {
  const names = new Set(overrides.map(h => h.name.toLowerCase()));
  return [...original.filter(h => !names.has(h.name.toLowerCase())), ...overrides];
}

/** Decode the actual embedded response, not HAR's reported (possibly unrecorded) content.size. */
export function embeddedBody(text: unknown, encoding: unknown, mimeType: string): Blob | undefined {
  if (typeof text !== 'string') return undefined;
  if (encoding !== undefined && encoding !== 'base64') throw new Error('Unsupported HAR content encoding');
  if (encoding === 'base64') {
    const binary = atob(text.replace(/\s/g, ''));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], {type: mimeType});
  }
  return new Blob([text], {type: mimeType});
}
export function embeddedSize(text: unknown, encoding: unknown): number {
  try { return embeddedBody(text, encoding, '')?.size ?? -1; } catch { return -1; }
}
