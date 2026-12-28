"use client";

import { RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Card, ConfirmDialog, EmptyState, PageHeader, Tabs } from "@/components/ui";
import { categoryDisplayName } from "@/features/categories/displayName";
import { useAllCategories } from "@/features/categories/hooks";
import { ruleTitle } from "@/features/recurring/ruleTitle";
import styles from "@/features/shared/components/EntityList.module.css";
import { ListSkeletonCard } from "@/features/shared/components/ListSkeleton";
import { QueryError } from "@/features/shared/components/QueryError";
import { signedCents } from "@/features/transactions/amount";
import { useFormat } from "@/lib/i18n/useFormat";
import { useDocumentTitle } from "@/lib/utils/useDocumentTitle";
import { type TrashData, useTrash, useTrashMutations } from "../hooks";
import { TRASH_KINDS, type TrashKind } from "../service";

interface TrashEntry {
  id: string;
  name: string;
  detail: string;
  deletedAt: string;
}

/** Restore or permanently delete trashed items, per entity type. */
export function TrashScreen() {
  const { t } = useTranslation();
  const format = useFormat();
  useDocumentTitle(t("trash.title"));
  const trash = useTrash();
  const categories = useAllCategories();
  const { restore, remove } = useTrashMutations();
  const [kind, setKind] = useState<TrashKind>("transactions");
  const [confirm, setConfirm] = useState<{ kind: TrashKind; entries: TrashEntry[] } | null>(null);

  const allCategories = [...(categories.data ?? []), ...(trash.data?.categories ?? [])];
  const categoryOf = (id: string | null) => allCategories.find((c) => c.id === id);
  const categoryName = (id: string | null) => {
    const category = categoryOf(id);
    return category ? categoryDisplayName(t, category) : "";
  };

  /** Name and detail line per entity type. */
  const describe: { [K in TrashKind]: (item: TrashData[K][number]) => [string, string] } = {
    transactions: (tx) => [
      tx.payee || categoryName(tx.category_id) || t(`transactions.types.${tx.type}`),
      `${format.date(tx.date, "medium")} · ${format.money(signedCents(tx))}`,
    ],
    accounts: (a) => [a.name, t(`accountTypes.${a.type}`)],
    categories: (c) => [categoryDisplayName(t, c), t(`categoryTypes.${c.type}`)],
    recurring: (r) => [ruleTitle(t, r, categoryOf(r.category_id)), format.money(signedCents(r))],
    budgets: (b) => [categoryName(b.category_id), format.money(b.amount_cents)],
    contracts: (c) => [
      c.name,
      [c.provider, format.money(c.amount_cents)].filter(Boolean).join(" · "),
    ],
    meters: (m) => [m.name, t(`meters.types.${m.type}`)],
    settlements: (s) => [format.date(`${s.year}-01-01`, "year"), format.money(s.actual_cost_cents)],
    goals: (g) => [g.name, format.money(g.target_cents)],
  };

  const entriesFor = <K extends TrashKind>(k: K): TrashEntry[] =>
    (trash.data?.[k] ?? []).map((item: TrashData[K][number]) => {
      const [name, detail] = describe[k](item);
      return { id: item.id, name, detail, deletedAt: item.deleted_at ?? "" };
    });

  const panel = (k: TrashKind) => {
    const entries = entriesFor(k);
    if (entries.length === 0) {
      return (
        <EmptyState
          headingLevel={3}
          icon={<Trash2 />}
          title={t("trash.empty.title")}
          description={t("trash.empty.text")}
        />
      );
    }
    return (
      <>
        <div className={styles.end}>
          <Button
            variant="danger"
            size="sm"
            iconStart={<Trash2 />}
            onClick={() => setConfirm({ kind: k, entries })}
          >
            {t("trash.emptyTrash")}
          </Button>
        </div>
        <Card padding="none">
          <ul role="list" className={styles.list}>
            {entries.map((entry) => (
              <li key={entry.id} className={styles.row}>
                <div className={styles.main}>
                  <span className={styles.title}>{entry.name}</span>
                  <span className={styles.meta}>
                    {`${entry.detail} · ${t("trash.deletedAt", { date: format.dateTime(entry.deletedAt) })}`}
                  </span>
                </div>
                <div className={styles.end}>
                  <Button
                    size="sm"
                    iconStart={<RotateCcw />}
                    onClick={() => restore.mutate({ kind: k, ids: [entry.id] })}
                  >
                    {t("trash.restore")}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setConfirm({ kind: k, entries: [entry] })}
                  >
                    {t("trash.purge")}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </>
    );
  };

  const single = confirm?.entries.length === 1 ? confirm.entries[0] : undefined;

  return (
    <>
      <PageHeader title={t("trash.title")} description={t("trash.description")} />
      {trash.isError ? (
        <QueryError query={trash} />
      ) : !trash.data ? (
        <ListSkeletonCard />
      ) : (
        <Tabs
          label={t("trash.title")}
          value={kind}
          onValueChange={setKind}
          items={TRASH_KINDS.map((k) => ({
            value: k,
            label: `${t(`trash.tabs.${k}`)} (${format.number(trash.data[k].length)})`,
            content: panel(k),
          }))}
        />
      )}
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={single ? t("trash.purgeConfirm.title") : t("trash.emptyConfirm.title")}
        description={
          single
            ? t("trash.purgeConfirm.text", { name: single.name })
            : t("trash.emptyConfirm.text", { count: confirm?.entries.length ?? 0 })
        }
        confirmLabel={single ? t("trash.purge") : t("trash.emptyConfirm.confirm")}
        onConfirm={async () => {
          if (confirm)
            await remove.mutateAsync({ kind: confirm.kind, ids: confirm.entries.map((e) => e.id) });
        }}
      />
    </>
  );
}
