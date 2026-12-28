"use client";

import type { ReactNode } from "react";
import { Controller, useFormContext, useFormState, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { RadioGroup, TagInput } from "@/components/ui";
import type { Account } from "@/features/accounts/schemas";
import { useAllCategories } from "@/features/categories/hooks";
import { categoryOptions } from "@/features/categories/options";
import {
  ComboboxField,
  ControlledField,
  MoneyField,
  SelectField,
  TextareaField,
  TextField,
} from "@/features/shared/form/fields";
import { FormRow } from "@/features/shared/form/FormDialog";
import { useTransactionMeta } from "../hooks";
import {
  PAYMENT_METHODS,
  type PaymentMethod,
  TAX_CATEGORIES,
  type TaxCategory,
  TRANSACTION_TYPES,
  type TransactionType,
} from "../schemas";
import styles from "./TransactionFields.module.css";

/** Fields shared by transactions and recurring rules (both use the same names). */
interface TransactionFieldValues {
  type: TransactionType;
  amount_cents: number;
  account_id: string;
  transfer_account_id: string | null;
  category_id: string | null;
  payee: string | null;
  note: string | null;
  payment_method: PaymentMethod | null;
  tags: string[];
  tax_category: TaxCategory | null;
}

interface TransactionFieldsProps {
  accounts: Account[];
  /** Rendered next to the amount (e.g. the date picker). */
  besideAmount?: ReactNode;
  /** Rendered after the main fields (e.g. schedule settings). */
  children?: ReactNode;
}

/** Type, amount, accounts, category, payee, note and optional details. */
export function TransactionFields({ accounts, besideAmount, children }: TransactionFieldsProps) {
  const { t } = useTranslation();
  const { control, getValues, setValue } = useFormContext<TransactionFieldValues>();
  const categories = useAllCategories();
  const meta = useTransactionMeta();
  const [type, accountId] = useWatch({ control, name: ["type", "account_id"] });
  // Start values, not current ones: the section must not close while its fields are being cleared.
  const { defaultValues: start } = useFormState({ control });
  const hasDetails = Boolean(start?.payment_method || start?.tax_category || start?.tags?.length);
  const accountOptions = accounts.map((a) => ({ value: a.id, label: a.name }));

  const changeType = (next: TransactionType) => {
    setValue("type", next);
    if (next !== "transfer") setValue("transfer_account_id", null);
    // Keep the category only if it fits the new type.
    const current = categories.data?.find((c) => c.id === getValues("category_id"));
    if (next === "transfer" || (current && current.type !== next)) setValue("category_id", null);
  };

  return (
    <>
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <RadioGroup
            label={t("transactions.fields.type")}
            appearance="cards"
            orientation="horizontal"
            value={field.value}
            onValueChange={changeType}
            options={TRANSACTION_TYPES.map((v) => ({
              value: v,
              label: t(`transactions.types.${v}`),
            }))}
          />
        )}
      />
      <FormRow>
        <MoneyField
          control={control}
          name="amount_cents"
          label={t("transactions.fields.amount")}
          required
          autoFocus
        />
        {besideAmount}
      </FormRow>
      <FormRow>
        <SelectField
          control={control}
          name="account_id"
          label={
            type === "transfer"
              ? t("transactions.fields.fromAccount")
              : t("transactions.fields.account")
          }
          required
          options={accountOptions}
        />
        {type === "transfer" ? (
          <SelectField
            control={control}
            name="transfer_account_id"
            label={t("transactions.fields.toAccount")}
            required
            options={accountOptions.filter((a) => a.value !== accountId)}
          />
        ) : (
          <ComboboxField
            control={control}
            name="category_id"
            label={t("transactions.fields.category")}
            placeholder={t("categories.uncategorized")}
            options={categoryOptions(t, categories.data ?? [], type)}
          />
        )}
      </FormRow>
      {children}
      <TextField
        control={control}
        name="payee"
        label={t("transactions.fields.payee")}
        placeholder={t("transactions.fields.payeePlaceholder")}
        list="payee-suggestions"
        autoComplete="off"
      />
      <datalist id="payee-suggestions">
        {meta.data?.payees.map((p) => (
          <option key={p} value={p} />
        ))}
      </datalist>
      <TextareaField control={control} name="note" label={t("transactions.fields.note")} rows={2} />
      <details className={styles.details} open={hasDetails || undefined}>
        <summary className={styles.summary}>{t("transactions.fields.more")}</summary>
        <div className={styles.detailsBody}>
          <FormRow>
            <SelectField
              control={control}
              name="payment_method"
              label={t("transactions.fields.paymentMethod")}
              noneLabel={t("transactions.fields.none")}
              options={PAYMENT_METHODS.map((m) => ({ value: m, label: t(`paymentMethods.${m}`) }))}
            />
            <SelectField
              control={control}
              name="tax_category"
              label={t("transactions.fields.taxCategory")}
              noneLabel={t("transactions.fields.none")}
              options={TAX_CATEGORIES.map((c) => ({ value: c, label: t(`taxCategories.${c}`) }))}
            />
          </FormRow>
          <ControlledField control={control} name="tags" label={t("transactions.fields.tags")}>
            {(field) => (
              <TagInput
                value={field.value ?? []}
                onChange={field.onChange}
                suggestions={meta.data?.tags}
              />
            )}
          </ControlledField>
        </div>
      </details>
    </>
  );
}
