import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import {
  ALLOW,
  canon,
  dist,
  fileToPath,
  readJsonDir,
  readPages,
  resolveInternal,
  root,
} from '../checks/html.mjs';

function collectRefs(html) {
  const refs = [];
  const pattern = /\s(?:href|src)=["']([^"']+)["']/gi;
  for (const match of html.matchAll(pattern)) {
    const value = match[1];
    if (value === undefined || value.trim() === '') throw new Error('empty link');
    refs.push(value);
  }
  return refs;
}

test('internal links resolve', async () => {
  const pages = await readPages();
  let internal = 0;
  for (const page of pages) {
    const basePath = fileToPath(page.file);
    for (const href of collectRefs(page.html)) {
      if (/^\s*javascript:/i.test(href)) throw new Error(`script url in ${page.file}`);
      if (/^https?:\/\//i.test(href)) continue;
      if (href.startsWith('data:') || href.startsWith('mailto:') || href.startsWith('tel:')) {
        throw new Error(`unexpected link ${href}`);
      }
      internal += 1;
      const url = new URL(href, `https://fleet.local${basePath}`);
      if (url.origin !== 'https://fleet.local') throw new Error(`bad internal ${href}`);
      const file = resolveInternal(url.pathname);
      assert.ok(file, `${href} from ${basePath}`);
      if (url.hash !== '') {
        assert.ok(file.endsWith('.html'), `${href} hash target`);
        const id = url.hash.slice(1);
        assert.match(id, /^[A-Za-z][\w:-]*$/, id);
        const target = pages.find((item) => item.file === file);
        assert.ok(target, `missing page for ${href}`);
        assert.match(target.html, new RegExp(`\\sid=["']${id}["']`), `${id} from ${basePath}`);
      }
    }
  }
  assert.ok(internal > 0, 'no internal links');
  const styles = readdirSync(join(dist, '_astro')).filter((name) => name.endsWith('.css'));
  assert.ok(styles.length > 0, 'no stylesheet');
  let assets = 0;
  for (const name of styles) {
    const css = readFileSync(join(dist, '_astro', name), 'utf8');
    for (const match of css.matchAll(/url\(([^)]+)\)/g)) {
      const raw = match[1];
      if (raw === undefined) throw new Error('empty css url');
      const href = raw.replace(/["']/g, '');
      assets += 1;
      assert.ok(href.startsWith('/'), href);
      assert.equal(/^https?:/i.test(href), false, href);
      assert.ok(resolveInternal(href), href);
    }
  }
  assert.ok(assets > 0, 'stylesheet has no files');
});

test('external links are allowlisted', async () => {
  assert.ok(ALLOW.length > 0, 'empty allowlist');
  const artifacts = readJsonDir(join(root, 'src/content/artifacts'));
  assert.ok(artifacts.length > 0, 'no artifacts');
  const pages = await readPages();
  const html = pages.map((page) => page.html).join('\n');
  const seen = new Set();
  for (const page of pages) {
    for (const href of collectRefs(page.html)) {
      if (!/^https?:\/\//i.test(href)) continue;
      const canonical = canon(href);
      assert.ok(ALLOW.includes(canonical), canonical);
      seen.add(canonical);
    }
  }
  assert.ok(seen.size > 0, 'no external links');
  for (const artifact of artifacts) {
    const canonical = canon(artifact.data.href);
    assert.ok(ALLOW.includes(canonical), artifact.data.href);
    assert.ok(html.includes(artifact.data.href), artifact.id);
  }
  for (const href of ALLOW) {
    assert.ok(seen.has(href), `missing ${href}`);
  }
});

test('built pages ship no client script', async () => {
  const pages = await readPages();
  for (const page of pages) {
    assert.doesNotMatch(page.html, /<script/i, page.file);
    assert.doesNotMatch(page.html, /\son[a-z]+=/i, page.file);
  }
});
