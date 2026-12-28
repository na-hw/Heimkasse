// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { createRepositories, type Repositories } from "@/features/repositories";
import { generateDueTransactions } from "@/features/recurring/service";
import { ADAPTER_FACTORIES } from "@/test/adapters";
import { restoreFromTrash } from "./service";

const TODAY = "2026-12-10";

describe.each(ADAPTER_FACTORIES)("trash service on $name", ({ create }) => {
  let repos: Repositories;
  let giro: string;
  let now: string;

  beforeEach(async () => {
    const storage = create();
    await storage.init();
    now = "2026-06-15T10:00:00.000Z";
    repos = createRepositories({ storage, clock: () => now });
    giro = (await repos.accounts.create({ name: "Giro", type: "bank" })).id;
  });

  const category = (parent_id: string | null = null) =>
    repos.categories.create({ name: "Test", type: "expense", parent_id });

  it("brings back the trashed account and category (incl. parent) of a transaction", async () => {
    const parent = await category();
    const child = await category(parent.id);
    const tx = await repos.transactions.create({
      account_id: giro,
      category_id: child.id,
      type: "expense",
      amount_cents: 100,
      date: "2026-06-01",
    });
    await repos.transactions.softDelete([tx.id]);
    await repos.categories.softDelete([parent.id, child.id]);
    await repos.accounts.softDelete([giro]);

    await restoreFromTrash(repos, "transactions", [tx.id], TODAY);

    expect((await repos.transactions.getOrThrow(tx.id)).deleted_at).toBeNull();
    expect((await repos.accounts.getOrThrow(giro)).deleted_at).toBeNull();
    expect((await repos.categories.getOrThrow(child.id)).deleted_at).toBeNull();
    expect((await repos.categories.getOrThrow(parent.id)).deleted_at).toBeNull();
  });

  it("refuses a second budget for a category", async () => {
    const { id } = await category();
    const old = await repos.budgets.create({ category_id: id, amount_cents: 100 });
    await repos.budgets.softDelete([old.id]);
    await repos.budgets.create({ category_id: id, amount_cents: 200 });
    await expect(restoreFromTrash(repos, "budgets", [old.id], TODAY)).rejects.toMatchObject({
      code: "already_exists",
    });
    expect((await repos.budgets.getOrThrow(old.id)).deleted_at).not.toBeNull();
  });

  it("refuses a second settlement for a year", async () => {
    const input = {
      year: 2025,
      monthly_prepayment_cents: 1,
      actual_cost_cents: 1,
      result_cents: 11,
    };
    const old = await repos.utilitySettlements.create(input);
    await repos.utilitySettlements.softDelete([old.id]);
    await restoreFromTrash(repos, "settlements", [old.id], TODAY);
    await repos.utilitySettlements.softDelete([old.id]);
    await repos.utilitySettlements.create(input);
    await expect(restoreFromTrash(repos, "settlements", [old.id], TODAY)).rejects.toMatchObject({
      code: "already_exists",
    });
  });

  it("does not book occurrences that fell into the time a rule was in the trash", async () => {
    const rule = await repos.recurringRules.create({
      account_id: giro,
      type: "expense",
      amount_cents: 100,
      frequency: "monthly",
      start_date: "2026-01-01",
      next_run_date: "2026-07-01",
    });
    await repos.recurringRules.softDelete([rule.id]);
    now = "2026-12-10T10:00:00.000Z";
    await restoreFromTrash(repos, "recurring", [rule.id], TODAY);
    expect((await repos.recurringRules.getOrThrow(rule.id)).next_run_date).toBe("2027-01-01");
    expect(await generateDueTransactions(repos, TODAY)).toBe(0);
  });
});
