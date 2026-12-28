"use client";

import { ErrorState } from "@/components/ui";
import { useErrorMessage } from "@/lib/errors/useErrorMessage";

interface QueryErrorProps {
  query: { error: unknown; refetch: () => unknown };
}

/** Error state with "retry" for a failed query (or `combineQueries` result). */
export function QueryError({ query }: QueryErrorProps) {
  const errorMessage = useErrorMessage();
  return (
    <ErrorState description={errorMessage(query.error)} onRetry={() => void query.refetch()} />
  );
}
