import type { Repositories } from "@/features/repositories";
import { reorder } from "@/features/shared/reorder";
import { AppError } from "@/lib/errors/AppError";
import type { DeletedFilter } from "@/lib/db/repository";
import type { WriteOp } from "@/lib/db/types";
import type { Account } from "./schemas";

/** Transactions and recurring rules that reference the account as source or transfer target. */
async function countReferences(repos: Repositories, id: string, deleted: DeletedFilter) {
  const counts = await Promise.all(
    [repos.transactions, repos.recurringRules].flatMap((repo) =>
      ["account_id", "transfer_account_id"].map((field) =>
        repo.count({ where: [{ field, op: "eq", value: id }], deleted }),
      ),
    ),
  );
  return counts.reduce((a, b) => a + b, 0);
}

/** Active transactions and recurring rules that reference the account. */
export function accountUsage(repos: Repositories, id: string): Promise<number> {
  return countReferences(repos, id, "exclude");
}

/** Persists a new order after moving one account up or down. */
export async function moveAccount(
  repos: Repositories,
  siblings: readonly Account[],
  id: string,
  direction: "up" | "down",
) {
  const changes = reorder(siblings, id, direction);
  const ops: WriteOp[] = changes.map((c) =>
    repos.accounts.prepareUpdate(c.id, { sort_order: c.sort_order }),
  );
  await repos.storage.write(ops);
  return changes.length > 0;
}

/** Permanently deletes an account from the trash; refused while anything (even trashed) references it. */
export async function purgeAccount(repos: Repositories, id: string): Promise<void> {
  if ((await countReferences(repos, id, "include")) > 0)
    throw new AppError("in_use", `account ${id} is referenced`);
  await repos.accounts.purge([id]);
}
