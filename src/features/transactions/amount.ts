import type { Transaction } from "./schemas";

/** Signed amount of a transaction or recurring rule: income +, expense −, transfers unsigned. */
export const signedCents = (tx: Pick<Transaction, "type" | "amount_cents">) =>
  tx.type === "expense" ? -tx.amount_cents : tx.amount_cents;
