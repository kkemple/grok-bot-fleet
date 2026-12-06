import assert from 'node:assert/strict';
import test from 'node:test';
import { DIGESTS, decode, privacyHits, readPages } from '../checks/html.mjs';
import { sha256 } from '../checks/repo-privacy.mjs';

const PROBE = 'zz-' + 'canary-' + 'term';

test('private terms are detected by digest', () => {
  assert.ok(DIGESTS.has(sha256(PROBE)), 'probe digest missing');
  assert.ok(privacyHits(`note ${PROBE} here`).includes('private-term'));
  assert.ok(privacyHits(`<a href="/${PROBE}">x</a>`).includes('private-term'));
  assert.ok(privacyHits(`NOTE ${PROBE.toUpperCase()} HERE`).includes('private-term'));
  assert.deepEqual(privacyHits('a plain public sentence'), []);
});

test('password-gated is the only password exception', () => {
  assert.deepEqual(privacyHits('a password-gated site'), []);
  assert.deepEqual(privacyHits('A Password-Gated site'), []);
  assert.ok(privacyHits('the password').includes('password'));
  assert.ok(privacyHits('password-gated and a password').includes('password'));
  assert.ok(privacyHits('passwords').includes('password'));
});

test('only the pacific-to-atlantic netlify host is allowed', () => {
  assert.deepEqual(privacyHits('see https://pacific-to-atlantic.netlify.app today'), []);
  assert.deepEqual(privacyHits('https://pacific-to-atlantic.netlify.app/'), []);
  assert.ok(privacyHits('https://other.netlify.app').includes('netlify.app'));
  assert.ok(privacyHits('https://pacific-to-atlantic.netlify.app.evil.example').includes('netlify.app'));
  assert.ok(privacyHits('https://notpacific-to-atlantic.netlify.app').includes('netlify.app'));
  assert.ok(privacyHits('a bare netlify.app host').includes('netlify.app'));
});

test('agent ids and card last-fours are rejected', () => {
  const agent = '11111111-2222-4333-8444-555555555555';
  assert.ok(privacyHits(`bot ${agent}`).includes('agent-id'));
  assert.ok(privacyHits(`bot bc-${agent}`).includes('agent-id'));
  assert.ok(privacyHits('the card ending in 1234').includes('card'));
  assert.ok(privacyHits('the card •••• 1234').includes('card'));
  assert.ok(privacyHits('last four 1234').includes('card'));
  assert.ok(privacyHits('last 4 1234').includes('card'));
  assert.ok(privacyHits('card 1234').includes('card'));
  assert.deepEqual(privacyHits('May 2027 and 3,116 miles'), []);
});

test('built html stays inside the privacy bar', async () => {
  const pages = await readPages();
  const combined = [];
  for (const page of pages) {
    const hits = privacyHits(decode(page.html));
    assert.deepEqual(hits, [], `${page.file}: ${hits.join(', ')}`);
    combined.push(decode(page.html));
  }
  const html = combined.join('\n');
  assert.match(html, /password-gated/i);
  assert.deepEqual(privacyHits(html), []);
});
