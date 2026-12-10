import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const site = defineCollection({
  loader: glob({ base: './src/content/site', pattern: 'site.json' }),
  schema: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    thesis: z.string().min(1),
    observed: z.string().min(1),
    remediated: z.string().min(1),
    remediatedBody: z.string().min(1),
    called: z.string().min(1),
    bridge: z.string().min(1),
    human: z.string().min(1),
    humanRole: z.string().min(1),
    name: z.string().min(1),
    credit: z.string().min(1),
    creditLink: z.string().min(1),
    closing: z.string().min(1),
    ask: z.string().min(1),
    pass: z.string().min(1),
    fail: z.string().min(1),
    open: z.string().min(1),
    dispatchLabel: z.string().min(1),
  }),
});

const roles = defineCollection({
  loader: glob({ base: './src/content/roles', pattern: '*.json' }),
  schema: z.object({
    title: z.string().min(1),
    short: z.string().min(1),
    summary: z.string().min(1),
    order: z.number().int(),
  }),
});

const bots = defineCollection({
  loader: glob({ base: './src/content/bots', pattern: '*.json' }),
  schema: z.object({
    name: z.string().min(1),
    role: z.string().min(1),
    job: z.string().min(1),
    never: z.array(z.string().min(1)).min(2).max(2),
    wake: z.string().min(1),
    gate: z.enum(['arbiter', 'none']),
    gateNote: z.enum(['explicit', 'none']),
    dispatch: z.boolean(),
    order: z.number().int(),
  }),
});

const steps = defineCollection({
  loader: glob({ base: './src/content/steps', pattern: '*.json' }),
  schema: z.object({
    title: z.string().min(1),
    body: z.string().min(1),
    order: z.number().int(),
  }),
});

const rhythm = defineCollection({
  loader: glob({ base: './src/content/rhythm', pattern: '*.json' }),
  schema: z.object({
    title: z.string().min(1),
    body: z.string().min(1),
    order: z.number().int(),
    anchor: z.string().min(1).optional(),
    anchorLabel: z.string().min(1).optional(),
  }),
});

const rules = defineCollection({
  loader: glob({ base: './src/content/rules', pattern: '*.json' }),
  schema: z.object({
    title: z.string().min(1),
    body: z.string().min(1),
    order: z.number().int(),
    artifact: z.string().min(1).optional(),
    showGate: z.boolean().optional(),
  }),
});

const block = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('p'),
    text: z.string().min(1),
  }),
  z.object({
    type: z.literal('quote'),
    text: z.string().min(1),
  }),
  z.object({
    type: z.literal('list'),
    label: z.string().min(1),
    items: z.array(z.string().min(1)).min(1),
  }),
]);

const stories = defineCollection({
  loader: glob({ base: './src/content/stories', pattern: '*.json' }),
  schema: z.object({
    title: z.string().min(1),
    kicker: z.string().min(1),
    when: z.string().min(1),
    datetime: z.string().min(1).optional(),
    blocks: z.array(block).min(1),
    links: z.array(z.string().min(1)),
    related: z.string().min(1).optional(),
    order: z.number().int(),
  }),
});

const artifacts = defineCollection({
  loader: glob({ base: './src/content/artifacts', pattern: '*.json' }),
  schema: z.object({
    label: z.string().min(1),
    href: z.string().min(1),
    detail: z.string().min(1),
    order: z.number().int(),
  }),
});

export const collections = {
  site,
  roles,
  bots,
  steps,
  rhythm,
  rules,
  stories,
  artifacts,
};
