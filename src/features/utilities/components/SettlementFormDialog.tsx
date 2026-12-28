"use client";

import { useMemo } from "react";
import { useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { type z } from "zod";
import { Select } from "@/components/ui";
import styles from "@/features/shared/components/EntityList.module.css";
import { ControlledField, MoneyField, TextareaField } from "@/features/shared/form/fields";
import { FormDialog, FormRow } from "@/features/shared/form/FormDialog";
import { EMPTY_NUMBER, useDialogForm } from "@/features/shared/form/useDialogForm";
import { useFormat } from "@/lib/i18n/useFormat";
import { useSettlementMutations } from "../hooks";
import { type UtilitySettlement, utilitySettlementCreateSchema } from "../schemas";
import { prepaidTotal, settlementResult } from "../settlement";

const formSchema = utilitySettlementCreateSchema.omit({ result_cents: true });
type SettlementForm = z.input<typeof formSchema>;

interface Props {
  target: { settlement: UtilitySettlement | null } | null;
  onClose: () => void;
  /** Years that already have a settlement (one per year). */
  usedYears: ReadonlySet<number>;
}

/** Records a yearly Nebenkosten settlement; the result is calculated. */
export function SettlementFormDialog({ target, onClose, usedYears }: Props) {
  const { t } = useTranslation();
  const format = useFormat();
  const { create, update } = useSettlementMutations();
  const settlement = target?.settlement ?? null;
  const form = useDialogForm<SettlementForm>(formSchema, target, () => ({
    year: settlement?.year ?? new Date().getFullYear() - 1,
    monthly_prepayment_cents: settlement?.monthly_prepayment_cents ?? EMPTY_NUMBER,
    actual_cost_cents: settlement?.actual_cost_cents ?? EMPTY_NUMBER,
    notes: settlement?.notes ?? "",
  }));
  const { control } = form;
  const yearOptions = useMemo(() => {
    const current = new Date().getFullYear();
    const years = Array.from({ length: 16 }, (_, i) => current + 1 - i);
    return settlement && !years.includes(settlement.year) ? [...years, settlement.year] : years;
  }, [settlement]);
  const [monthly, actual] = useWatch({
    control,
    name: ["monthly_prepayment_cents", "actual_cost_cents"],
  });
  const canPreview = Number.isInteger(monthly) && Number.isInteger(actual);
  const result = canPreview ? settlementResult(monthly, actual) : null;

  const save = async (values: SettlementForm) => {
    const { year, monthly_prepayment_cents, actual_cost_cents, notes } = values;
    if (year !== settlement?.year && usedYears.has(year)) {
      const message = t("settlements.duplicateYear");
      form.setError("year", { message }, { shouldFocus: true });
      return;
    }
    const input = {
      year,
      monthly_prepayment_cents,
      actual_cost_cents,
      notes,
      result_cents: settlementResult(monthly_prepayment_cents, actual_cost_cents),
    };
    if (settlement) await update.mutateAsync({ id: settlement.id, patch: input });
    else await create.mutateAsync(input);
    onClose();
  };

  return (
    <FormDialog
      open={target !== null}
      onClose={onClose}
      form={form}
      onSubmit={save}
      title={settlement ? t("settlements.edit") : t("settlements.new")}
      submitLabel={settlement ? t("common.saveChanges") : t("common.save")}
    >
      <ControlledField control={control} name="year" label={t("settlements.fields.year")} required>
        {(field) => (
          <Select
            ref={field.ref}
            value={String(field.value)}
            onValueChange={(v) => field.onChange(Number(v))}
            options={yearOptions.map((y) => ({
              value: String(y),
              label: format.date(`${y}-01-01`, "year"),
            }))}
          />
        )}
      </ControlledField>
      <FormRow>
        <MoneyField
          control={control}
          name="monthly_prepayment_cents"
          label={t("settlements.fields.prepayment")}
          required
        />
        <MoneyField
          control={control}
          name="actual_cost_cents"
          label={t("settlements.fields.actual")}
          required
        />
      </FormRow>
      {result !== null && (
        <p className={styles.meta} aria-live="polite">
          {t("settlements.prepaidTotal")}: {format.money(prepaidTotal(monthly))} ·{" "}
          <strong>
            {result > 0
              ? t("settlements.refund")
              : result < 0
                ? t("settlements.backPayment")
                : t("settlements.balanced")}
            : {format.money(Math.abs(result))}
          </strong>
        </p>
      )}
      <TextareaField control={control} name="notes" label={t("settlements.fields.notes")} />
    </FormDialog>
  );
}
