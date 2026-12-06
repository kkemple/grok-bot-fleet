import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { dist, readPages, root } from '../checks/html.mjs';

const MONTH_DAY =
  /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June|July|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+\d{1,2}\b/i;
const ISO_DAY = /\b\d{4}-\d{2}-\d{2}\b/;
const DATETIME_OK = /^\d{4}(?:-\d{2})?$/;

function dayHits(text) {
  return [text.match(MONTH_DAY)?.[0], text.match(ISO_DAY)?.[0]].filter((hit) => hit !== undefined);
}

test('stories use month precision only', async () => {
  assert.ok(dayHits('Jan 9').length > 0);
  assert.ok(dayHits('1999-01-09').length > 0);
  assert.deepEqual(dayHits('May 2027'), []);
  assert.deepEqual(dayHits('1999-01'), []);
  const dir = join(root, 'src/content/stories');
  const files = readdirSync(dir).filter((name) => name.endsWith('.json'));
  assert.ok(files.length > 0, 'no stories');
  for (const name of files) {
    const raw = readFileSync(join(dir, name), 'utf8');
    const story = JSON.parse(raw);
    if (story.datetime !== undefined) {
      assert.match(story.datetime, DATETIME_OK, `${name} datetime`);
    }
    assert.deepEqual(dayHits(raw), [], name);
  }
  const pages = await readPages();
  const storyPages = pages.filter((page) => page.file.startsWith(join(dist, 'stories')) || page.file === join(dist, 'index.html'));
  assert.ok(storyPages.length > 0, 'no story html');
  for (const page of storyPages) {
    assert.deepEqual(dayHits(page.html), [], page.file);
  }
});
