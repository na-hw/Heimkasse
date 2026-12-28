import {
  accountCreateSchema,
  accountSchema,
  accountUpdateSchema,
} from "@/features/accounts/schemas";
import {
  attachmentCreateSchema,
  attachmentSchema,
  attachmentUpdateSchema,
} from "@/features/attachments/schemas";
import { budgetCreateSchema, budgetSchema, budgetUpdateSchema } from "@/features/budgets/schemas";
import {
  categoryCreateSchema,
  categorySchema,
  categoryUpdateSchema,
} from "@/features/categories/schemas";
import {
  contractCreateSchema,
  contractSchema,
  contractUpdateSchema,
} from "@/features/contracts/schemas";
import {
  savingsGoalCreateSchema,
  savingsGoalSchema,
  savingsGoalUpdateSchema,
  goalContributionCreateSchema,
  goalContributionSchema,
  goalContributionUpdateSchema,
} from "@/features/goals/schemas";
import {
  importRuleCreateSchema,
  importRuleSchema,
  importRuleUpdateSchema,
} from "@/features/import/schemas";
import {
  meterCreateSchema,
  meterSchema,
  meterUpdateSchema,
  meterReadingCreateSchema,
  meterReadingSchema,
  meterReadingUpdateSchema,
} from "@/features/meters/schemas";
import {
  recurringRuleCreateSchema,
  recurringRuleSchema,
  recurringRuleUpdateSchema,
} from "@/features/recurring/schemas";
import {
  transactionCreateSchema,
  transactionSchema,
  transactionUpdateSchema,
} from "@/features/transactions/schemas";
import {
  utilitySettlementCreateSchema,
  utilitySettlementSchema,
  utilitySettlementUpdateSchema,
} from "@/features/utilities/schemas";
import { SettingsRepository } from "@/features/settings/repository";
import { createRepository, type RepositoryDeps } from "@/lib/db/repository";
import { MemoryFileStore } from "@/lib/files/MemoryFileStore";
import type { FileStore } from "@/lib/files/types";

/**
 * Composition root of the data layer: one repository per entity plus the
 * file store for attachments (in-memory unless given – used by unit tests).
 */
export function createRepositories(deps: RepositoryDeps & { files?: FileStore }) {
  return {
    storage: deps.storage,
    files: deps.files ?? new MemoryFileStore(),
    accounts: createRepository(
      "accounts",
      { entity: accountSchema, create: accountCreateSchema, update: accountUpdateSchema },
      deps,
    ),
    categories: createRepository(
      "categories",
      { entity: categorySchema, create: categoryCreateSchema, update: categoryUpdateSchema },
      deps,
    ),
    transactions: createRepository(
      "transactions",
      {
        entity: transactionSchema,
        create: transactionCreateSchema,
        update: transactionUpdateSchema,
      },
      deps,
    ),
    recurringRules: createRepository(
      "recurring_rules",
      {
        entity: recurringRuleSchema,
        create: recurringRuleCreateSchema,
        update: recurringRuleUpdateSchema,
      },
      deps,
    ),
    budgets: createRepository(
      "budgets",
      { entity: budgetSchema, create: budgetCreateSchema, update: budgetUpdateSchema },
      deps,
    ),
    contracts: createRepository(
      "contracts",
      { entity: contractSchema, create: contractCreateSchema, update: contractUpdateSchema },
      deps,
    ),
    meters: createRepository(
      "meters",
      { entity: meterSchema, create: meterCreateSchema, update: meterUpdateSchema },
      deps,
    ),
    meterReadings: createRepository(
      "meter_readings",
      {
        entity: meterReadingSchema,
        create: meterReadingCreateSchema,
        update: meterReadingUpdateSchema,
      },
      deps,
    ),
    utilitySettlements: createRepository(
      "utility_settlements",
      {
        entity: utilitySettlementSchema,
        create: utilitySettlementCreateSchema,
        update: utilitySettlementUpdateSchema,
      },
      deps,
    ),
    savingsGoals: createRepository(
      "savings_goals",
      {
        entity: savingsGoalSchema,
        create: savingsGoalCreateSchema,
        update: savingsGoalUpdateSchema,
      },
      deps,
    ),
    goalContributions: createRepository(
      "goal_contributions",
      {
        entity: goalContributionSchema,
        create: goalContributionCreateSchema,
        update: goalContributionUpdateSchema,
      },
      deps,
    ),
    attachments: createRepository(
      "attachments",
      { entity: attachmentSchema, create: attachmentCreateSchema, update: attachmentUpdateSchema },
      deps,
    ),
    importRules: createRepository(
      "import_rules",
      { entity: importRuleSchema, create: importRuleCreateSchema, update: importRuleUpdateSchema },
      deps,
    ),
    settings: new SettingsRepository(deps),
  };
}

export type Repositories = ReturnType<typeof createRepositories>;
