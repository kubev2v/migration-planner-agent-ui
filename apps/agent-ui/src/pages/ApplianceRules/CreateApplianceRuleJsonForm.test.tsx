import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { CreateApplianceRuleJsonForm } from "./CreateApplianceRuleJsonForm";

const validRuleJson = JSON.stringify(
  {
    name: "Palo Alto VM-Series",
    category: "Firewall / NGFW",
    vendor: "Palo Alto Networks",
    osv_verdict: "unknown",
    max_confidence: "high",
    min_matched: 1,
    conditions: [
      {
        name: "vapp_product",
        expression: "Name ~ /(?i)PA-VM/",
      },
    ],
  },
  null,
  2,
);

const invalidRuleJson = JSON.stringify(
  {
    name: "",
    category: "",
    vendor: "",
    osv_verdict: "unknown",
    max_confidence: "",
    min_matched: 1,
    conditions: [{ name: "vapp_product", expression: "" }],
  },
  null,
  2,
);

function renderForm(initialJson: string, onSubmit = vi.fn()) {
  render(
    <CreateApplianceRuleJsonForm
      initialJson={initialJson}
      isHelpOpen={false}
      isLoading={false}
      onCancel={vi.fn()}
      onHelpToggle={vi.fn()}
      onSubmit={onSubmit}
    />,
  );
  return onSubmit;
}

test("submits a valid JSON rule", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn().mockResolvedValue(undefined);

  renderForm(validRuleJson, onSubmit);

  await user.click(screen.getByRole("button", { name: "Create rule" }));

  expect(onSubmit).toHaveBeenCalledWith(validRuleJson);
});

test("Yup rejects a rule with missing required fields and condition value", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn().mockResolvedValue(undefined);

  renderForm(invalidRuleJson, onSubmit);

  await user.click(screen.getByRole("button", { name: "Create rule" }));

  const errors = await screen.findByText(
    /name: Enter a value for this required field\./,
  );
  expect(errors).toHaveTextContent(
    "category: Enter a value for this required field.",
  );
  expect(errors).toHaveTextContent(
    "vendor: Enter a value for this required field.",
  );
  expect(errors).toHaveTextContent("confidence: Select a confidence level.");
  expect(errors).toHaveTextContent(
    "conditions[0]: Enter a value or remove this rule condition.",
  );
  expect(onSubmit).not.toHaveBeenCalled();
});
