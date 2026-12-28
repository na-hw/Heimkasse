"use client";

import { useTranslation } from "react-i18next";
import { TextField } from "@/features/shared/form/fields";
import { FormDialog } from "@/features/shared/form/FormDialog";
import { useDialogForm } from "@/features/shared/form/useDialogForm";
import { validationMessage } from "@/lib/validation/messages";
import { isWrongPassword, useAppLockMutations } from "../hooks";
import { type PasswordForm, newPasswordSchema, removePasswordSchema } from "../schemas";

export type PasswordDialogMode = "set" | "change" | "remove";

const TITLES = {
  set: "security.setPassword",
  change: "security.changePassword",
  remove: "security.removeLock",
} as const;

interface Props {
  mode: PasswordDialogMode | null;
  onClose: () => void;
}

/** Set, change or remove the app password. Change/remove require the current one. */
export function PasswordDialog({ mode, onClose }: Props) {
  const { t } = useTranslation();
  const { setPassword, changePassword, removeLock } = useAppLockMutations();
  const form = useDialogForm<PasswordForm>(
    mode === "remove" ? removePasswordSchema : newPasswordSchema,
    mode,
    () => ({ current: "", password: "", confirm: "" }),
  );
  const { control } = form;

  const save = async (values: PasswordForm) => {
    try {
      if (mode === "set") await setPassword.mutateAsync(values);
      else if (mode === "change") await changePassword.mutateAsync(values);
      else await removeLock.mutateAsync(values);
      onClose();
    } catch (error) {
      if (isWrongPassword(error)) {
        const message = validationMessage("validation.wrongPassword");
        form.setError("current", { message }, { shouldFocus: true });
      }
    }
  };

  return (
    <FormDialog
      open={mode !== null}
      onClose={onClose}
      form={form}
      onSubmit={save}
      size="sm"
      title={t(TITLES[mode ?? "set"])}
      description={mode === "set" ? t("security.setHint") : undefined}
      submitLabel={mode === "remove" ? t("security.removeLock") : t("common.save")}
    >
      {mode !== "set" && (
        <TextField
          control={control}
          name="current"
          label={t("security.fields.current")}
          required
          type="password"
          autoComplete="current-password"
          autoFocus
        />
      )}
      {mode !== "remove" && (
        <>
          <TextField
            control={control}
            name="password"
            label={t("security.fields.new")}
            hint={t("security.fields.newHint")}
            required
            type="password"
            autoComplete="new-password"
            autoFocus={mode === "set"}
          />
          <TextField
            control={control}
            name="confirm"
            label={t("security.fields.confirm")}
            required
            type="password"
            autoComplete="new-password"
          />
        </>
      )}
    </FormDialog>
  );
}
