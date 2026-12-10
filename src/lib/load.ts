import { getCollection, type CollectionEntry } from 'astro:content';
import {
  botsInRole,
  byOrder,
  lead,
  required,
  selectPlot,
  type StoryBlock,
} from './fleet';

export interface Board {
  site: CollectionEntry<'site'>;
  roles: CollectionEntry<'roles'>[];
  bots: CollectionEntry<'bots'>[];
  steps: CollectionEntry<'steps'>[];
  rhythm: CollectionEntry<'rhythm'>[];
  rules: CollectionEntry<'rules'>[];
  stories: CollectionEntry<'stories'>[];
  artifacts: CollectionEntry<'artifacts'>[];
}

const idPattern = /^[a-z0-9-]+$/;
const datetimePattern = /^\d{4}(-\d{2})?$/;

function uniqueOrders(items: readonly { id: string; data: { order: number } }[], label: string): void {
  const seen = new Set<number>();
  for (const item of items) {
    if (seen.has(item.data.order)) throw new Error(`duplicate ${label} order on ${item.id}`);
    seen.add(item.data.order);
  }
}

function assertId(id: string, label: string): void {
  if (!idPattern.test(id)) throw new Error(`bad ${label} id ${id}`);
}

export function requireArtifact(
  artifacts: readonly CollectionEntry<'artifacts'>[],
  id: string,
): CollectionEntry<'artifacts'> {
  const found = artifacts.find((artifact) => artifact.id === id);
  if (!found) throw new Error(`missing artifact ${id}`);
  return found;
}

function audit(board: Board): void {
  const { site, roles, bots, steps, rhythm, rules, stories, artifacts } = board;
  for (const entry of [...roles, ...bots, ...steps, ...rhythm, ...rules, ...stories, ...artifacts, site]) {
    assertId(entry.id, 'entry');
  }
  uniqueOrders(roles, 'role');
  uniqueOrders(steps, 'step');
  uniqueOrders(rhythm, 'rhythm');
  uniqueOrders(rules, 'rule');
  uniqueOrders(stories, 'story');
  uniqueOrders(artifacts, 'artifact');
  const roleIds = new Set(roles.map((role) => role.id));
  for (const role of roles) {
    const group = botsInRole(bots, role.id);
    if (group.length === 0) throw new Error(`empty role ${role.id}`);
    uniqueOrders(group, role.id);
  }
  for (const bot of bots) {
    if (!roleIds.has(bot.data.role)) throw new Error(`bot ${bot.id} has unknown role ${bot.data.role}`);
  }
  selectPlot(bots, roles);
  const hrefs = new Set<string>();
  for (const artifact of artifacts) {
    let url: URL;
    try {
      url = new URL(artifact.data.href);
    } catch {
      throw new Error(`bad artifact url ${artifact.id}`);
    }
    if (url.protocol !== 'https:') throw new Error(`artifact protocol ${artifact.id}`);
    if (hrefs.has(url.href)) throw new Error(`duplicate href ${artifact.id}`);
    hrefs.add(url.href);
  }
  requireArtifact(artifacts, site.data.creditLink);
  required(site.data.human, 'human');
  const ruleIds = new Set(rules.map((rule) => rule.id));
  const gates = rules.filter((rule) => rule.data.showGate === true);
  if (gates.length !== 1) throw new Error(`showGate count ${gates.length}`);
  for (const rule of rules) {
    if (rule.data.artifact) requireArtifact(artifacts, rule.data.artifact);
  }
  const storyIds = new Set(stories.map((story) => story.id));
  for (const item of rhythm) {
    const hasAnchor = item.data.anchor !== undefined;
    const hasLabel = item.data.anchorLabel !== undefined;
    if (hasAnchor !== hasLabel) throw new Error(`rhythm anchor pair ${item.id}`);
    if (item.data.anchor && !ruleIds.has(item.data.anchor)) {
      throw new Error(`rhythm anchor ${item.id} -> ${item.data.anchor}`);
    }
  }
  for (const story of stories) {
    lead(story.data.blocks as readonly StoryBlock[]);
    if (story.data.datetime !== undefined && !datetimePattern.test(story.data.datetime)) {
      throw new Error(`bad datetime ${story.id}`);
    }
    if (story.data.related) {
      if (story.data.related === story.id) throw new Error(`story ${story.id} relates to itself`);
      if (!storyIds.has(story.data.related)) throw new Error(`missing story ${story.data.related}`);
    }
    for (const link of story.data.links) requireArtifact(artifacts, link);
  }
}

export async function loadBoard(): Promise<Board> {
  const [siteAll, roles, bots, steps, rhythm, rules, stories, artifacts] = await Promise.all([
    getCollection('site'),
    getCollection('roles'),
    getCollection('bots'),
    getCollection('steps'),
    getCollection('rhythm'),
    getCollection('rules'),
    getCollection('stories'),
    getCollection('artifacts'),
  ]);
  if (siteAll.length !== 1) throw new Error(`site entries: ${siteAll.length}`);
  const site = siteAll[0];
  if (!site) throw new Error('site missing');
  const board: Board = {
    site,
    roles: byOrder(roles),
    bots,
    steps: byOrder(steps),
    rhythm: byOrder(rhythm),
    rules: byOrder(rules),
    stories: byOrder(stories),
    artifacts: byOrder(artifacts),
  };
  audit(board);
  return board;
}
