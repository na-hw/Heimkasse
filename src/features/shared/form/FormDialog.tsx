"use client";

import { type ReactNode, useId } from "react";
import { type FieldValues, FormProvider, useFormState, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Button, Dialog, type DialogProps } from "@/components/ui";
import styles from "./FormDialog.module.css";

interface FormDialogProps<T extends FieldValues> extends Pick<
  DialogProps,
  "title" | "description" | "size"
> {
  open: boolean;
  onClose: () => void;
  form: UseFormReturn<T>;
  /** Receives the validated values; the buttons are blocked until it settles. */
  onSubmit: (values: T) => Promise<void>;
  submitLabel: string;
  children: ReactNode;
}

/** Dialog around a React Hook Form with cancel and submit buttons. */
export function FormDialog<T extends FieldValues>({
  open,
  onClose,
  form,
  onSubmit,
  submitLabel,
  children,
  ...dialog
}: FormDialogProps<T>) {
  const { t } = useTranslation();
  const formId = useId();
  const { isSubmitting } = useFormState({ control: form.control });
  return (
    <Dialog
      {...dialog}
      open={open}
      onOpenChange={(next) => !next && onClose()}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form={formId} variant="primary" loading={isSubmitting}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <form
          id={formId}
          noValidate
          className={styles.form}
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        >
          {children}
        </form>
      </FormProvider>
    </Dialog>
  );
}

/** Fields next to each other; they wrap below each other when space is tight. */
export function FormRow({ children }: { children: ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}
