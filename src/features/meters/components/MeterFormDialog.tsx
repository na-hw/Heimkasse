"use client";

import { useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { NumberInput } from "@/components/ui";
import { ControlledField, SelectField, TextField } from "@/features/shared/form/fields";
import { FormDialog, FormRow } from "@/features/shared/form/FormDialog";
import { useDialogForm } from "@/features/shared/form/useDialogForm";
import { DEFAULT_UNITS, centsToMillicents, millicentsToCents } from "../consumption";
import { useMeterMutations } from "../hooks";
import { METER_TYPES, type Meter, type MeterCreate, meterCreateSchema } from "../schemas";

interface Props {
  /** null = closed, { meter: null } = create, { meter } = edit. */
  target: { meter: Meter | null } | null;
  onClose: () => void;
  onCreated?: (meter: Meter) => void;
}

/** Create/edit a meter (type, unit, number, unit price in cent). */
export function MeterFormDialog({ target, onClose, onCreated }: Props) {
  const { t } = useTranslation();
  const { create, update } = useMeterMutations();
  const meter = target?.meter ?? null;
  const form = useDialogForm<MeterCreate>(meterCreateSchema, target, () => ({
    name: meter?.name ?? "",
    type: meter?.type ?? "electricity",
    unit: meter?.unit ?? DEFAULT_UNITS.electricity,
    meter_number: meter?.meter_number ?? "",
    price_per_unit_millicents: meter?.price_per_unit_millicents ?? 0,
  }));
  const { control } = form;
  const unit = useWatch({ control, name: "unit" });

  const save = async (values: MeterCreate) => {
    const { name, type, unit, meter_number, price_per_unit_millicents } = values;
    const patch = { name, type, unit, meter_number, price_per_unit_millicents };
    if (meter) await update.mutateAsync({ id: meter.id, patch });
    else onCreated?.(await create.mutateAsync(patch));
    onClose();
  };

  return (
    <FormDialog
      open={target !== null}
      onClose={onClose}
      form={form}
      onSubmit={save}
      title={meter ? t("meters.edit") : t("meters.new")}
      submitLabel={meter ? t("common.saveChanges") : t("common.create")}
    >
      <TextField
        control={control}
        name="name"
        label={t("meters.fields.name")}
        placeholder={t("meters.fields.namePlaceholder")}
        required
        autoFocus
      />
      <FormRow>
        <SelectField
          control={control}
          name="type"
          label={t("meters.fields.type")}
          required
          options={METER_TYPES.map((type) => ({ value: type, label: t(`meters.types.${type}`) }))}
          onSelected={(type) => {
            if (!meter) form.setValue("unit", DEFAULT_UNITS[type]);
          }}
        />
        <TextField control={control} name="unit" label={t("meters.fields.unit")} required />
      </FormRow>
      <FormRow>
        <TextField control={control} name="meter_number" label={t("meters.fields.meterNumber")} />
        <ControlledField
          control={control}
          name="price_per_unit_millicents"
          label={t("meters.fields.price")}
          hint={t("meters.fields.priceHint")}
        >
          {(field) => (
            <NumberInput
              {...field}
              value={field.value == null ? null : millicentsToCents(field.value)}
              onChange={(v) => field.onChange(v === null ? 0 : centsToMillicents(v))}
              maxDecimals={3}
              min={0}
              unit={t("meters.priceUnit", { unit: unit || "" })}
            />
          )}
        </ControlledField>
      </FormRow>
    </FormDialog>
  );
}
