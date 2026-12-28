"use client";

import { useTranslation } from "react-i18next";
import { announce, toast } from "@/components/ui";
import type { Repositories } from "@/features/repositories";
import type { WriteOp } from "@/lib/db/types";
import { type MoveDirection, moveItem } from "./reorder";
import { type OptimisticCache, useDataMutation } from "./useDataMutation";

interface TrashableRepository {
  softDelete: (ids: readonly string[]) => Promise<void>;
  restore: (ids: readonly string[]) => Promise<void>;
}

interface RemoveOptions<TVars> {
  repo: (repos: Repositories) => TrashableRepository;
  /** Toast title after deleting. */
  title: (vars: TVars) => string;
  /** Ids to delete for the mutation variables. */
  idsOf: (vars: TVars) => readonly string[];
  optimistic?: (vars: TVars, cache: OptimisticCache) => () => void;
}

/** Moves entities to the trash and offers "undo" in a toast. */
export function useRemoveWithUndo<TVars>({ repo, title, idsOf, optimistic }: RemoveOptions<TVars>) {
  const { t } = useTranslation();
  const restore = useDataMutation({
    mutationFn: (repos, ids: readonly string[]) => repo(repos).restore(ids),
    onSuccess: () => announce(t("transactions.restored")),
  });
  return useDataMutation({
    mutationFn: (repos, vars: TVars) => repo(repos).softDelete(idsOf(vars)),
    optimistic,
    onSuccess: (_result, vars) =>
      toast.show({
        title: title(vars),
        tone: "success",
        action: {
          label: t("common.undo"),
          altText: t("common.undo"),
          onAction: () => restore.mutate(idsOf(vars)),
        },
      }),
  });
}

/** `useRemoveWithUndo` for a single entity, called with its id. */
export function useRemoveById(repo: (repos: Repositories) => TrashableRepository, title: string) {
  return useRemoveWithUndo<string>({ repo, title: () => title, idsOf: (id) => [id] });
}

interface MoveVars {
  siblings: readonly { id: string }[];
  id: string;
  direction: MoveDirection;
}

/** Moves an entity one step up/down among its siblings. */
export function useMoveItem(
  repo: (repos: Repositories) => {
    prepareUpdate: (id: string, patch: { sort_order: number }) => WriteOp;
  },
) {
  const { t } = useTranslation();
  return useDataMutation({
    mutationFn: (repos, { siblings, id, direction }: MoveVars) =>
      moveItem(repos.storage, repo(repos), siblings, id, direction),
    onSuccess: (moved) => moved && announce(t("common.moved")),
  });
}
