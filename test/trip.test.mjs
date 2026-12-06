import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { root } from '../checks/html.mjs';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const PLAN_URL = 'https://raw.githubusercontent.com/kkemple/pacific-to-atlantic/main/src/data/plan.ts';
const README_URL = 'https://raw.githubusercontent.com/kkemple/pacific-to-atlantic/main/README.md';

async function readText(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.text();
}

function planFacts(plan) {
  const legs = [...plan.matchAll(/\{\s*id:\s*"[^"]+",\s*miles:\s*(\d+)/g)];
  if (legs.length === 0) throw new Error('plan has no ride miles');
  const miles = legs.reduce((sum, leg) => sum + Number(leg[1]), 0);
  const depart = plan.match(/departSanFrancisco:\s*"(\d{4})-(\d{2})-\d{2}"/);
  if (!depart) throw new Error('plan has no departure');
  const year = depart[1];
  const month = depart[2];
  if (!year || !month) throw new Error('plan departure is incomplete');
  const monthIndex = Number(month) - 1;
  const monthName = MONTHS[monthIndex];
  if (!monthName) throw new Error(`plan month ${month}`);
  return { miles, year, month, monthName };
}

function readmeFacts(readme) {
  const milesMatch = readme.match(/planned total is ([\d,]+) miles/i);
  if (!milesMatch?.[1]) throw new Error('readme has no planned total');
  const label = readme.match(/depart label on the trip form is `([A-Za-z]+) (\d{4})`/);
  if (!label?.[1] || !label[2]) throw new Error('readme has no depart label');
  return {
    miles: Number(milesMatch[1].replace(/,/g, '')),
    monthName: label[1],
    year: label[2],
  };
}

test('trip story matches pacific-to-atlantic source', async () => {
  const plan = planFacts(await readText(PLAN_URL));
  const readme = readmeFacts(await readText(README_URL));
  assert.equal(plan.miles, readme.miles, 'plan miles and readme miles disagree');
  assert.equal(plan.year, readme.year, 'plan year and readme year disagree');
  assert.equal(plan.monthName, readme.monthName, 'plan month and readme month disagree');
  const story = JSON.parse(
    readFileSync(join(root, 'src/content/stories/pacific-to-atlantic.json'), 'utf8'),
  );
  const text = JSON.stringify(story);
  const milesMatch = text.match(/(\d{1,3}(?:,\d{3})+)\s+miles/);
  if (!milesMatch?.[1]) throw new Error('story has no mile total');
  assert.equal(Number(milesMatch[1].replace(/,/g, '')), plan.miles);
  assert.equal(typeof story.datetime, 'string');
  assert.equal(story.datetime.slice(0, 7), `${plan.year}-${plan.month}`);
  assert.match(text, new RegExp(`\\b${plan.monthName}\\b`));
  assert.match(text, new RegExp(`\\b${plan.year}\\b`));
  for (const name of MONTHS) {
    if (name === plan.monthName) continue;
    assert.doesNotMatch(text, new RegExp(`\\b${name}\\s+${plan.year}\\b`));
  }
});
