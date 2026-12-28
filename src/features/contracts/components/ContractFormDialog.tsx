"use client";

import { useMemo } from "react";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { Switch } from "@/components/ui";
import { useAccounts, useDefaultAccountId } from "@/features/accounts/hooks";
import { useAllCategories } from "@/features/categories/hooks";
import { categoryOptions } from "@/features/categories/options";
import styles from "@/features/shared/components/EntityList.module.css";
import {
  ComboboxField,
  DateField,
  MoneyField,
  NumberField,
  SelectField,
  TextareaField,
  TextField,
} from "@/features/shared/form/fields";
import { FormDialog, FormRow } from "@/features/shared/form/FormDialog";
import { EMPTY_NUMBER, useDialogForm } from "@/features/shared/form/useDialogForm";
import { useFormat } from "@/lib/i18n/useFormat";
import { todayIso } from "@/lib/utils/dates";
import { idSchema, isoDateSchema } from "@/lib/validation/common";
import { validationMessage } from "@/lib/validation/messages";
import { nextDeadline } from "../deadlines";
import { useContractMutations } from "../hooks";
import { BILLING_FREQUENCIES, type Contract, NOTICE_UNITS, contractCreateSchema } from "../schemas";

const formSchema = contractCreateSchema
  .extend({
    create_payment: z.boolean(),
    payment_account_id: idSchema.nullable(),
    first_payment_date: isoDateSchema.nullable(),
  })
  .refine((v) => !v.create_payment || v.payment_account_id !== null, {
    path: ["payment_account_id"],
    message: validationMessage("validation.required"),
  })
  .refine((v) => !v.create_payment || v.first_payment_date !== null, {
    path: ["first_payment_date"],
    message: validationMessage("validation.required"),
  });
type ContractForm = z.input<typeof formSchema>;

interface Props {
  /** null = closed, { contract: null } = create, { contract } = edit. */
  target: { contract: Contract | null } | null;
  onClose: () => void;
}

