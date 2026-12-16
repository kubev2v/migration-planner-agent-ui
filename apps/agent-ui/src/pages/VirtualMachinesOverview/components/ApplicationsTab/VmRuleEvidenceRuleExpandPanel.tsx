import { css } from "@emotion/css";
import { Button, Content, Label, Title, Tooltip } from "@patternfly/react-core";
import { AngleDownIcon } from "@patternfly/react-icons";
import { Table, Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table";
import type React from "react";
import { ApplianceConfidenceHelpPopover } from "./ApplianceConfidenceHelpPopover";
import type { VmRuleEvidenceRule } from "./appliancesApi";
import { getApplianceConfidenceDisplay } from "./applicationDisplay";
import { detectionTableConfidenceHeaderStyle } from "./detectionResultsTableStyles";
import {
  formatRuleEvidenceCollectedValue,
  formatVmRuleEvidenceResultSummary,
  getRuleEvidenceConditionResultLabel,
  getRuleEvidenceConditionResultLabelColor,
  getVmRuleEvidenceRuleKindLabel,
} from "./ruleEvidenceDisplay";

const expandPanelStyle = css`
  padding: var(--pf-t--global--spacer--md) var(--pf-t--global--spacer--lg);
`;

const resultSummaryStyle = css`
  margin: 0 0 var(--pf-t--global--spacer--md);
  color: var(--pf-t--global--text--color--subtle);
  font-size: var(--pf-t--global--font--size--body--default);
`;

const ruleExpandHeaderStyle = css`
  margin-bottom: var(--pf-t--global--spacer--md);
`;

const ruleExpandTitleRowStyle = css`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--pf-t--global--spacer--sm);
`;

const ruleExpandTitleStyle = css`
  display: flex;
  align-items: center;
  gap: var(--pf-t--global--spacer--xs);
  min-width: 0;
`;

const ruleExpandMetaStyle = css`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--pf-t--global--spacer--md);
  color: var(--pf-t--global--text--color--regular);
  font-size: var(--pf-t--global--font--size--body--default);
  white-space: nowrap;
`;

const collectedValueCellStyle = css`
  max-width: 14rem;
`;

const collectedValueTextStyle = css`
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const resultCellStyle = css`
  width: 1%;
  white-space: nowrap;
`;

const conditionsTableStyle = css`
  margin-top: var(--pf-t--global--spacer--sm);
`;

function CollectedValueCell({ value }: { value: string }) {
  if (value === "—" || value === "Not collected") {
    return value;
  }
  return (
    <Tooltip content={value}>
      <span className={collectedValueTextStyle}>{value}</span>
    </Tooltip>
  );
}

function VmRuleEvidenceConditionsTable({ rule }: { rule: VmRuleEvidenceRule }) {
  const conditions = rule.conditions ?? [];
  if (conditions.length === 0) {
    return null;
  }

  return (
    <Table
      aria-label={`Conditions for ${rule.name}`}
      variant="compact"
      className={conditionsTableStyle}
    >
      <Thead>
        <Tr>
          <Th>Condition</Th>
          <Th>Collected value</Th>
          <Th>Result</Th>
        </Tr>
      </Thead>
      <Tbody>
        {conditions.map((condition) => {
          const collected = formatRuleEvidenceCollectedValue(
            condition.collectedValue,
            condition.result,
          );
          return (
            <Tr key={`${rule.ruleId}-${condition.name}`}>
              <Td dataLabel="Condition">{condition.description}</Td>
              <Td
                dataLabel="Collected value"
                className={collectedValueCellStyle}
              >
                <CollectedValueCell value={collected} />
              </Td>
              <Td dataLabel="Result" className={resultCellStyle}>
                <Label
                  isCompact
                  color={getRuleEvidenceConditionResultLabelColor(
                    condition.result,
                  )}
                >
                  {getRuleEvidenceConditionResultLabel(condition.result)}
                </Label>
              </Td>
            </Tr>
          );
        })}
      </Tbody>
    </Table>
  );
}

interface VmRuleEvidenceRuleExpandPanelProps {
  rule: VmRuleEvidenceRule;
  /** When set, shows the collapsible rule header used in the matched-appliance drawer. */
  onCollapse?: () => void;
  showApplianceRuleHeader?: boolean;
}

export const VmRuleEvidenceRuleExpandPanel: React.FC<
  VmRuleEvidenceRuleExpandPanelProps
> = ({ rule, onCollapse, showApplianceRuleHeader = false }) => {
  const resultSummary = formatVmRuleEvidenceResultSummary(rule);
  const conditionsMatched =
    rule.matchedConditions !== undefined && rule.totalConditions !== undefined
      ? `${rule.matchedConditions} of ${rule.totalConditions}`
      : null;
  const confidenceDisplay =
    rule.confidence !== undefined
      ? getApplianceConfidenceDisplay({ confidence: rule.confidence })
      : null;

  return (
    <div className={expandPanelStyle}>
      {showApplianceRuleHeader ? (
        <header className={ruleExpandHeaderStyle}>
          <div className={ruleExpandTitleRowStyle}>
            <div className={ruleExpandTitleStyle}>
              {onCollapse ? (
                <Button
                  variant="plain"
                  aria-label={`Collapse ${rule.name}`}
                  onClick={onCollapse}
                  className="pf-v6-u-p-0"
                >
                  <AngleDownIcon />
                </Button>
              ) : null}
              <Title headingLevel="h3" size="md">
                {rule.name}
              </Title>
            </div>
            <div className={ruleExpandMetaStyle}>
              {confidenceDisplay ? (
                <span className={detectionTableConfidenceHeaderStyle}>
                  {confidenceDisplay}
                  <ApplianceConfidenceHelpPopover inline />
                </span>
              ) : null}
              {conditionsMatched ? <span>{conditionsMatched}</span> : null}
            </div>
          </div>
          <Label
            isCompact
            color={rule.kind === "custom" ? "blue" : "grey"}
            className="pf-v6-u-mt-xs"
          >
            {getVmRuleEvidenceRuleKindLabel(rule.kind)}
          </Label>
        </header>
      ) : null}

      {resultSummary ? (
        <Content component="p" className={resultSummaryStyle}>
          {resultSummary}
        </Content>
      ) : null}

      <VmRuleEvidenceConditionsTable rule={rule} />
    </div>
  );
};

VmRuleEvidenceRuleExpandPanel.displayName = "VmRuleEvidenceRuleExpandPanel";
