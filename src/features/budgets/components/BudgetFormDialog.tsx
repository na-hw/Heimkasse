"use client";

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useAllCategories } from "@/features/categories/hooks";
import { categoryOptions } from "@/features/categories/options";
import { ComboboxField, MoneyField, NumberField } from "@/features/shared/form/fields";
import { FormDialog, FormRow } from "@/features/shared/form/FormDialog";
import { EMPTY_NUMBER, useDialogForm } from "@/features/shared/form/useDialogForm";
import { useBudgetMutations } from "../hooks";
import { type Budget, type BudgetCreate, budgetCreateSchema } from "../schemas";

interface Props {
  /** null = closed, { budget: null } = create, { budget } = edit. */
  target: { budget: Budget | null } | null;
  onClose: () => void;
  /** Categories that already have a budget (excluded when creating). */
  usedCategoryIds: ReadonlySet<string>;
}

/** Create/edit a monthly budget for an expense category. */
export function BudgetFormDialog({ target, onClose, usedCategoryIds }: Props) {
  const { t } = useTranslation();
  const categories = useAllCategories();
  const { create, update } = useBudgetMutations();
  const budget = target?.budget ?? null;
  const options = useMemo(
    () =>
      categoryOptions(t, categories.data ?? [], "expense").filter(
        (o) => o.value === budget?.category_id || !usedCategoryIds.has(o.value),
      ),
    [t, categories.data, budget, usedCategoryIds],
  );
  const form = useDialogForm<BudgetCreate>(budgetCreateSchema, target, () => ({
    // Empty until chosen; Zod reports "required" for null.
    category_id: budget?.category_id ?? (null as unknown as string),
    amount_cents: budget?.amount_cents ?? EMPTY_NUMBER,
    alert_threshold_percent: budget?.alert_threshold_percent ?? 80,
  }));
  const { control } = form;

  const save = async (values: BudgetCreate) => {
    const { category_id, amount_cents, alert_threshold_percent } = values;
    const patch = { category_id, amount_cents, alert_threshold_percent };
    if (budget) await update.mutateAsync({ id: budget.id, patch });
    else await create.mutateAsync(patch);
    onClose();
  };

  return (
    <FormDialog
      open={target !== null}
      onClose={onClose}
      form={form}
      onSubmit={save}
      title={budget ? t("budgets.edit") : t("budgets.new")}
      submitLabel={budget ? t("common.saveChanges") : t("common.create")}
    >
      <ComboboxField
        control={control}
        name="category_id"
        label={t("budgets.fields.category")}
        hint={options.length === 0 ? t("budgets.noCategories") : t("budgets.fields.categoryHint")}
        required
        options={options}
      />
      <FormRow>
        <MoneyField
          control={control}
          name="amount_cents"
          label={t("budgets.fields.amount")}
          required
        />
        <NumberField
          control={control}
          name="alert_threshold_percent"
          label={t("budgets.fields.threshold")}
          hint={t("budgets.fields.thresholdHint")}
          required
          maxDecimals={0}
          min={1}
          max={100}
          unit="%"
        />
      </FormRow>
    </FormDialog>
  );
}
