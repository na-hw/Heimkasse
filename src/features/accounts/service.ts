import type { Repositories } from "@/features/repositories";
import { AppError } from "@/lib/errors/AppError";
import type { DeletedFilter } from "@/lib/db/repository";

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

/** Permanently deletes an account from the trash; refused while anything (even trashed) references it. */
export async function purgeAccount(repos: Repositories, id: string): Promise<void> {
  if ((await countReferences(repos, id, "include")) > 0)
    throw new AppError("in_use", `account ${id} is referenced`);
  await repos.accounts.purge([id]);
}
