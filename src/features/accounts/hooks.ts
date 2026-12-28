"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/components/providers/RepositoriesContext";
import { toast } from "@/components/ui";
import { queryKeys } from "@/features/queryKeys";
import { useDataMutation } from "@/features/shared/useDataMutation";
import { useMoveItem, useRemoveById } from "@/features/shared/useEntityMutations";
import { allTransactionsQuery } from "@/features/transactions/queries";
import { useUiStore } from "@/lib/preferences/uiStore";
import { computeBalances } from "./balances";
import type { Account, AccountCreate, AccountUpdate } from "./schemas";
import { accountUsage } from "./service";

const splitArchived = (all: Account[]) => ({
  all,
  active: all.filter((a) => !a.archived),
  archived: all.filter((a) => a.archived),
});

/** All non-deleted accounts in display order, split into active and archived. */
export function useAccounts() {
  const repos = useRepositories();
  return useQuery({
    queryKey: queryKeys.accounts,
    queryFn: () => repos.accounts.list({ orderBy: [{ field: "sort_order" }, { field: "name" }] }),
    select: splitArchived,
  });
}

/** Preselected account of new entries: the last used one, else the first active one. */
export function useDefaultAccountId(): string | null {
  const lastAccountId = useUiStore((s) => s.lastAccountId);
  const active = useAccounts().data?.active ?? [];
  return (active.find((a) => a.id === lastAccountId) ?? active[0])?.id ?? null;
}

/** Current balance per account id. */
export function useAccountBalances() {
  const accounts = useAccounts().data;
  const transactions = useQuery(allTransactionsQuery(useRepositories())).data;
  return useMemo(
    () => accounts && transactions && computeBalances(accounts.all, transactions),
    [accounts, transactions],
  );
}

/** Returns how many transactions/rules use an account (for archive-instead-of-delete). */
export function useAccountUsageCheck() {
  const repos = useRepositories();
  return (id: string) => accountUsage(repos, id);
}

export function useAccountMutations() {
  const { t } = useTranslation();

  const create = useDataMutation({
    mutationFn: (repos, input: AccountCreate) => repos.accounts.create(input),
    onSuccess: () => toast.success(t("accounts.created")),
  });

  const update = useDataMutation({
    mutationFn: (repos, { id, patch }: { id: string; patch: AccountUpdate }) =>
      repos.accounts.update(id, patch),
    optimistic: ({ id, patch }, cache) =>
      cache.updateLists<Account>(queryKeys.accounts, (list) =>
        list.map((a) => (a.id === id ? ({ ...a, ...patch } as Account) : a)),
      ),
    onSuccess: () => toast.success(t("accounts.saved")),
  });

  const setArchived = useDataMutation({
    mutationFn: (repos, { id, archived }: { id: string; archived: boolean }) =>
      repos.accounts.update(id, { archived }),
    onSuccess: (_r, { archived }) =>
      toast.success(t(archived ? "accounts.archived" : "accounts.unarchived")),
  });

  const remove = useRemoveById((r) => r.accounts, t("accounts.deleted"));

  const move = useMoveItem((r) => r.accounts);

  return { create, update, setArchived, remove, move };
}
