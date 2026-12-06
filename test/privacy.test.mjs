import assert from 'node:assert/strict';
import test from 'node:test';
import { BANNED, decode, privacyHits, readPages } from '../checks/html.mjs';

test('banned terms are detected in isolation', () => {
  assert.ok(BANNED.length > 0, 'ban list is empty');
  for (const term of BANNED) {
    const hits = privacyHits(`note ${term} here`);
    assert.ok(hits.includes(term), term);
  }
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
