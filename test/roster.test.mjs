import assert from 'node:assert/strict';
import { join } from 'node:path';
import test from 'node:test';
import { decode, readJsonDir, readPages, root } from '../checks/html.mjs';

const EXPECTED_BOTS = [
  'arbiter',
  'astra',
  'astro',
  'beacon',
  'blueprint',
  'deputy',
  'dr-eggbot',
  'echo',
  'foundry',
  'hearth',
  'keeper',
  'kernel',
  'ledger',
  'samwise',
  'scratch',
  'signal',
  'steward',
  'vex',
  'zero',
];

const EXPECTED_ROLES = ['builders', 'curators', 'judge', 'lab', 'staff', 'watchers'];

test('roster entries render', async () => {
  const bots = readJsonDir(join(root, 'src/content/bots'));
  const roles = readJsonDir(join(root, 'src/content/roles'));
  assert.deepEqual(
    bots.map((bot) => bot.id).sort(),
    [...EXPECTED_BOTS].sort(),
  );
  assert.deepEqual(
    roles.map((role) => role.id).sort(),
    [...EXPECTED_ROLES].sort(),
  );
  const pages = await readPages();
  const html = decode(pages.map((page) => page.html).join('\n'));
  assert.ok(html.length > 0, 'built html is empty');
  for (const role of roles) {
    assert.ok(html.includes(role.data.title), role.data.title);
    assert.ok(html.includes(role.data.summary), role.data.summary);
    const members = bots.filter((bot) => bot.data.role === role.id);
    assert.ok(members.length > 0, `empty role ${role.id}`);
  }
  const builderIds = bots.filter((bot) => bot.data.role === 'builders').map((bot) => bot.id).sort();
  assert.deepEqual(builderIds, ['astro', 'foundry', 'kernel', 'samwise']);
  for (const bot of bots) {
    assert.equal(typeof bot.data.name, 'string', bot.id);
    assert.equal(typeof bot.data.job, 'string', bot.id);
    assert.equal(typeof bot.data.wake, 'string', bot.id);
    assert.ok(Array.isArray(bot.data.never) && bot.data.never.length === 2, bot.id);
    assert.ok(html.includes(bot.data.name), bot.data.name);
    assert.ok(html.includes(bot.data.job), `${bot.id} job`);
    assert.ok(html.includes(bot.data.wake), `${bot.id} wake`);
    for (const item of bot.data.never) {
      assert.ok(html.includes(item), `${bot.id} never`);
    }
  }
});

test('stories render', async () => {
  const stories = readJsonDir(join(root, 'src/content/stories'));
  assert.ok(stories.length > 0, 'no stories');
  const pages = await readPages();
  const html = decode(pages.map((page) => page.html).join('\n'));
  for (const story of stories) {
    assert.ok(html.includes(story.data.title), story.data.title);
    assert.ok(html.includes(story.data.kicker), story.data.kicker);
    assert.ok(html.includes(story.data.when), story.data.when);
    assert.ok(Array.isArray(story.data.blocks) && story.data.blocks.length > 0, story.id);
    for (const block of story.data.blocks) {
      if (block.type === 'p' || block.type === 'quote') {
        assert.equal(typeof block.text, 'string', story.id);
        assert.ok(html.includes(block.text), `${story.id} ${block.type}`);
      } else if (block.type === 'list') {
        assert.ok(html.includes(block.label), `${story.id} list`);
        assert.ok(Array.isArray(block.items) && block.items.length > 0, story.id);
        for (const item of block.items) assert.ok(html.includes(item), `${story.id} item`);
      } else {
        throw new Error(`unknown block ${story.id}`);
      }
    }
  }
});
