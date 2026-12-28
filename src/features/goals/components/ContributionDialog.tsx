"use client";

import { useTranslation } from "react-i18next";
import { z } from "zod";
import { DateField, MoneyField, TextField } from "@/features/shared/form/fields";
import { FormDialog, FormRow } from "@/features/shared/form/FormDialog";
import { EMPTY_NUMBER, useDialogForm } from "@/features/shared/form/useDialogForm";
import { todayIso } from "@/lib/utils/dates";
import { isoDateSchema, optionalText, positiveCentsSchema } from "@/lib/validation/common";
import { useGoalMutations } from "../hooks";
import type { SavingsGoal } from "../schemas";

const formSchema = z.object({
  amount_cents: positiveCentsSchema,
  date: isoDateSchema,
  note: optionalText(300),
});
type ContributionForm = z.input<typeof formSchema>;

interface Props {
  target: { goal: SavingsGoal; kind: "deposit" | "withdrawal" } | null;
  onClose: () => void;
}

/** Records a deposit or a withdrawal (stored as negative amount). */
export function ContributionDialog({ target, onClose }: Props) {
  const { t } = useTranslation();
  const { addContribution } = useGoalMutations();
  const isWithdrawal = target?.kind === "withdrawal";
  const form = useDialogForm<ContributionForm>(formSchema, target, () => ({
    amount_cents: EMPTY_NUMBER,
    date: todayIso(),
    note: "",
  }));
  const { control } = form;

  const save = async ({ amount_cents, date, note }: ContributionForm) => {
    if (!target) return;
    await addContribution.mutateAsync({
      goal_id: target.goal.id,
      amount_cents: isWithdrawal ? -amount_cents : amount_cents,
      date,
      note,
    });
    onClose();
  };

  return (
    <FormDialog
      open={target !== null}
      onClose={onClose}
      form={form}
      onSubmit={save}
      title={t(isWithdrawal ? "goals.contribution.newWithdrawal" : "goals.contribution.newDeposit")}
      description={target?.goal.name}
      submitLabel={t("common.save")}
    >
      <FormRow>
        <MoneyField
          control={control}
          name="amount_cents"
          label={t("goals.contribution.amount")}
          required
          autoFocus
        />
        <DateField control={control} name="date" label={t("goals.contribution.date")} required />
      </FormRow>
      <TextField control={control} name="note" label={t("goals.contribution.note")} />
    </FormDialog>
  );
}
