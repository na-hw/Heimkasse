"use client";

import { useTranslation } from "react-i18next";
import { useAllCategories } from "@/features/categories/hooks";
import { categoryOptions } from "@/features/categories/options";
import { ComboboxField, SelectField, TextField } from "@/features/shared/form/fields";
import { FormDialog, FormRow } from "@/features/shared/form/FormDialog";
import { useDialogForm } from "@/features/shared/form/useDialogForm";
import { useImportRuleMutations } from "../hooks";
import {
  IMPORT_MATCH_FIELDS,
  type ImportRule,
  type ImportRuleCreate,
  importRuleCreateSchema,
} from "../schemas";

interface Props {
  target: { rule: ImportRule | null; nextOrder: number } | null;
  onClose: () => void;
}

/** Create/edit an import rule ("if payee contains X → category Y, rename to Z"). */
export function ImportRuleFormDialog({ target, onClose }: Props) {
  const { t } = useTranslation();
  const categories = useAllCategories();
  const { create, update } = useImportRuleMutations();
  const rule = target?.rule ?? null;
  const form = useDialogForm<ImportRuleCreate>(importRuleCreateSchema, target, () => ({
    match_field: rule?.match_field ?? "any",
    match_text: rule?.match_text ?? "",
    category_id: rule?.category_id ?? null,
    payee_rename: rule?.payee_rename ?? "",
  }));
  const { control } = form;

  const save = async (values: ImportRuleCreate) => {
    const { match_field, match_text, category_id, payee_rename } = values;
    const patch = { match_field, match_text, category_id, payee_rename };
    if (rule) await update.mutateAsync({ id: rule.id, patch });
    else await create.mutateAsync({ ...patch, sort_order: target?.nextOrder ?? 0 });
    onClose();
  };

  return (
    <FormDialog
      open={target !== null}
      onClose={onClose}
      form={form}
      onSubmit={save}
      title={rule ? t("import.rules.edit") : t("import.rules.new")}
      description={t("import.rules.formHint")}
      submitLabel={rule ? t("common.saveChanges") : t("common.create")}
    >
      <FormRow>
        <SelectField
          control={control}
          name="match_field"
          label={t("import.rules.fields.matchField")}
          required
          options={IMPORT_MATCH_FIELDS.map((f) => ({
            value: f,
            label: t(`import.rules.matchFields.${f}`),
          }))}
        />
        <TextField
          control={control}
          name="match_text"
          label={t("import.rules.fields.matchText")}
          placeholder={t("import.rules.fields.matchTextPlaceholder")}
          required
          autoFocus
        />
      </FormRow>
      <ComboboxField
        control={control}
        name="category_id"
        label={t("import.rules.fields.category")}
        showOptional
        options={categoryOptions(t, categories.data ?? [])}
        placeholder={t("common.none")}
      />
      <TextField
        control={control}
        name="payee_rename"
        label={t("import.rules.fields.payeeRename")}
        hint={t("import.rules.fields.payeeRenameHint")}
        showOptional
      />
    </FormDialog>
  );
}
