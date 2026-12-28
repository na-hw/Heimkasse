"use client";

import { Plus, Wand2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Card, EmptyState } from "@/components/ui";
import { categoryDisplayName } from "@/features/categories/displayName";
import { useAllCategories } from "@/features/categories/hooks";
import list from "@/features/shared/components/EntityList.module.css";
import { ListSkeleton } from "@/features/shared/components/ListSkeleton";
import { QueryError } from "@/features/shared/components/QueryError";
import { MENU_SEPARATOR, RowMenu, useMenuEntries } from "@/features/shared/components/RowMenu";
import { useImportRuleMutations, useImportRules } from "../hooks";
import type { ImportRule } from "../schemas";
import { ImportRuleFormDialog } from "./ImportRuleFormDialog";

/** Import rules: ordered list, first match wins. */
export function ImportRulesPanel() {
  const { t } = useTranslation();
  const entries = useMenuEntries();
  const rules = useImportRules();
  const categories = useAllCategories();
  const mutations = useImportRuleMutations();
  const [target, setTarget] = useState<{ rule: ImportRule | null; nextOrder: number } | null>(null);
  const data = rules.data ?? [];
  const nextOrder = data.reduce((max, r) => Math.max(max, r.sort_order + 1), 0);
  const categoryName = (id: string | null) => {
    const c = id ? categories.data?.find((x) => x.id === id) : undefined;
    return c ? categoryDisplayName(t, c) : null;
  };

  const addButton = (
    <Button iconStart={<Plus />} onClick={() => setTarget({ rule: null, nextOrder })}>
      {t("import.rules.add")}
    </Button>
  );

  return (
    <>
      <Card
        title={t("import.rules.title")}
        description={t("import.rules.description")}
        actions={data.length > 0 ? addButton : undefined}
        padding="none"
      >
        {rules.isError ? (
          <QueryError query={rules} />
        ) : !rules.data ? (
          <ListSkeleton rows={2} />
        ) : data.length === 0 ? (
          <EmptyState
            headingLevel={3}
            icon={<Wand2 />}
            title={t("import.rules.empty.title")}
            description={t("import.rules.empty.text")}
            action={addButton}
          />
        ) : (
          <ul className={list.list} aria-label={t("import.rules.title")}>
            {data.map((rule, index) => {
              const category = categoryName(rule.category_id);
              const effects = [
                category && t("import.rules.setsCategory", { category }),
                rule.payee_rename && t("import.rules.renames", { payee: rule.payee_rename }),
              ].filter(Boolean);
              const title = t("import.rules.summary", {
                field: t(`import.rules.matchFields.${rule.match_field}`),
                text: rule.match_text,
              });
              return (
                <li key={rule.id} className={list.row}>
                  <div className={list.main}>
                    <span className={list.title}>{title}</span>
                    <span className={list.meta}>
                      {effects.length > 0 ? effects.join(" · ") : t("import.rules.noEffect")}
                    </span>
                  </div>
                  <div className={list.end}>
                    <RowMenu
                      name={rule.match_text}
                      showTooltip={false}
                      items={[
                        entries.edit(() => setTarget({ rule, nextOrder })),
                        ...entries.move(index, data.length, (direction) =>
                          mutations.move.mutate({ siblings: data, id: rule.id, direction }),
                        ),
                        MENU_SEPARATOR,
                        entries.remove(() => mutations.remove.mutate(rule.id)),
                      ]}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <ImportRuleFormDialog target={target} onClose={() => setTarget(null)} />
    </>
  );
}
