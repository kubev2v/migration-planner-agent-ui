import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";
import { GuestOsRuleConditionSelect } from "./GuestOsRuleConditionSelect";

function TestWrapper({ defaultValue = "" }: { defaultValue?: string }) {
  const methods = useForm({
    defaultValues: { guestOs: defaultValue },
  });
  return (
    <FormProvider {...methods}>
      <GuestOsRuleConditionSelect
        id="guest-os"
        label="Guest operating system"
        name="guestOs"
        isRequired
        options={[
          { value: "", label: "Select guest operating system" },
          { value: "Other (64-bit)", label: "Other (64-bit)" },
          { value: "Ubuntu Linux (64-bit)", label: "Ubuntu Linux (64-bit)" },
        ]}
      />
    </FormProvider>
  );
}

describe("GuestOsRuleConditionSelect", () => {
  it("opens the menu and selects a guest operating system", async () => {
    const user = userEvent.setup();
    render(<TestWrapper />);

    await user.click(
      screen.getByRole("button", { name: "Guest operating system" }),
    );
    await user.click(
      screen.getByRole("option", { name: "Ubuntu Linux (64-bit)" }),
    );

    expect(
      screen.getByRole("button", { name: "Guest operating system" }),
    ).toHaveTextContent("Ubuntu Linux (64-bit)");
  });
});
