"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffectEvent, useLayoutEffect } from "react";
import { type DefaultValues, type FieldValues, useForm, type UseFormReturn } from "react-hook-form";
import type { z } from "zod";

/** Start value of a required number field: shown empty, reported as "required" by Zod. */
export const EMPTY_NUMBER = null as unknown as number;

/**
 * Form state of a dialog that stays mounted while closed. Every time `target` changes to a
 * non-null value (= the dialog opens) the form starts again with `initial()`.
 * Change `resetKey` to also restart when late data (e.g. the default account) arrives.
 */
export function useDialogForm<T extends FieldValues>(
  schema: z.ZodType<T, T>,
  target: unknown,
  initial: () => T,
  resetKey?: unknown,
): UseFormReturn<T> {
  const form = useForm<T>({
    resolver: zodResolver(schema),
    defaultValues: initial() as DefaultValues<T>,
  });
  const restart = useEffectEvent(() => form.reset(initial()));
  // Layout effect: the new values must be in place before the dialog content mounts and focuses
  // its first field (focused number inputs ignore outside changes).
  useLayoutEffect(() => {
    if (target !== null) restart();
  }, [target, resetKey]);
  return form;
}
