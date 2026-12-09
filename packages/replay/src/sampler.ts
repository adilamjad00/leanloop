export interface SampleItem {
  traceId: string;
  taskType: string | null;
  outcome: string;
  costUsd: number;
}

export interface StratifiedSample<T extends SampleItem> extends SampleItem {
  item: T;
}

/** Deterministic 32-bit hash so a seed and trace id always give the same order. */
function hashSeed(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function stratumKey(item: SampleItem): string {
  return `${item.taskType ?? "unclassified"}|${item.outcome || "unknown"}`;
}

/**
 * Stratified, deterministic sample. Strata are task type and outcome, so a
 * replay covers the same mix of work as production instead of over-sampling
 * the most common trace. Allocation is proportional with largest remainders.
 */
export function stratifiedSample<T extends SampleItem>(
  items: readonly T[],
  size: number,
  seed = 0,
): T[] {
  const requested = Math.max(0, Math.floor(size));
  if (requested === 0 || items.length === 0) return [];
  if (requested >= items.length) {
    return [...items].sort(
      (a, b) => hashSeed(`${seed}:${a.traceId}`) - hashSeed(`${seed}:${b.traceId}`),
    );
  }

  const strata = new Map<string, T[]>();
  for (const item of items) {
    const key = stratumKey(item);
    const group = strata.get(key) ?? [];
    group.push(item);
    strata.set(key, group);
  }

  const order = (a: T, b: T) => hashSeed(`${seed}:${a.traceId}`) - hashSeed(`${seed}:${b.traceId}`);
  const keys = [...strata.keys()].sort();
  for (const key of keys) strata.get(key)?.sort(order);

  const total = items.length;
  const allocations = keys.map((key) => {
    const group = strata.get(key) ?? [];
    const exact = (group.length / total) * requested;
    const floor = Math.min(group.length, Math.floor(exact));
    return { key, exact, floor, take: floor };
  });

  let assigned = allocations.reduce((sum, entry) => sum + entry.take, 0);
  const byRemainder = [...allocations].sort((a, b) => {
    const remainder = (b.exact % 1) - (a.exact % 1);
    return remainder !== 0 ? remainder : a.key.localeCompare(b.key);
  });
  while (assigned < requested) {
    let grew = false;
    for (const entry of byRemainder) {
      if (assigned >= requested) break;
      const group = strata.get(entry.key) ?? [];
      if (entry.take >= group.length) continue;
      entry.take += 1;
      assigned += 1;
      grew = true;
    }
    if (!grew) break;
  }

  const picked: T[] = [];
  for (const key of keys) {
    const entry = allocations.find((candidate) => candidate.key === key);
    if (!entry) continue;
    picked.push(...(strata.get(entry.key) ?? []).slice(0, entry.take));
  }
  return picked.sort(order);
}
