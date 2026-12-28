"use client";

import type { ReactElement } from "react";
import {
  type Control,
  Controller,
  type ControllerRenderProps,
  type FieldPath,
  type FieldPathByValue,
  type FieldValues,
  useWatch,
} from "react-hook-form";
import {
  ColorPicker,
  Combobox,
  type ComboboxProps,
  DatePicker,
  type DatePickerProps,
  FormField,
  type FormFieldProps,
  IconPicker,
  Input,
  type InputProps,
  MoneyInput,
  type MoneyInputProps,
  NumberInput,
  type NumberInputProps,
  Select,
  type SelectOption,
  Textarea,
} from "@/components/ui";
import type { IconKey } from "@/lib/appearance/icons";
import type { ColorKey } from "@/lib/appearance/palette";

/*
 * Labelled form fields bound to React Hook Form. Each one shows its own validation error and
 * hands the control's ref to the form, so a failed submit moves the focus to the first error.
 */

type LabelProps = Pick<FormFieldProps, "label" | "hint" | "required" | "showOptional">;

interface BoundProps<T extends FieldValues, V> extends LabelProps {
  control: Control<T>;
  /** Only fields whose value has the right type are accepted. */
  name: FieldPathByValue<T, V>;
}

type Text = string | null | undefined;
type Numeric = number | null | undefined;

interface ControlledFieldProps<T extends FieldValues, N extends FieldPath<T>> extends LabelProps {
  control: Control<T>;
  name: N;
  children: (field: ControllerRenderProps<T, N>) => ReactElement;
}

/** Label, error and binding for any control; the fields below cover the common ones. */
export function ControlledField<T extends FieldValues, N extends FieldPath<T>>({
  control,
  name,
  children,
  ...label
}: ControlledFieldProps<T, N>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField {...label} error={fieldState.error?.message}>
          {children(field)}
        </FormField>
      )}
    />
  );
}

/** Splits the label props from the props of the control. */
function splitProps<P extends LabelProps>({ label, hint, required, showOptional, ...rest }: P) {
  return { label: { label, hint, required, showOptional }, rest };
}

export function TextField<T extends FieldValues>({
  control,
  name,
  ...props
}: BoundProps<T, Text> & Omit<InputProps, "name" | "value" | "onChange" | "required">) {
  const { label, rest } = splitProps(props);
  return (
    <ControlledField control={control} name={name} {...label}>
      {(field) => <Input {...rest} {...field} value={field.value ?? ""} />}
    </ControlledField>
  );
}

export function TextareaField<T extends FieldValues>({
  control,
  name,
  rows = 3,
  ...label
}: BoundProps<T, Text> & { rows?: number }) {
  return (
    <ControlledField control={control} name={name} {...label}>
      {(field) => <Textarea rows={rows} {...field} value={field.value ?? ""} />}
    </ControlledField>
  );
}

export function MoneyField<T extends FieldValues>({
  control,
  name,
  emptyValue = null,
  ...props
}: BoundProps<T, Numeric> & {
  /** Value stored when the input is cleared (default: null = "required" error). */
  emptyValue?: number | null;
} & Pick<MoneyInputProps, "autoFocus" | "allowNegative">) {
  const { label, rest } = splitProps(props);
  return (
    <ControlledField control={control} name={name} {...label}>
      {(field) => (
        <MoneyInput
          {...rest}
          {...field}
          value={field.value ?? null}
          onChange={(v) => field.onChange(v ?? emptyValue)}
        />
      )}
    </ControlledField>
  );
}

export function NumberField<T extends FieldValues>({
  control,
  name,
  emptyValue = null,
  ...props
}: BoundProps<T, Numeric> & {
  /** Value stored when the input is cleared (default: null = "required" error). */
  emptyValue?: number | null;
} & Pick<NumberInputProps, "autoFocus" | "maxDecimals" | "min" | "max" | "unit">) {
  const { label, rest } = splitProps(props);
  return (
    <ControlledField control={control} name={name} {...label}>
      {(field) => (
        <NumberInput
          {...rest}
          {...field}
          value={field.value ?? null}
          onChange={(v) => field.onChange(v ?? emptyValue)}
        />
      )}
    </ControlledField>
  );
}

export function DateField<T extends FieldValues>({
  control,
  name,
  ...props
}: BoundProps<T, Text> & Pick<DatePickerProps, "clearable" | "min" | "max">) {
  const { label, rest } = splitProps(props);
  return (
    <ControlledField control={control} name={name} {...label}>
      {(field) => (
        <DatePicker
          {...rest}
          ref={field.ref}
          value={field.value || null}
          onChange={field.onChange}
        />
      )}
    </ControlledField>
  );
}

/** Radix Select has no empty value, so "none" gets its own. */
const NONE = "__none";

export function SelectField<T extends FieldValues, V extends string>({
  control,
  name,
  options,
  noneLabel,
  disabled,
  onSelected,
  ...label
}: BoundProps<T, V | null | undefined> & {
  options: readonly SelectOption<V>[];
  /** Adds an entry that stores null. */
  noneLabel?: string;
  disabled?: boolean;
  /** Runs after the value was stored (e.g. to adapt other fields). */
  onSelected?: (value: V) => void;
}) {
  return (
    <ControlledField control={control} name={name} {...label}>
      {(field) => (
        <Select<string>
          ref={field.ref}
          disabled={disabled}
          value={field.value || (noneLabel ? NONE : undefined)}
          onValueChange={(value) => {
            field.onChange(value === NONE ? null : value);
            if (value !== NONE) onSelected?.(value as V);
          }}
          options={noneLabel ? [{ value: NONE, label: noneLabel }, ...options] : options}
        />
      )}
    </ControlledField>
  );
}

export function ComboboxField<T extends FieldValues>({
  control,
  name,
  options,
  placeholder,
  ...label
}: BoundProps<T, Text> & Pick<ComboboxProps, "options" | "placeholder">) {
  return (
    <ControlledField control={control} name={name} {...label}>
      {(field) => (
        <Combobox
          ref={field.ref}
          value={field.value ?? null}
          onChange={field.onChange}
          options={options}
          placeholder={placeholder}
        />
      )}
    </ControlledField>
  );
}

/** Color and icon of a user entity; the icons are tinted with the chosen color. */
export function AppearanceFields<T extends FieldValues & { color?: ColorKey; icon?: IconKey }>({
  control,
}: {
  control: Control<T>;
}) {
  const colorName = "color" as FieldPath<T>;
  const color = useWatch({ control, name: colorName }) as ColorKey;
  return (
    <>
      <Controller
        control={control}
        name={colorName}
        render={({ field }) => <ColorPicker value={field.value} onChange={field.onChange} />}
      />
      <Controller
        control={control}
        name={"icon" as FieldPath<T>}
        render={({ field }) => (
          <IconPicker value={field.value} onChange={field.onChange} color={color} />
        )}
      />
    </>
  );
}
