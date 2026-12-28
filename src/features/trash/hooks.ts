"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/components/providers/RepositoriesContext";
import { toast } from "@/components/ui";
import { queryKeys } from "@/features/queryKeys";
import { useDataMutation } from "@/features/shared/useDataMutation";
import { todayIso } from "@/lib/utils/dates";
import {
  purgeFromTrash,
  restoreFromTrash,
  TRASH_KINDS,
  TRASH_SOURCES,
  type TrashKind,
} from "./service";

export type TrashData = {
  [K in TrashKind]: Awaited<ReturnType<ReturnType<(typeof TRASH_SOURCES)[K]>["list"]>>;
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
          await TRASH_SOURCES[kind](repos).list({
            deleted: "only",
            orderBy: [{ field: "deleted_at", direction: "desc" }],
          }),
        ]),
      );
      return Object.fromEntries(lists) as TrashData;
    },
  });
}

export function useTrashMutations() {
  const { t } = useTranslation();
  const restore = useDataMutation({
    mutationFn: (repos, { kind, ids }: { kind: TrashKind; ids: string[] }) =>
      restoreFromTrash(repos, kind, ids, todayIso()),
    onSuccess: () => toast.success(t("trash.restored")),
  });
  const remove = useDataMutation({
    mutationFn: (repos, { kind, ids }: { kind: TrashKind; ids: string[] }) =>
      purgeFromTrash(repos, kind, ids),
    onSuccess: () => toast.success(t("trash.purged")),
  });
  return { restore, remove };
}
