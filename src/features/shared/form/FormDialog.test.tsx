import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { idSchema, optionalText, positiveCentsSchema } from "@/lib/validation/common";
import { renderWithProviders } from "@/test/render";
import { MoneyField, SelectField, TextField } from "./fields";
import { FormDialog } from "./FormDialog";
import { EMPTY_NUMBER, useDialogForm } from "./useDialogForm";

const schema = z.object({
  account: idSchema,
  amount: positiveCentsSchema,
  note: optionalText(20),
});
type Values = z.input<typeof schema>;
const ACCOUNT: string = "7b1c1c0e-7d0b-4a55-9a51-0d6a5e1f2a33";

function Demo({
  target,
  onSubmit,
}: {
  target: Values | "new" | null;
  onSubmit: (v: Values) => Promise<void>;
}) {
  const form = useDialogForm<Values>(schema, target, () =>
    target && target !== "new" ? target : { account: "", amount: EMPTY_NUMBER, note: "" },
  );
  return (
    <FormDialog
      open={target !== null}
      onClose={() => undefined}
      form={form}
      onSubmit={onSubmit}
      title="Demo"
      submitLabel="Go"
    >
      <SelectField
        control={form.control}
        name="account"
        label="Account"
        required
        options={[{ value: ACCOUNT, label: "Giro" }]}
      />
      <MoneyField control={form.control} name="amount" label="Amount" required autoFocus />
      <TextField control={form.control} name="note" label="Note" />
    </FormDialog>
  );
}

describe("FormDialog", () => {
  it("moves the focus to the first invalid field, even if it is a select", async () => {
    const onSubmit = vi.fn();
    renderWithProviders(<Demo target="new" onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole("button", { name: "Go" }));
    const select = screen.getByRole("combobox", { name: /Account/ });
    await waitFor(() => expect(select).toHaveFocus());
    expect(select).toBeInvalid();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("starts with fresh values every time it opens", async () => {
    const { rerender } = renderWithProviders(<Demo target="new" onSubmit={vi.fn()} />);
    await userEvent.type(screen.getByLabelText("Note"), "draft");
    rerender(<Demo target={null} onSubmit={vi.fn()} />);
    rerender(
      <Demo target={{ account: ACCOUNT, amount: 1234, note: "saved" }} onSubmit={vi.fn()} />,
    );
    expect(screen.getByLabelText("Note")).toHaveValue("saved");
    expect(screen.getByLabelText(/Amount/)).toHaveValue("12,34");
  });

  it("submits validated values and blocks a second submit until saved", async () => {
    let finish = () => {};
    const onSubmit = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    renderWithProviders(
      <Demo target={{ account: ACCOUNT, amount: 500, note: "" }} onSubmit={onSubmit} />,
    );
    const go = screen.getByRole("button", { name: "Go" });
    await userEvent.click(go);
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
    expect(onSubmit).toHaveBeenCalledWith(
      { account: ACCOUNT, amount: 500, note: null },
      expect.anything(),
    );
    await userEvent.click(go);
    expect(onSubmit).toHaveBeenCalledOnce();
    finish();
    await waitFor(() => expect(screen.getByRole("button", { name: "Abbrechen" })).toBeEnabled());
  });
});
