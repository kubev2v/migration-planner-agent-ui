import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";

vi.mock("../../store/api/vmsEndpoints", () => ({
  useGetVMFilterOptionsQuery: () => ({ data: undefined }),
}));

import type { ApplianceRuleRequest } from "../VirtualMachinesOverview/components/ApplicationsTab/applianceRulesApi";
import { CreateApplianceRuleForm } from "./CreateApplianceRuleForm";

const validRequest: ApplianceRuleRequest = {
  name: "Palo Alto VM-Series NGFW",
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
};

const emptyRequest: ApplianceRuleRequest = {
  name: "",
  category: "",
  vendor: "",
  osv_verdict: "unknown",
  max_confidence: "high",
  min_matched: 1,
  conditions: [{ name: "vapp_product", expression: "" }],
};

function renderForm(
  initialRequest: ApplianceRuleRequest = validRequest,
  onSubmit = vi.fn().mockResolvedValue(undefined),
) {
  render(
    <CreateApplianceRuleForm
      initialRequest={initialRequest}
      isLoading={false}
      onCancel={vi.fn()}
      onSubmit={onSubmit}
    />,
  );
  return onSubmit;
}

test("submits a rule assembled from the form values", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn().mockResolvedValue(undefined);

  renderForm(validRequest, onSubmit);

  await user.click(screen.getByRole("button", { name: "Create rule" }));

  expect(onSubmit).toHaveBeenCalledWith(validRequest);
});

test("submits numeric conditions using numeric filter expressions", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn().mockResolvedValue(undefined);

  renderForm(validRequest, onSubmit);

  await user.selectOptions(screen.getByLabelText(/^Field/), "nic_count");
  await user.type(screen.getByLabelText(/^Value/), "2");
  await user.click(screen.getByRole("button", { name: "Create rule" }));

  expect(onSubmit).toHaveBeenCalledWith({
    ...validRequest,
    conditions: [{ name: "nic_count", expression: "NICCount = 2" }],
  });
});

test("Yup rejects missing required values and empty condition values", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn().mockResolvedValue(undefined);

  renderForm(emptyRequest, onSubmit);

  await user.click(screen.getByRole("button", { name: "Create rule" }));

  expect(
    await screen.findByText("Enter a value or remove this rule condition."),
  ).toBeInTheDocument();
  expect(
    screen.getAllByText("Enter a value for this required field."),
  ).toHaveLength(3);
  expect(onSubmit).not.toHaveBeenCalled();
});

test("submits the selected migration readiness as osv_verdict", async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn().mockResolvedValue(undefined);

  renderForm(validRequest, onSubmit);

  await user.selectOptions(
    screen.getByLabelText(/Migration readiness/),
    "blocked",
  );
  await user.click(screen.getByRole("button", { name: "Create rule" }));

  expect(onSubmit).toHaveBeenCalledWith({
    ...validRequest,
    osv_verdict: "blocked",
  });
});

test("keeps non-exact guest OS operators editable with a text value", () => {
  renderForm({
    ...validRequest,
    conditions: [{ name: "os_tools", expression: "os_tools ~ /(?i)photon/" }],
  });

  expect(screen.getByLabelText(/^Operator/)).toBeEnabled();
  expect(screen.getByLabelText(/^Operator/)).toHaveValue("contains");
  expect(screen.getByLabelText(/^Value/)).toHaveValue("photon");
  expect(
    screen.queryByRole("button", { name: "Guest operating system" }),
  ).not.toBeInTheDocument();
});

test("adds another rule condition", async () => {
  const user = userEvent.setup();

  renderForm();

  await user.click(screen.getByRole("button", { name: "Add rule condition" }));

  expect(screen.getAllByLabelText(/^Field/)).toHaveLength(2);
  expect(screen.getAllByLabelText(/^Value/)).toHaveLength(2);
});
