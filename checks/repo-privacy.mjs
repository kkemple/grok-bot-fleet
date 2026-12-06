import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function loadDigests(path) {
  const lines = readFileSync(path, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (lines.length === 0) throw new Error('digest list is empty');
  for (const line of lines) {
    if (!/^[0-9a-f]{64}$/.test(line)) throw new Error('digest list has a bad line');
  }
  return new Set(lines);
}

export function privateHits(text, digests) {
  const hits = new Set();
  const lower = text.toLowerCase();
  for (const match of lower.matchAll(/(?<!\d)\d{4}(?!\d)/g)) {
    const token = match[0];
    if (token === undefined) continue;
    const digest = sha256(token);
    if (digests.has(digest)) hits.add(digest);
  }
  const words = lower.match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) ?? [];
  for (let size = 1; size <= 3; size += 1) {
    for (let index = 0; index + size <= words.length; index += 1) {
      const gram = words.slice(index, index + size).join(' ');
      const digest = sha256(gram);
      if (digests.has(digest)) hits.add(digest);
    }
  }
  return [...hits];
}

export function trackedTextFiles(root) {
  const listed = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' });
  const paths = listed.split('\0').filter((rel) => rel.length > 0);
  if (paths.length === 0) throw new Error('git ls-files returned nothing');
  const files = [];
  for (const rel of paths) {
    if (rel === 'package-lock.json') continue;
    const buf = readFileSync(join(root, rel));
    if (buf.includes(0)) continue;
    files.push({ rel, text: buf.toString('utf8') });
  }
  if (files.length === 0) throw new Error('no tracked text files');
  return files;
}
