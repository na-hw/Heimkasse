"use client";

import { useTranslation } from "react-i18next";
import { DateField, NumberField, TextField } from "@/features/shared/form/fields";
import { FormDialog, FormRow } from "@/features/shared/form/FormDialog";
import { EMPTY_NUMBER, useDialogForm } from "@/features/shared/form/useDialogForm";
import { useFormat } from "@/lib/i18n/useFormat";
import { todayIso } from "@/lib/utils/dates";
import { neighbours } from "../consumption";
import { useMeterMutations } from "../hooks";
import {
  type Meter,
  type MeterReading,
  type MeterReadingCreate,
  meterReadingCreateSchema,
} from "../schemas";

interface Props {
  /** null = closed; reading null = create. */
  target: { meter: Meter; readings: MeterReading[]; reading: MeterReading | null } | null;
  onClose: () => void;
}

/** Records or edits a meter reading; a meter can only count up. */
export function ReadingFormDialog({ target, onClose }: Props) {
  const { t } = useTranslation();
  const format = useFormat();
  const { createReading, updateReading } = useMeterMutations();
  const reading = target?.reading ?? null;
  const unit = target?.meter.unit ?? "";
  const form = useDialogForm<MeterReadingCreate>(meterReadingCreateSchema, target, () => ({
    meter_id: target?.meter.id ?? "",
    date: reading?.date ?? todayIso(),
    value: reading?.value ?? EMPTY_NUMBER,
    note: reading?.note ?? "",
  }));
  const { control } = form;

  const save = async (values: MeterReadingCreate) => {
    if (!target) return;
    const { date, value, note } = values;
    const { previous, next } = neighbours(target.readings, date, reading?.id);
    const reject = (key: "tooLow" | "tooHigh", limit: number) => {
      const shown = `${format.number(limit, { maximumFractionDigits: 3 })} ${unit}`;
      const message = t(`meters.readings.${key}`, { value: shown });
      form.setError("value", { message }, { shouldFocus: true });
    };
    if (previous && value < previous.value) return reject("tooLow", previous.value);
    if (next && value > next.value) return reject("tooHigh", next.value);
    if (reading) await updateReading.mutateAsync({ id: reading.id, patch: { date, value, note } });
    else await createReading.mutateAsync(values);
    onClose();
  };

  return (
    <FormDialog
      open={target !== null}
      onClose={onClose}
      form={form}
      onSubmit={save}
      title={reading ? t("meters.readings.edit") : t("meters.readings.new")}
      description={target?.meter.name}
      submitLabel={reading ? t("common.saveChanges") : t("common.save")}
    >
      <FormRow>
        <NumberField
          control={control}
          name="value"
          label={t("meters.fields.value")}
          required
          autoFocus
          maxDecimals={3}
          min={0}
          unit={unit}
        />
        <DateField
          control={control}
          name="date"
          label={t("meters.fields.date")}
          required
          max={todayIso()}
        />
      </FormRow>
      <TextField control={control} name="note" label={t("meters.fields.note")} />
    </FormDialog>
  );
}
