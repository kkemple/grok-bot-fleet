import assert from 'node:assert/strict';
import { join } from 'node:path';
import test from 'node:test';
import { root } from '../checks/html.mjs';
import { loadDigests, privateHits, sha256, trackedTextFiles } from '../checks/repo-privacy.mjs';

const CANARY = 'test/fixtures/privacy-canary.txt';

test('tracked files expose no private digest', () => {
  const digests = loadDigests(join(root, 'checks/privacy-digests.txt'));
  const canary = sha256('zz-' + 'canary-' + 'term');
  assert.ok(digests.has(canary), 'canary digest missing');
  const files = trackedTextFiles(root);
  const hits = [];
  for (const file of files) {
    const found = privateHits(file.text, digests);
    if (found.length > 0) hits.push(file.rel);
  }
  assert.ok(hits.includes(CANARY), 'canary file was not caught');
  const leaked = hits.filter((rel) => rel !== CANARY);
  assert.deepEqual(leaked, [], leaked.join(', '));
});
