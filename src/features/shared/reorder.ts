import type { StorageAdapter, WriteOp } from "@/lib/db/types";

export type MoveDirection = "up" | "down";

/**
 * Moves an item one step up/down among its siblings and returns the new
 * sort_order for every sibling (normalized 0..n-1).
 */
export function reorder<T extends { id: string }>(
  siblings: readonly T[],
  id: string,
  direction: MoveDirection,
): Array<{ id: string; sort_order: number }> {
  const index = siblings.findIndex((s) => s.id === id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= siblings.length) return [];
  const next = [...siblings];
  const [moved] = next.splice(index, 1);
  if (!moved) return [];
  next.splice(target, 0, moved);
  return next.map((s, i) => ({ id: s.id, sort_order: i }));
}

/** Persists a new order after moving one item up or down; false if it was already at the edge. */
export async function moveItem(
  storage: StorageAdapter,
  repo: { prepareUpdate: (id: string, patch: { sort_order: number }) => WriteOp },
  siblings: readonly { id: string }[],
  id: string,
  direction: MoveDirection,
): Promise<boolean> {
  const changes = reorder(siblings, id, direction);
  await storage.write(changes.map((c) => repo.prepareUpdate(c.id, { sort_order: c.sort_order })));
  return changes.length > 0;
}
