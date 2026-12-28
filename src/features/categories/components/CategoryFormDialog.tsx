"use client";

import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { RadioGroup } from "@/components/ui";
import { AppearanceFields, SelectField, TextField } from "@/features/shared/form/fields";
import { FormDialog } from "@/features/shared/form/FormDialog";
import { useDialogForm } from "@/features/shared/form/useDialogForm";
import { categoryDisplayName } from "../displayName";
import { useCategoryMutations } from "../hooks";
import {
  CATEGORY_TYPES,
  type Category,
  type CategoryCreate,
  type CategoryType,
  categoryCreateSchema,
} from "../schemas";

export interface CategoryFormTarget {
  /** Category to edit; null to create. */
  category: Category | null;
  /** Presets for new categories (e.g. "add subcategory"). */
  type?: CategoryType;
  parentId?: string | null;
}

interface Props {
  target: CategoryFormTarget | null;
  onClose: () => void;
  all: Category[];
}

/** Create/edit categories incl. parent selection (one level of subcategories). */
export function CategoryFormDialog({ target, onClose, all }: Props) {
  const { t } = useTranslation();
  const { create, update } = useCategoryMutations();
  const category = target?.category ?? null;
  const displayName = category ? categoryDisplayName(t, category) : "";
  const hasChildren = category ? all.some((c) => c.parent_id === category.id) : false;
  const form = useDialogForm<CategoryCreate>(categoryCreateSchema, target, () => ({
    name: displayName,
    type: category?.type ?? target?.type ?? "expense",
    parent_id: category ? category.parent_id : (target?.parentId ?? null),
    color: category?.color ?? "gray",
    icon: category?.icon ?? "tag",
  }));
  const { control } = form;
  const [type, parentId] = useWatch({ control, name: ["type", "parent_id"] });
  const parentOptions = all.filter(
    (c) => !c.parent_id && !c.archived && c.type === type && c.id !== category?.id,
  );

  const save = async ({ name, type, parent_id, color, icon }: CategoryCreate) => {
    // Subcategories inherit the type of their parent.
    const parent = parent_id ? all.find((c) => c.id === parent_id) : undefined;
    // Only fields edited here – never reset sort order or archive state.
    const patch = { type: parent?.type ?? type, parent_id, color, icon };
    if (category) {
      // Keep built-in names translatable unless the user actually renamed them.
      const renamed = !(category.name_key && name === displayName);
      await update.mutateAsync({
        id: category.id,
        patch: renamed ? { ...patch, name } : patch,
        all,
      });
    } else {
      await create.mutateAsync({ ...patch, name, sort_order: all.length });
    }
    onClose();
  };

  return (
    <FormDialog
      open={target !== null}
      onClose={onClose}
      form={form}
      onSubmit={save}
      title={category ? t("categories.edit") : t("categories.new")}
      submitLabel={category ? t("common.saveChanges") : t("common.create")}
    >
      <TextField
        control={control}
        name="name"
        label={t("categories.fields.name")}
        required
        autoFocus
      />
      {!parentId && (
        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <RadioGroup
              label={t("categories.fields.type")}
              appearance="cards"
              orientation="horizontal"
              value={field.value}
              onValueChange={field.onChange}
              options={CATEGORY_TYPES.map((v) => ({ value: v, label: t(`categoryTypes.${v}`) }))}
            />
          )}
        />
      )}
      <SelectField
        control={control}
        name="parent_id"
        label={t("categories.fields.parent")}
        disabled={hasChildren}
        noneLabel={t("categories.fields.parentNone")}
        options={parentOptions.map((c) => ({ value: c.id, label: categoryDisplayName(t, c) }))}
      />
      <AppearanceFields control={control} />
    </FormDialog>
  );
}
