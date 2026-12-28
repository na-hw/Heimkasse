"use client";

import { useTranslation } from "react-i18next";
import { z } from "zod";
import { TextField } from "@/features/shared/form/fields";
import { FormDialog } from "@/features/shared/form/FormDialog";
import { useDialogForm } from "@/features/shared/form/useDialogForm";
import { requiredText } from "@/lib/validation/common";

const MAX_LENGTH = 60;
const formSchema = z.object({ name: requiredText(MAX_LENGTH) });

interface Props {
  open: boolean;
  /** Name of the currently selected user preset (saving overwrites it). */
  initialName: string;
  onClose: () => void;
  onSave: (name: string) => Promise<void>;
}

/** Asks for a name and stores the current mapping as a user preset. */
export function SavePresetDialog({ open, initialName, onClose, onSave }: Props) {
  const { t } = useTranslation();
  const form = useDialogForm(formSchema, open || null, () => ({ name: initialName }));
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      form={form}
      onSubmit={({ name }) => onSave(name)}
      title={t("import.presets.saveTitle")}
      description={t("import.presets.saveDescription")}
      submitLabel={t("common.save")}
    >
      <TextField
        control={form.control}
        name="name"
        label={t("import.presets.name")}
        required
        autoFocus
        maxLength={MAX_LENGTH}
      />
    </FormDialog>
  );
}
