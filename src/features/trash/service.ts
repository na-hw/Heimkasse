import { purgeAccount } from "@/features/accounts/service";
import { purgeWithAttachments } from "@/features/attachments/service";
import { purgeCategory } from "@/features/categories/service";
import { purgeGoals } from "@/features/goals/service";
import { purgeMeters } from "@/features/meters/service";
import { nextRunFrom } from "@/features/recurring/service";
import type { Repositories } from "@/features/repositories";
import { AppError } from "@/lib/errors/AppError";

/** Repository of each trash tab. */
export const TRASH_SOURCES = {
  transactions: (r: Repositories) => r.transactions,
  accounts: (r: Repositories) => r.accounts,
  categories: (r: Repositories) => r.categories,
  recurring: (r: Repositories) => r.recurringRules,
  budgets: (r: Repositories) => r.budgets,
  contracts: (r: Repositories) => r.contracts,
  meters: (r: Repositories) => r.meters,
  settlements: (r: Repositories) => r.utilitySettlements,
  goals: (r: Repositories) => r.savingsGoals,
};
export type TrashKind = keyof typeof TRASH_SOURCES;
export const TRASH_KINDS = Object.keys(TRASH_SOURCES) as TrashKind[];

/** There may be only one budget per category and one settlement per year. */
async function assertUnique(repos: Repositories, kind: TrashKind, ids: readonly string[]) {
  const unique = async <T extends { id: string; deleted_at: string | null }>(
    all: Promise<T[]>,
    key: (row: T) => unknown,
  ) => {
    const visible = (await all).filter((row) => row.deleted_at === null || ids.includes(row.id));
    if (new Set(visible.map(key)).size < visible.length)
      throw new AppError("already_exists", `${kind}: ${ids.join(", ")}`);
  };
  if (kind === "budgets")
    await unique(repos.budgets.list({ deleted: "include" }), (b) => b.category_id);
  if (kind === "settlements")
    await unique(repos.utilitySettlements.list({ deleted: "include" }), (s) => s.year);
}

/** Trashed accounts and categories (incl. parent categories) that the entries refer to. */
async function trashedReferences(repos: Repositories, kind: TrashKind, ids: readonly string[]) {
  const [entries, accounts, categories] = await Promise.all([
    Promise.all(ids.map((id) => TRASH_SOURCES[kind](repos).getOrThrow(id))),
    repos.accounts.list({ deleted: "only" }),
    repos.categories.list({ deleted: "only" }),
  ]);
  const used = new Set(
    entries.flatMap((entry) =>
      ["account_id", "transfer_account_id", "category_id", "parent_id"].map(
        (field) => (entry as unknown as Record<string, unknown>)[field],
      ),
    ),
  );
  for (const c of categories) if (used.has(c.id)) used.add(c.parent_id);
  const missing = (row: { id: string }) => used.has(row.id) && !ids.includes(row.id);
  return {
    accounts: accounts.filter(missing).map((a) => a.id),
    categories: categories.filter(missing).map((c) => c.id),
  };
}

/**
 * Restores entries together with the trashed accounts and categories they need (atomic).
 * Like a resumed rule, a restored rule does not backfill the time it was gone.
 */
export async function restoreFromTrash(
  repos: Repositories,
  kind: TrashKind,
  ids: readonly string[],
  today: string,
): Promise<void> {
  await assertUnique(repos, kind, ids);
  const references = await trashedReferences(repos, kind, ids);
  const ops = [
    ...repos.accounts.prepareRestore(references.accounts),
    ...repos.categories.prepareRestore(references.categories),
    ...TRASH_SOURCES[kind](repos).prepareRestore(ids),
  ];
  if (kind === "recurring") {
    for (const id of ids) {
      const rule = await repos.recurringRules.getOrThrow(id);
      ops.push(repos.recurringRules.prepareUpdate(id, { next_run_date: nextRunFrom(rule, today) }));
    }
  }
  await repos.storage.write(ops);
}

/** Permanently deletes entries with everything that belongs to them. */
export async function purgeFromTrash(
  repos: Repositories,
  kind: TrashKind,
  ids: readonly string[],
): Promise<void> {
  if (kind === "accounts") for (const id of ids) await purgeAccount(repos, id);
  else if (kind === "categories") for (const id of ids) await purgeCategory(repos, id);
  else if (kind === "meters") await purgeMeters(repos, ids);
  else if (kind === "goals") await purgeGoals(repos, ids);
  else if (kind === "transactions") await purgeWithAttachments(repos, "transaction", ids);
  else if (kind === "contracts") await purgeWithAttachments(repos, "contract", ids);
  else await TRASH_SOURCES[kind](repos).purge(ids);
}