/** Create/edit a contract, optionally with a linked recurring payment. */
export function ContractFormDialog({ target, onClose }: Props) {
  const { t } = useTranslation();
  const format = useFormat();
  const categories = useAllCategories();
  const accounts = useAccounts();
  const defaultAccountId = useDefaultAccountId();
  const { create, update } = useContractMutations();
  const contract = target?.contract ?? null;
  const form = useDialogForm<ContractForm>(formSchema, target, () => ({
    name: contract?.name ?? "",
    provider: contract?.provider ?? "",
    category_id: contract?.category_id ?? null,
    amount_cents: contract?.amount_cents ?? EMPTY_NUMBER,
    billing_frequency: contract?.billing_frequency ?? "monthly",
    start_date: contract?.start_date ?? todayIso(),
    minimum_term_months: contract?.minimum_term_months ?? 24,
    notice_period_value: contract?.notice_period_value ?? 1,
    notice_period_unit: contract?.notice_period_unit ?? "months",
    auto_renew_months: contract?.auto_renew_months ?? 0,
    notes: contract?.notes ?? "",
    create_payment: false,
    payment_account_id: defaultAccountId,
    first_payment_date: todayIso(),
  }));
  const { control } = form;
  const [createPayment, startDate, minTerm, noticeValue, noticeUnit, renew] = useWatch({
    control,
    name: [
      "create_payment",
      "start_date",
      "minimum_term_months",
      "notice_period_value",
      "notice_period_unit",
      "auto_renew_months",
    ],
  });

  const preview = useMemo(() => {
    const parsed = contractCreateSchema
      .pick({
        start_date: true,
        minimum_term_months: true,
        notice_period_value: true,
        notice_period_unit: true,
        auto_renew_months: true,
      })
      .safeParse({
        start_date: startDate,
        minimum_term_months: minTerm,
        notice_period_value: noticeValue,
        notice_period_unit: noticeUnit,
        auto_renew_months: renew,
      });
    if (!parsed.success) return null;
    const info = nextDeadline(parsed.data, todayIso());
    return info.kind === "open"
      ? t("contracts.deadline.previewOpen", { date: format.date(info.earliestEnd, "medium") })
      : t("contracts.deadline.previewFixed", {
          deadline: format.date(info.deadline, "medium"),
          termEnd: format.date(info.termEnd, "medium"),
        });
  }, [startDate, minTerm, noticeValue, noticeUnit, renew, t, format]);

  const save = async (values: ContractForm) => {
    // Only the edited fields – never reset status, cancellation date or the linked rule.
    const {
      create_payment,
      payment_account_id,
      first_payment_date,
      status: _s,
      cancellation_date: _c,
      recurring_rule_id: _r,
      ...input
    } = values;
    if (contract) await update.mutateAsync({ contract, patch: input });
    else
      await create.mutateAsync({
        input,
        payment:
          create_payment && payment_account_id && first_payment_date
            ? { account_id: payment_account_id, first_payment_date }
            : null,
      });
    onClose();
  };

  const months = { emptyValue: 0, maxDecimals: 0, min: 0, unit: t("contracts.units.months") };

  return (
    <FormDialog
      open={target !== null}
      onClose={onClose}
      form={form}
      onSubmit={save}
      title={contract ? t("contracts.edit") : t("contracts.new")}
      submitLabel={contract ? t("common.saveChanges") : t("common.create")}
    >
      <FormRow>
        <TextField
          control={control}
          name="name"
          label={t("contracts.fields.name")}
          placeholder={t("contracts.fields.namePlaceholder")}
          required
          autoFocus
        />
        <TextField
          control={control}
          name="provider"
          label={t("contracts.fields.provider")}
          placeholder={t("contracts.fields.providerPlaceholder")}
        />
      </FormRow>
      <FormRow>
        <MoneyField
          control={control}
          name="amount_cents"
          label={t("contracts.fields.amount")}
          required
        />
        <SelectField
          control={control}
          name="billing_frequency"
          label={t("contracts.fields.frequency")}
          required
          options={BILLING_FREQUENCIES.map((f) => ({
            value: f,
            label: t(`contracts.frequencies.${f}`),
          }))}
        />
      </FormRow>
      <ComboboxField
        control={control}
        name="category_id"
        label={t("contracts.fields.category")}
        placeholder={t("categories.uncategorized")}
        options={categoryOptions(t, categories.data ?? [], "expense")}
      />
      <FormRow>
        <DateField
          control={control}
          name="start_date"
          label={t("contracts.fields.startDate")}
          required
        />
        <NumberField
          control={control}
          name="minimum_term_months"
          label={t("contracts.fields.minimumTerm")}
          hint={t("contracts.fields.minimumTermHint")}
          {...months}
        />
      </FormRow>
      <FormRow>
        <NumberField
          control={control}
          name="notice_period_value"
          label={t("contracts.fields.noticeValue")}
          {...months}
          unit={undefined}
        />
        <SelectField
          control={control}
          name="notice_period_unit"
          label={t("contracts.fields.noticeUnit")}
          options={NOTICE_UNITS.map((u) => ({ value: u, label: t(`contracts.units.${u}`) }))}
        />
        <NumberField
          control={control}
          name="auto_renew_months"
          label={t("contracts.fields.autoRenew")}
          hint={t("contracts.fields.autoRenewHint")}
          {...months}
        />
      </FormRow>
      {preview && (
        <p className={styles.meta} aria-live="polite">
          <strong>{t("contracts.deadline.preview")}:</strong> {preview}
        </p>
      )}
      {!contract && (
        <Controller
          control={control}
          name="create_payment"
          render={({ field }) => (
            <Switch
              label={t("contracts.fields.createPayment")}
              description={t("contracts.fields.createPaymentHint")}
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
      )}
      {!contract && createPayment && (
        <FormRow>
          <SelectField
            control={control}
            name="payment_account_id"
            label={t("contracts.fields.account")}
            required
            options={(accounts.data?.active ?? []).map((a) => ({ value: a.id, label: a.name }))}
          />
          <DateField
            control={control}
            name="first_payment_date"
            label={t("contracts.fields.firstPayment")}
            required
          />
        </FormRow>
      )}
      <TextareaField control={control} name="notes" label={t("contracts.fields.notes")} />
    </FormDialog>
  );
}
