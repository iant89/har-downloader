import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { publicAddress, sanitizeHeaders, replayMiddleware } from '../server/replay.mjs';
import { harHeaders, mergeHeaders, parseOverrides } from '../src/har.ts';

test('HAR cookies and overrides preserve per-request credentials without duplication', () => {
  assert.deepEqual(harHeaders({headers:[{name:'Cookie',value:'a=1'}],cookies:[{name:'b',value:'2'}]}),[{name:'Cookie',value:'a=1'}]);
  const headers = harHeaders({headers:[{name:'Accept',value:'text/html'}],cookies:[{name:'sid',value:'secret'}]});
  assert.deepEqual(headers,[{name:'Accept',value:'text/html'},{name:'Cookie',value:'sid=secret'}]);
  assert.deepEqual(mergeHeaders(headers,parseOverrides('cookie: changed=yes\nX-Test: a:b')), [{name:'Accept',value:'text/html'},{name:'cookie',value:'changed=yes'},{name:'X-Test',value:'a:b'}]);
  assert.throws(() => parseOverrides('bad header'));
});
test('proxy removes hop-by-hop and unsafe transport headers while preserving credentials', () => {
  const headers = sanitizeHeaders([{name:'Cookie',value:'session=abc'},{name:'Authorization',value:'Bearer secret'},{name:'Host',value:'attacker'},{name:'Accept-Encoding',value:'gzip'},{name:'Connection',value:'close'}]);
  assert.equal(headers.cookie,'session=abc'); assert.equal(headers.authorization,'Bearer secret');
  assert.equal(headers.host,undefined); assert.equal(headers.connection,undefined); assert.equal(headers['accept-encoding'],'identity');
  assert.throws(() => sanitizeHeaders([{name:'X-Test',value:'hello\r\nBad: x'}]));
});
test('private, loopback, link-local and mapped addresses are blocked', () => {
  for (const addr of ['127.0.0.1','10.0.0.1','169.254.169.254','192.168.1.1','::1','::ffff:127.0.0.1','fc00::1']) assert.equal(publicAddress(addr),false,addr);
  assert.equal(publicAddress('8.8.8.8'),true);
});
test('endpoint enforces same-origin and blocks private destinations', async () => {
  const server = http.createServer((req,res)=>replayMiddleware(req,res,()=>{res.statusCode=404;res.end();}));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    const base=`http://127.0.0.1:${server.address().port}`;
    const make = (origin,url) => fetch(base+'/api/replay',{method:'POST',headers:{'content-type':'application/json',...(origin?{origin}: {})},body:JSON.stringify({url,headers:[]})});
    assert.equal((await make(null,'http://127.0.0.1/')).status,403);
    assert.equal((await make('https://evil.example','http://127.0.0.1/')).status,403);
    const response=await make(base,'http://127.0.0.1/'); assert.equal(response.status,403); assert.match(await response.text(),/Private or reserved/);
  } finally { await new Promise(resolve=>server.close(resolve)); }
});
