export interface PlotBot {
  id: string;
  data: {
    name: string;
    role: string;
    order: number;
    gate: 'arbiter' | 'none';
    gateNote: 'explicit' | 'none';
    dispatch: boolean;
  };
}

export interface RoleOrder {
  id: string;
  data: {
    order: number;
  };
}

export type StoryBlock =
  | { type: 'p'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; label: string; items: readonly string[] };

export function labelCase(value: string): string {
  const text = required(value, 'label');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function required(value: string, label: string): string {
  if (value.trim() === '') throw new Error(`missing ${label}`);
  return value;
}

export function byOrder<T extends { data: { order: number } }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.data.order - b.data.order);
}

export function byRoleThenOrder<T extends { data: { role: string; order: number } }>(
  items: readonly T[],
  roles: readonly RoleOrder[],
): T[] {
  const roleOrder = new Map(roles.map((role) => [role.id, role.data.order]));
  return [...items].sort((a, b) => {
    const left = roleOrder.get(a.data.role);
    const right = roleOrder.get(b.data.role);
    if (left === undefined || right === undefined) {
      throw new Error(`missing role order for ${a.data.role} or ${b.data.role}`);
    }
    if (left !== right) return left - right;
    return a.data.order - b.data.order;
  });
}

export function botsInRole<T extends { data: { role: string; order: number } }>(
  bots: readonly T[],
  roleId: string,
): T[] {
  return byOrder(bots.filter((bot) => bot.data.role === roleId));
}

export function joinList(items: readonly string[]): string {
  if (items.length === 0) throw new Error('empty list');
  if (items.length === 1) {
    const only = items[0];
    if (only === undefined) throw new Error('empty list');
    return only;
  }
  if (items.length === 2) {
    const left = items[0];
    const right = items[1];
    if (left === undefined || right === undefined) throw new Error('empty list');
    return `${left} and ${right}`;
  }
  const last = items[items.length - 1];
  if (last === undefined) throw new Error('empty list');
  return `${items.slice(0, -1).join(', ')}, and ${last}`;
}

export function lead(blocks: readonly StoryBlock[]): string {
  for (const block of blocks) {
    if (block.type === 'p') return block.text;
  }
  throw new Error('story has no paragraph');
}

export function selectPlot(bots: readonly PlotBot[], roles: readonly RoleOrder[]) {
  const dispatchers = bots.filter((bot) => bot.data.dispatch);
  if (dispatchers.length !== 1) throw new Error(`dispatch count ${dispatchers.length}`);
  const judges = bots.filter((bot) => bot.data.role === 'judge');
  if (judges.length !== 1) throw new Error(`judge count ${judges.length}`);
  const gated = byRoleThenOrder(
    bots.filter((bot) => bot.data.gate === 'arbiter'),
    roles,
  );
  if (gated.length === 0) throw new Error('no gated builders');
  const exceptions = byRoleThenOrder(
    bots.filter((bot) => bot.data.gateNote === 'explicit'),
    roles,
  );
  if (exceptions.length === 0) throw new Error('no explicit ungated bots');
  for (const bot of gated) {
    if (bot.data.role !== 'builders') throw new Error(`${bot.id} is gated but not a builder`);
    if (bot.data.gateNote === 'explicit') throw new Error(`${bot.id} cannot be gated and an exception`);
  }
  for (const bot of exceptions) {
    if (bot.data.gate !== 'none') throw new Error(`${bot.id} cannot be gated and an exception`);
  }
  const dispatch = dispatchers[0];
  const judge = judges[0];
  if (!dispatch || !judge) throw new Error('plot selection');
  return { dispatch, judge, gated, exceptions };
}

export function plotCaption(input: {
  dispatch: string;
  gated: readonly string[];
  judge: string;
  human: string;
  exceptions: readonly string[];
  fail: string;
  pass: string;
  open: string;
}): string {
  const dispatch = required(input.dispatch, 'dispatch');
  const judge = required(input.judge, 'judge');
  const human = required(input.human, 'human');
  const fail = required(input.fail, 'fail');
  const pass = required(input.pass, 'pass');
  const openLabel = labelCase(input.open);
  return `${dispatch} sends the work to ${joinList(input.gated)}. They hand the artifact to ${judge}. A ${fail} goes back to the builder. A ${pass} goes to ${human}. ${openLabel}: ${joinList(input.exceptions)}.`;
}
