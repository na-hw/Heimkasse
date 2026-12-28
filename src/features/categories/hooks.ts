"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/components/providers/RepositoriesContext";
import { toast } from "@/components/ui";
import { categoryDisplayName } from "./displayName";
import { queryKeys } from "@/features/queryKeys";
import { useDataMutation } from "@/features/shared/useDataMutation";
import { useMoveItem, useRemoveWithUndo } from "@/features/shared/useEntityMutations";
import type { Category, CategoryCreate, CategoryType, CategoryUpdate } from "./schemas";
import { categoryUsage, setCategoryArchived } from "./service";
import { withDescendants } from "./tree";

/** All non-deleted categories (active and archived) in display order. */
export function useAllCategories() {
  const repos = useRepositories();
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => repos.categories.list({ orderBy: [{ field: "sort_order" }] }),
  });
}

/** Active categories (optionally of one type) in display order. */
export function useCategories(type?: CategoryType) {
  const query = useAllCategories();
  const data = query.data?.filter((c) => !c.archived && (!type || c.type === type));
  return { ...query, data } as typeof query;
}

/** Returns how many transactions/rules/budgets use a category incl. subcategories. */
export function useCategoryUsageCheck() {
  const repos = useRepositories();
  return (all: Category[], id: string) => categoryUsage(repos, all, id);
}

export function useCategoryMutations() {
  const { t } = useTranslation();

  const create = useDataMutation({
    mutationFn: (repos, input: CategoryCreate) => repos.categories.create(input),
    onSuccess: () => toast.success(t("categories.created")),
  });

  const update = useDataMutation({
    mutationFn: async (
      repos,
      { id, patch, all }: { id: string; patch: CategoryUpdate; all: Category[] },
    ) => {
      // Subcategories always share the type of their parent.
      const childOps = patch.type
        ? all
            .filter((c) => c.parent_id === id)
            .map((c) => repos.categories.prepareUpdate(c.id, { type: patch.type }))
        : [];
      await repos.storage.write([repos.categories.prepareUpdate(id, patch), ...childOps]);
    },
    optimistic: ({ id, patch }, cache) =>
      cache.updateLists<Category>(queryKeys.categories, (list) =>
        list.map((c) => (c.id === id ? ({ ...c, ...patch } as Category) : c)),
      ),
    onSuccess: () => toast.success(t("categories.saved")),
  });

  const setArchived = useDataMutation({
    mutationFn: (
      repos,
      { id, archived, all }: { id: string; archived: boolean; all: Category[] },
    ) => setCategoryArchived(repos, all, id, archived),
    onSuccess: (_r, { archived }) =>
      toast.success(t(archived ? "categories.archived" : "categories.unarchived")),
  });

  const remove = useRemoveWithUndo<{ id: string; all: Category[] }>({
    repo: (r) => r.categories,
    title: () => t("categories.deleted"),
    idsOf: ({ id, all }) => withDescendants(all, id),
    optimistic: ({ id, all }, cache) => {
      const ids = new Set(withDescendants(all, id));
      return cache.updateLists<Category>(queryKeys.categories, (list) =>
        list.filter((c) => !ids.has(c.id)),
      );
    },
  });

  const move = useMoveItem((r) => r.categories);

  return { create, update, setArchived, remove, move };
}

/** Lookup for display name and appearance by category id (null/unknown = "uncategorized"). */
export function useCategoryLookup() {
  const { t } = useTranslation();
  const categories = useAllCategories();
  return useMemo(() => {
    const byId = new Map((categories.data ?? []).map((c) => [c.id, c]));
    return {
      get: (id: string | null) => (id ? byId.get(id) : undefined),
      name: (id: string | null) => {
        const category = id ? byId.get(id) : undefined;
        return category ? categoryDisplayName(t, category) : t("categories.uncategorized");
      },
    };
  }, [categories.data, t]);
}
