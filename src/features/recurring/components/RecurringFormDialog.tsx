"use client";

import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { z } from "zod";
import { Switch } from "@/components/ui";
import { useAccounts, useDefaultAccountId } from "@/features/accounts/hooks";
import { DateField, NumberField, SelectField } from "@/features/shared/form/fields";
import { FormDialog, FormRow } from "@/features/shared/form/FormDialog";
import { EMPTY_NUMBER, useDialogForm } from "@/features/shared/form/useDialogForm";
import { TransactionFields } from "@/features/transactions/components/TransactionFields";
import { todayIso } from "@/lib/utils/dates";
import { validationMessage } from "@/lib/validation/messages";
import { useRecurringMutations } from "../hooks";
import { FREQUENCIES, type RecurringRule, recurringRuleCreateSchema } from "../schemas";

const ruleFormSchema = recurringRuleCreateSchema
  .omit({ next_run_date: true })
  .refine(
    (r) =>
      r.type !== "transfer" ||
      (r.transfer_account_id !== null && r.transfer_account_id !== r.account_id),
    {
      path: ["transfer_account_id"],
      message: validationMessage("validation.required"),
    },
  )
  .refine((r) => !r.end_date || r.end_date >= r.start_date, {
    path: ["end_date"],
    message: validationMessage("validation.invalidDate"),
  });

type RuleForm = z.input<typeof ruleFormSchema>;

interface Props {
  /** null = closed, { rule: null } = create, { rule } = edit. */
  target: { rule: RecurringRule | null } | null;
  onClose: () => void;
}

/** Create/edit a recurring payment. Edits apply to future occurrences only. */
export function RecurringFormDialog({ target, onClose }: Props) {
  const { t } = useTranslation();
  const accounts = useAccounts();
  const defaultAccountId = useDefaultAccountId();
  const { create, update } = useRecurringMutations();
  const rule = target?.rule ?? null;
  const form = useDialogForm<RuleForm>(
    ruleFormSchema,
    target,
    () => ({
      type: rule?.type ?? "expense",
      amount_cents: rule?.amount_cents ?? EMPTY_NUMBER,
      account_id: rule?.account_id ?? defaultAccountId ?? "",
      transfer_account_id: rule?.transfer_account_id ?? null,
      category_id: rule?.category_id ?? null,
      payee: rule?.payee ?? "",
      note: rule?.note ?? "",
      payment_method: rule?.payment_method ?? null,
      tags: rule?.tags ?? [],
      tax_category: rule?.tax_category ?? null,
      frequency: rule?.frequency ?? "monthly",
      interval: rule?.interval ?? 1,
      start_date: rule?.start_date ?? todayIso(),
      end_date: rule?.end_date ?? null,
      auto_create: rule?.auto_create ?? true,
    }),
    // The dialog can open before the accounts are loaded.
    defaultAccountId === null,
  );
  const { control } = form;

  const save = async (values: RuleForm) => {
    const { paused: _p, ...data } = values;
    if (rule) await update.mutateAsync({ rule, patch: data });
    else await create.mutateAsync(values);
    onClose();
  };

  return (
    <FormDialog
      open={target !== null}
      onClose={onClose}
      form={form}
      onSubmit={save}
      size="lg"
      title={rule ? t("recurring.edit") : t("recurring.new")}
      submitLabel={rule ? t("common.saveChanges") : t("common.create")}
    >
      <TransactionFields
        accounts={(accounts.data?.all ?? []).filter(
          (a) => !a.archived || a.id === rule?.account_id || a.id === rule?.transfer_account_id,
        )}
      >
        <FormRow>
          <SelectField
            control={control}
            name="frequency"
            label={t("recurring.fields.frequency")}
            required
            options={FREQUENCIES.map((f) => ({ value: f, label: t(`recurring.frequencies.${f}`) }))}
          />
          <NumberField
            control={control}
            name="interval"
            label={t("recurring.fields.interval")}
            hint={t("recurring.fields.intervalHint")}
            required
            maxDecimals={0}
            min={1}
            max={36}
          />
        </FormRow>
        <FormRow>
          <DateField
            control={control}
            name="start_date"
            label={t("recurring.fields.startDate")}
            hint={rule ? undefined : t("recurring.fields.startDateHint")}
            required
          />
          <DateField
            control={control}
            name="end_date"
            label={t("recurring.fields.endDate")}
            showOptional
            clearable
          />
        </FormRow>
        <Controller
          control={control}
          name="auto_create"
          render={({ field }) => (
            <Switch
              label={t("recurring.fields.autoCreate")}
              description={t("recurring.fields.autoCreateHint")}
              checked={field.value ?? true}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </TransactionFields>
    </FormDialog>
  );
}
