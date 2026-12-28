"use client";

import { useTranslation } from "react-i18next";
import {
  AppearanceFields,
  MoneyField,
  SelectField,
  TextField,
} from "@/features/shared/form/fields";
import { FormDialog, FormRow } from "@/features/shared/form/FormDialog";
import { useDialogForm } from "@/features/shared/form/useDialogForm";
import { useAccountMutations } from "../hooks";
import { ACCOUNT_TYPES, type Account, type AccountCreate, accountCreateSchema } from "../schemas";
import { ACCOUNT_TYPE_ICON } from "../typeIcons";

interface Props {
  /** null = closed, { account: null } = create, { account } = edit. */
  target: { account: Account | null } | null;
  onClose: () => void;
  /** sort_order for new accounts (appended at the end). */
  nextSortOrder: number;
}

/** Create/edit form for accounts (shared Zod schema with the repository). */
export function AccountFormDialog({ target, onClose, nextSortOrder }: Props) {
  const { t } = useTranslation();
  const { create, update } = useAccountMutations();
  const account = target?.account ?? null;
  const form = useDialogForm<AccountCreate>(accountCreateSchema, target, () => ({
    name: account?.name ?? "",
    type: account?.type ?? "bank",
    initial_balance_cents: account?.initial_balance_cents ?? 0,
    color: account?.color ?? "teal",
    icon: account?.icon ?? "landmark",
  }));
  const { control } = form;

  const save = async (values: AccountCreate) => {
    // Only fields edited here – never reset sort order or archive state.
    const { name, type, initial_balance_cents, color, icon } = values;
    const patch = { name, type, initial_balance_cents, color, icon };
    if (account) await update.mutateAsync({ id: account.id, patch });
    else await create.mutateAsync({ ...patch, sort_order: nextSortOrder });
    onClose();
  };

  return (
    <FormDialog
      open={target !== null}
      onClose={onClose}
      form={form}
      onSubmit={save}
      title={account ? t("accounts.edit") : t("accounts.new")}
      submitLabel={account ? t("common.saveChanges") : t("common.create")}
    >
      <TextField
        control={control}
        name="name"
        label={t("accounts.fields.name")}
        placeholder={t("accounts.fields.namePlaceholder")}
        required
        autoFocus
      />
      <FormRow>
        <SelectField
          control={control}
          name="type"
          label={t("accounts.fields.type")}
          required
          options={ACCOUNT_TYPES.map((type) => ({ value: type, label: t(`accountTypes.${type}`) }))}
          onSelected={(type) => {
            if (!account) form.setValue("icon", ACCOUNT_TYPE_ICON[type]);
          }}
        />
        <MoneyField
          control={control}
          name="initial_balance_cents"
          label={t("accounts.fields.initialBalance")}
          hint={t("accounts.fields.initialBalanceHint")}
          allowNegative
          emptyValue={0}
        />
      </FormRow>
      <AppearanceFields control={control} />
    </FormDialog>
  );
}
