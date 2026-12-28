"use client";

import { useTranslation } from "react-i18next";
import { z } from "zod";
import { DateField } from "@/features/shared/form/fields";
import { FormDialog } from "@/features/shared/form/FormDialog";
import { useDialogForm } from "@/features/shared/form/useDialogForm";
import { todayIso } from "@/lib/utils/dates";
import { isoDateSchema } from "@/lib/validation/common";
import { endIfCancelledOn } from "../deadlines";
import { type ContractView, useContractMutations } from "../hooks";

const formSchema = z.object({ endDate: isoDateSchema });

/** Suggested end date: end of the current term, or the earliest possible end. */
function suggestedEnd({ info, contract }: ContractView): string {
  if (info?.kind === "open") return info.earliestEnd;
  if (info) return info.termEnd;
  return endIfCancelledOn(todayIso(), contract.notice_period_value, contract.notice_period_unit);
}

interface Props {
  view: ContractView | null;
  onClose: () => void;
}

/** Asks for the effective end date when a contract was cancelled. */
export function CancelContractDialog({ view, onClose }: Props) {
  const { t } = useTranslation();
  const { cancel } = useContractMutations();
  const form = useDialogForm(formSchema, view, () => ({ endDate: view ? suggestedEnd(view) : "" }));
  return (
    <FormDialog
      open={view !== null}
      onClose={onClose}
      form={form}
      onSubmit={async ({ endDate }) => {
        if (view) await cancel.mutateAsync({ contract: view.contract, endDate });
        onClose();
      }}
      title={t("contracts.cancelDialog.title")}
      description={t("contracts.cancelDialog.text", { name: view?.contract.name ?? "" })}
      submitLabel={t("contracts.cancelDialog.confirm")}
    >
      <DateField
        control={form.control}
        name="endDate"
        label={t("contracts.cancelDialog.endDate")}
        required
      />
    </FormDialog>
  );
}
