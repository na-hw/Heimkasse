"use client";

import { Landmark } from "lucide-react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Button, Dialog, EmptyState } from "@/components/ui";
import { useAccounts, useDefaultAccountId } from "@/features/accounts/hooks";
import { DateField } from "@/features/shared/form/fields";
import { FormDialog } from "@/features/shared/form/FormDialog";
import { EMPTY_NUMBER, useDialogForm } from "@/features/shared/form/useDialogForm";
import { todayIso } from "@/lib/utils/dates";
import { useTransactionEditor } from "../editorStore";
import { useTransactionMutations } from "../hooks";
import { type TransactionCreate, transactionCreateSchema } from "../schemas";
import { TransactionFields } from "./TransactionFields";

/** App-wide dialog for creating, editing and duplicating transactions. */
export function TransactionFormDialog() {
  const { t } = useTranslation();
  const editor = useTransactionEditor();
  const { open, mode, transaction: tx, defaults, close } = editor;
  const accounts = useAccounts();
  const defaultAccountId = useDefaultAccountId();
  const { create, update } = useTransactionMutations();
  const title = {
    create: t("transactions.new"),
    edit: t("transactions.edit"),
    duplicate: t("transactions.duplicateTitle"),
  }[mode];

  const form = useDialogForm<TransactionCreate>(
    transactionCreateSchema,
    open ? editor : null,
    () => ({
      type: tx?.type ?? "expense",
      amount_cents: tx?.amount_cents ?? EMPTY_NUMBER,
      date: tx && mode === "edit" ? tx.date : todayIso(),
      account_id: tx?.account_id ?? defaultAccountId ?? "",
      transfer_account_id: tx?.transfer_account_id ?? null,
      category_id: tx?.category_id ?? null,
      payee: tx?.payee ?? "",
      note: tx?.note ?? "",
      payment_method: tx?.payment_method ?? null,
      tags: tx?.tags ?? [],
      tax_category: tx?.tax_category ?? null,
      ...(tx ? {} : defaults),
    }),
    // The dialog can open before the accounts are loaded.
    defaultAccountId === null,
  );

  const save = async (values: TransactionCreate) => {
    const { recurring_rule_id: _r, import_hash: _i, ...patch } = values;
    if (mode === "edit" && tx) await update.mutateAsync({ id: tx.id, patch });
    else await create.mutateAsync({ ...patch, recurring_rule_id: null, import_hash: null });
    close();
  };

  if (accounts.data?.active.length === 0) {
    return (
      <Dialog open={open} onOpenChange={(next) => !next && close()} title={title}>
        <EmptyState
          headingLevel={3}
          icon={<Landmark />}
          title={t("transactions.needAccount.title")}
          description={t("transactions.needAccount.text")}
          action={
            <Button asChild variant="primary" onClick={close}>
              <Link href="/accounts/">{t("transactions.needAccount.action")}</Link>
            </Button>
          }
        />
      </Dialog>
    );
  }

  return (
    <FormDialog
      open={open}
      onClose={close}
      form={form}
      onSubmit={save}
      title={title}
      submitLabel={mode === "edit" ? t("common.saveChanges") : t("common.save")}
    >
      <TransactionFields
        // Archived accounts stay selectable when editing a transaction that uses them.
        accounts={(accounts.data?.all ?? []).filter(
          (a) => !a.archived || a.id === tx?.account_id || a.id === tx?.transfer_account_id,
        )}
        besideAmount={
          <DateField
            control={form.control}
            name="date"
            label={t("transactions.fields.date")}
            required
          />
        }
      />
    </FormDialog>
  );
}
