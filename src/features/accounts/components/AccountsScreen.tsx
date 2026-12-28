"use client";

import { Landmark, Plus, Wallet } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Amount,
  Badge,
  Button,
  Card,
  CategoryIcon,
  ConfirmDialog,
  EmptyState,
  type MenuEntry,
  PageHeader,
  StatCard,
} from "@/components/ui";
import styles from "@/features/shared/components/EntityList.module.css";
import { ListSkeletonCard } from "@/features/shared/components/ListSkeleton";
import { QueryError } from "@/features/shared/components/QueryError";
import { MENU_SEPARATOR, RowMenu, useMenuEntries } from "@/features/shared/components/RowMenu";
import { useDocumentTitle } from "@/lib/utils/useDocumentTitle";
import { totalBalance } from "../balances";
import {
  useAccountBalances,
  useAccountMutations,
  useAccounts,
  useAccountUsageCheck,
} from "../hooks";
import type { Account } from "../schemas";
import { AccountFormDialog } from "./AccountFormDialog";

/** Accounts with balances; create, edit, reorder, archive and delete. */
export function AccountsScreen() {
  const { t } = useTranslation();
  const entries = useMenuEntries();
  useDocumentTitle(t("accounts.title"));
  const accounts = useAccounts();
  const balances = useAccountBalances();
  const mutations = useAccountMutations();
  const usageOf = useAccountUsageCheck();
  const [editing, setEditing] = useState<Account | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [archiveCandidate, setArchiveCandidate] = useState<{
    account: Account;
    usage: number;
  } | null>(null);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const requestDelete = async (account: Account) => {
    const usage = await usageOf(account.id);
    if (usage > 0) setArchiveCandidate({ account, usage });
    else mutations.remove.mutate(account.id);
  };

  const menu = (account: Account, siblings: Account[], index: number): MenuEntry[] => [
    entries.edit(() => (setEditing(account), setFormOpen(true))),
    ...entries.move(index, siblings.length, (direction) =>
      mutations.move.mutate({ siblings, id: account.id, direction }),
    ),
    MENU_SEPARATOR,
    entries.archive(account.archived, (archived) =>
      mutations.setArchived.mutate({ id: account.id, archived }),
    ),
    entries.remove(() => void requestDelete(account)),
  ];

  const renderList = (list: Account[]) => (
    <ul role="list" className={styles.list}>
      {list.map((account, index) => (
        <li key={account.id} className={styles.row}>
          <CategoryIcon icon={account.icon} color={account.color} />
          <div className={styles.main}>
            <span className={styles.title}>
              {account.name}
              {account.archived && <Badge>{t("common.archivedBadge")}</Badge>}
            </span>
            <span className={styles.meta}>{t(`accountTypes.${account.type}`)}</span>
          </div>
          <div className={styles.end}>
            <Amount
              cents={balances?.get(account.id) ?? account.initial_balance_cents}
              variant="neutral"
            />
            <RowMenu name={account.name} items={menu(account, list, index)} />
          </div>
        </li>
      ))}
    </ul>
  );

  const data = accounts.data;
  return (
    <>
      <PageHeader
        title={t("accounts.title")}
        description={t("accounts.description")}
        actions={
          <Button variant="primary" iconStart={<Plus />} onClick={openCreate}>
            {t("accounts.add")}
          </Button>
        }
      />
      {accounts.isError ? (
        <QueryError query={accounts} />
      ) : !data ? (
        <ListSkeletonCard />
      ) : data.all.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Landmark />}
            title={t("accounts.empty.title")}
            description={t("accounts.empty.text")}
            action={
              <Button variant="primary" iconStart={<Plus />} onClick={openCreate}>
                {t("accounts.add")}
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <StatCard
            className={styles.summary}
            label={t("accounts.totalBalance")}
            icon={<Wallet />}
            loading={!balances}
            value={
              balances ? (
                <Amount
                  cents={totalBalance(
                    balances,
                    data.active.map((a) => a.id),
                  )}
                  variant="neutral"
                  size="lg"
                />
              ) : null
            }
          />
          <h2 className="visually-hidden">{t("accounts.title")}</h2>
          <Card padding="none">{renderList(data.active)}</Card>
          {data.archived.length > 0 && (
            <>
              <h2 className={styles.sectionTitle}>{t("accounts.archivedSection")}</h2>
              <Card padding="none">{renderList(data.archived)}</Card>
            </>
          )}
        </>
      )}

      <AccountFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        account={editing}
        nextSortOrder={data?.all.length ?? 0}
      />
      <ConfirmDialog
        open={archiveCandidate !== null}
        onOpenChange={(open) => !open && setArchiveCandidate(null)}
        tone="primary"
        title={t("accounts.archiveInstead.title")}
        description={t("accounts.archiveInstead.text", {
          name: archiveCandidate?.account.name ?? "",
          count: archiveCandidate?.usage ?? 0,
        })}
        confirmLabel={t("accounts.archiveInstead.confirm")}
        onConfirm={async () => {
          if (archiveCandidate)
            await mutations.setArchived.mutateAsync({
              id: archiveCandidate.account.id,
              archived: true,
            });
        }}
      />
    </>
  );
}
