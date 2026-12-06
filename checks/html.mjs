import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const dist = join(root, 'dist');

export const BANNED = [
  'robinhood',
  'constraint-trading-lab',
  'constraint-trading',
  'plaid',
  'vault',
  'webhook',
  'build hook',
  'incarcerated',
  'prison',
  'sentry',
  'salesforce',
  'credit score',
  'balance',
  'tickers',
];

export const ALLOW = [
  'https://github.com/kkemple/pacific-to-atlantic',
  'https://pacific-to-atlantic.netlify.app',
  'https://github.com/kkemple/kurtiskemple.com/pull/45',
  'https://kurtiskemple.com/llms.txt',
  'https://github.com/kkemple/ai-noai-html-tag-rfp',
  'https://github.com/kkemple/ai-noai-html-tag-rfp/blob/main/proposal/explainer.md',
  'https://kurtiskemple.com',
  'https://x.com/countingquanta',
  'https://www.youtube.com/watch?v=dzc89PndPmg',
  'https://github.com/kkemple/skills',
].map((href) => canon(href));

export function canon(href) {
  const url = new URL(href);
  let path = url.pathname;
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  return `${url.protocol}//${url.host.toLowerCase()}${path}${url.search}`;
}

export function decode(html) {
  let out = html;
  for (let pass = 0; pass < 2; pass += 1) {
    out = out
      .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
      .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&apos;|&#39;/gi, "'")
      .replace(/&amp;/gi, '&');
  }
  return out;
}

export function privacyHits(raw) {
  const hits = [];
  const passwordScope = raw.replace(/password-gated/gi, '');
  if (/password/i.test(passwordScope)) hits.push('password');
  const netlifyScope = raw.replace(
    /https:\/\/pacific-to-atlantic\.netlify\.app(?=\/|"|'|\s|<|$)/gi,
    '',
  );
  if (/netlify\.app/i.test(netlifyScope)) hits.push('netlify.app');
  const lower = raw.toLowerCase();
  for (const term of BANNED) {
    if (lower.includes(term)) hits.push(term);
  }
  if (/\b(?:bc-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i.test(raw)) {
    hits.push('agent-id');
  }
  if (
    /ending in \d{4}\b/i.test(raw) ||
    /(?:•{2,}|\*{2,})\s*\d{4}/.test(raw) ||
    /\b(?:last four|last 4|card)\s+\d{4}\b/i.test(raw)
  ) {
    hits.push('card');
  }
  return hits;
}

export async function htmlFiles() {
  if (!existsSync(dist)) throw new Error('dist is missing');
  const files = [];
  async function walk(dir) {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) await walk(path);
      else if (entry.name.endsWith('.html')) files.push(path);
    }
  }
  await walk(dist);
  if (files.length === 0) throw new Error('dist has no html');
  return files;
}

export async function readPages() {
  const files = await htmlFiles();
  const pages = [];
  for (const file of files) {
    pages.push({ file, html: await readFile(file, 'utf8') });
  }
  return pages;
}

export function readJsonDir(dir) {
  if (!existsSync(dir)) throw new Error(`missing ${dir}`);
  const files = readdirSync(dir).filter((name) => name.endsWith('.json'));
  if (files.length === 0) throw new Error(`no json in ${dir}`);
  return files.map((name) => ({
    id: name.replace(/\.json$/, ''),
    data: JSON.parse(readFileSync(join(dir, name), 'utf8')),
  }));
}

export function fileToPath(file) {
  const rel = relative(dist, file).split(sep).join('/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'/index.html'.length)}`;
  if (rel.endsWith('.html')) return `/${rel.slice(0, -'.html'.length)}`;
  return `/${rel}`;
}

export function resolveInternal(pathname) {
  const rel = decodeURIComponent(pathname.replace(/^\/+/, ''));
  const candidates =
    rel === ''
      ? [join(dist, 'index.html')]
      : [join(dist, rel), join(dist, rel, 'index.html'), join(dist, `${rel}.html`)];
  return candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile());
}
