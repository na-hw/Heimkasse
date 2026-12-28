"use client";

import { Landmark, Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Card, EmptyState, PageHeader } from "@/components/ui";
import { AccountFormDialog } from "@/features/accounts/components/AccountFormDialog";
import { QueryError } from "@/features/shared/components/QueryError";
import { useFormat } from "@/lib/i18n/useFormat";
import { useDocumentTitle } from "@/lib/utils/useDocumentTitle";
import { greetingKey } from "../greeting";
import { useDashboard } from "../hooks";
import { BudgetStatusCard } from "./BudgetStatusCard";
import { ContractDeadlinesCard } from "./ContractDeadlinesCard";
import { DashboardKpis } from "./DashboardKpis";
import { TopCategoriesCard } from "./TopCategoriesCard";
import { UpcomingPaymentsCard } from "./UpcomingPaymentsCard";
import styles from "./OverviewScreen.module.css";

/** Dashboard: key figures of the budget month, budgets, upcoming payments, top categories. */
export function OverviewScreen() {
  const { t } = useTranslation();
  const format = useFormat();
  const dashboard = useDashboard();
  const [newAccount, setNewAccount] = useState<{ account: null } | null>(null);
  useDocumentTitle(t("nav.home"));
  const { data, period } = dashboard;

  return (
    <>
      <PageHeader
        title={t(greetingKey(new Date()))}
        description={t("dashboard.period", {
          start: format.date(period.start, "medium"),
          end: format.date(period.end, "medium"),
        })}
      />
      {dashboard.isError ? (
        <QueryError query={dashboard} />
      ) : dashboard.hasAccounts === false ? (
        <Card>
          <EmptyState
            icon={<Landmark />}
            title={t("dashboard.welcome.title")}
            description={t("dashboard.welcome.text")}
            action={
              <Button
                variant="primary"
                iconStart={<Plus />}
                onClick={() => setNewAccount({ account: null })}
              >
                {t("dashboard.welcome.action")}
              </Button>
            }
          />
        </Card>
      ) : (
        <div className={styles.layout}>
          <DashboardKpis data={data} />
          <div className={styles.columns}>
            <BudgetStatusCard />
            {data && <UpcomingPaymentsCard items={data.upcoming} />}
            <ContractDeadlinesCard />
          </div>
          {data && <TopCategoriesCard items={data.topCategories} />}
        </div>
      )}
      <AccountFormDialog
        target={newAccount}
        onClose={() => setNewAccount(null)}
        nextSortOrder={0}
      />
    </>
  );
}
