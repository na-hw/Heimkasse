"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/components/providers/RepositoriesContext";
import { toast } from "@/components/ui";
import { queryKeys } from "@/features/queryKeys";
import { useDataMutation } from "@/features/shared/useDataMutation";
import { useRemoveById } from "@/features/shared/useEntityMutations";
import { todayIso } from "@/lib/utils/dates";
import type { RecurringRule, RecurringRuleCreate, RecurringRuleUpdate } from "./schemas";
import {
  bookNext,
  createRule,
  generateDueTransactions,
  resumeRule,
  skipNext,
  updateRule,
} from "./service";

export function useRecurringRules() {
  const repos = useRepositories();
  return useQuery({
    queryKey: queryKeys.recurring,
    queryFn: () => repos.recurringRules.list({ orderBy: [{ field: "next_run_date" }] }),
  });
}

export function useRecurringMutations() {
  const { t } = useTranslation();

  const create = useDataMutation({
    mutationFn: async (repos, input: Omit<RecurringRuleCreate, "next_run_date">) => {
      await createRule(repos, input);
      // Book past occurrences right away (start date in the past).
      return generateDueTransactions(repos, todayIso());
    },
    onSuccess: (generated) =>
      toast.success(
        t("recurring.created"),
        generated > 0 ? { description: t("recurring.generated", { count: generated }) } : undefined,
      ),
  });

  const update = useDataMutation({
    mutationFn: (repos, { rule, patch }: { rule: RecurringRule; patch: RecurringRuleUpdate }) =>
      updateRule(repos, rule, patch, todayIso()),
    onSuccess: () => toast.success(t("recurring.saved")),
  });

  const setPaused = useDataMutation({
    mutationFn: (repos, { rule, paused }: { rule: RecurringRule; paused: boolean }) =>
      paused
        ? repos.recurringRules.update(rule.id, { paused: true })
        : resumeRule(repos, rule, todayIso()),
    onSuccess: (_r, { paused }) =>
      toast.success(t(paused ? "recurring.paused" : "recurring.resumed")),
  });

  const skip = useDataMutation({
    mutationFn: (repos, rule: RecurringRule) => skipNext(repos, rule),
    onSuccess: () => toast.success(t("recurring.skipped")),
  });

  const book = useDataMutation({
    mutationFn: (repos, rule: RecurringRule) => bookNext(repos, rule),
    onSuccess: () => toast.success(t("recurring.upcoming.booked")),
  });

  const remove = useRemoveById((r) => r.recurringRules, t("recurring.deleted"));

  return { create, update, setPaused, skip, book, remove };
}

/** Books due recurring transactions; used once on app start. */
export function useGenerateDue() {
  const { t } = useTranslation();
  return useDataMutation({
    mutationFn: (repos, today: string) => generateDueTransactions(repos, today),
    onSuccess: (count) => {
      if (count > 0) toast.success(t("recurring.generated", { count }));
    },
  });
}
