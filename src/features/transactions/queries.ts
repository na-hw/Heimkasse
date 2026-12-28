import { queryOptions } from "@tanstack/react-query";
import { queryKeys } from "@/features/queryKeys";
import type { Repositories } from "@/features/repositories";

/** Every active transaction. Shared by all derived views, so the table is read only once. */
export const allTransactionsQuery = (repos: Repositories) =>
  queryOptions({
    queryKey: queryKeys.allTransactions,
    queryFn: () => repos.transactions.list(),
  });
