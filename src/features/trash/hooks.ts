"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/components/providers/RepositoriesContext";
import { toast } from "@/components/ui";
import { purgeAccount } from "@/features/accounts/service";
import { purgeWithAttachments } from "@/features/attachments/service";
import { purgeCategory } from "@/features/categories/service";
import { purgeGoals } from "@/features/goals/service";
import { purgeMeters } from "@/features/meters/service";
import { queryKeys } from "@/features/queryKeys";
import type { Repositories } from "@/features/repositories";
import { useDataMutation } from "@/features/shared/useDataMutation";

/** Repository of each trash tab. */
const SOURCES = {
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
export type TrashKind = keyof typeof SOURCES;
export const TRASH_KINDS = Object.keys(SOURCES) as TrashKind[];

export type TrashData = {
  [K in TrashKind]: Awaited<ReturnType<ReturnType<(typeof SOURCES)[K]>["list"]>>;
};

/** All soft-deleted entities, newest deletions first. */
export function useTrash() {
  const repos = useRepositories();
  return useQuery({
    queryKey: queryKeys.trash,
    queryFn: async () => {
      const lists = await Promise.all(
        TRASH_KINDS.map(async (kind) => [
          kind,
          await SOURCES[kind](repos).list({
            deleted: "only",
            orderBy: [{ field: "deleted_at", direction: "desc" }],
          }),
        ]),
      );
      return Object.fromEntries(lists) as TrashData;
    },
  });
}

async function purge(repos: Repositories, kind: TrashKind, ids: readonly string[]) {
  if (kind === "accounts") for (const id of ids) await purgeAccount(repos, id);
  else if (kind === "categories") for (const id of ids) await purgeCategory(repos, id);
  else if (kind === "meters") await purgeMeters(repos, ids);
  else if (kind === "goals") await purgeGoals(repos, ids);
  else if (kind === "transactions") await purgeWithAttachments(repos, "transaction", ids);
  else if (kind === "contracts") await purgeWithAttachments(repos, "contract", ids);
  else await SOURCES[kind](repos).purge(ids);
}

export function useTrashMutations() {
  const { t } = useTranslation();
  const restore = useDataMutation({
    mutationFn: (repos, { kind, ids }: { kind: TrashKind; ids: string[] }) =>
      SOURCES[kind](repos).restore(ids),
    onSuccess: () => toast.success(t("trash.restored")),
  });
  const remove = useDataMutation({
    mutationFn: (repos, { kind, ids }: { kind: TrashKind; ids: string[] }) =>
      purge(repos, kind, ids),
    onSuccess: () => toast.success(t("trash.purged")),
  });
  return { restore, remove };
}
