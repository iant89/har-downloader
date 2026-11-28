import { test } from 'node:test';
import assert from 'node:assert/strict';
import { embeddedBody, embeddedSize } from '../src/har.ts';

test('measures decoded embedded body bytes rather than reported response size', async () => {
  assert.equal(embeddedSize('héllo', undefined), 6);
  assert.equal(embeddedSize('AAEC/w==', 'base64'), 4);
  assert.deepEqual([...new Uint8Array(await embeddedBody('AAEC/w==', 'base64', 'application/octet-stream').arrayBuffer())], [0,1,2,255]);
  assert.equal(embeddedSize('', undefined), 0);
  assert.equal(embeddedSize(undefined, undefined), -1);
  assert.equal(embeddedSize('invalid!', 'base64'), -1);
  assert.equal(embeddedSize('abc', 'unknown'), -1);
});
