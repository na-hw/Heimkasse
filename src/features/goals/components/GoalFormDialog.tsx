"use client";

import { useTranslation } from "react-i18next";
import { AppearanceFields, DateField, MoneyField, TextField } from "@/features/shared/form/fields";
import { FormDialog, FormRow } from "@/features/shared/form/FormDialog";
import { EMPTY_NUMBER, useDialogForm } from "@/features/shared/form/useDialogForm";
import { useGoalMutations } from "../hooks";
import { type SavingsGoal, type SavingsGoalCreate, savingsGoalCreateSchema } from "../schemas";

interface Props {
  /** null = closed, { goal: null } = create, { goal } = edit. */
  target: { goal: SavingsGoal | null } | null;
  onClose: () => void;
}

/** Create/edit a savings goal. */
export function GoalFormDialog({ target, onClose }: Props) {
  const { t } = useTranslation();
  const { create, update } = useGoalMutations();
  const goal = target?.goal ?? null;
  const form = useDialogForm<SavingsGoalCreate>(savingsGoalCreateSchema, target, () => ({
    name: goal?.name ?? "",
    target_cents: goal?.target_cents ?? EMPTY_NUMBER,
    target_date: goal?.target_date ?? null,
    color: goal?.color ?? "green",
    icon: goal?.icon ?? "piggy-bank",
  }));
  const { control } = form;

  const save = async (values: SavingsGoalCreate) => {
    const { name, target_cents, target_date, color, icon } = values;
    const patch = { name, target_cents, target_date, color, icon };
    if (goal) await update.mutateAsync({ id: goal.id, patch });
    else await create.mutateAsync(patch);
    onClose();
  };

  return (
    <FormDialog
      open={target !== null}
      onClose={onClose}
      form={form}
      onSubmit={save}
      title={goal ? t("goals.edit") : t("goals.new")}
      submitLabel={goal ? t("common.saveChanges") : t("common.create")}
    >
      <TextField
        control={control}
        name="name"
        label={t("goals.fields.name")}
        placeholder={t("goals.fields.namePlaceholder")}
        required
        autoFocus
      />
      <FormRow>
        <MoneyField
          control={control}
          name="target_cents"
          label={t("goals.fields.target")}
          required
        />
        <DateField
          control={control}
          name="target_date"
          label={t("goals.fields.targetDate")}
          clearable
        />
      </FormRow>
      <AppearanceFields control={control} />
    </FormDialog>
  );
}
