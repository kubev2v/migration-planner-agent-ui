import { css } from "@emotion/css";
import { Content, Stack, StackItem, Title } from "@patternfly/react-core";
import type React from "react";
import {
  formatConditionHumanSummary,
  formatRuleMatchRequirement,
} from "./applianceRuleDisplay";
import type { ApplianceRule } from "./applianceRulesApi";

const conditionStackStyle = css`
  padding-left: var(--pf-t--global--spacer--2xl);
  padding-top: var(--pf-t--global--spacer--sm);
  padding-bottom: var(--pf-t--global--spacer--sm);
`;

const conditionLineStyle = css`
  margin: var(--pf-t--global--spacer--xs) 0 0;
`;

const matchRequirementStyle = css`
  margin: var(--pf-t--global--spacer--md) 0 0;
  color: var(--pf-t--global--text--color--subtle);
  font-size: var(--pf-t--global--font--size--body--sm);
`;

interface RuleConditionsExpandPanelProps {
  rule: ApplianceRule;
}

export const RuleConditionsExpandPanel: React.FC<
  RuleConditionsExpandPanelProps
> = ({ rule }) => (
  <div className={conditionStackStyle}>
    <Stack hasGutter>
      {rule.conditions.map((condition) => (
        <StackItem
          key={`${condition.name}-${condition.expression ?? condition.function?.name ?? "condition"}`}
        >
          <Title headingLevel="h4" size="md">
            Condition
          </Title>
          <Content component="p" className={conditionLineStyle}>
            {formatConditionHumanSummary(condition)}
          </Content>
        </StackItem>
      ))}
      <StackItem>
        <Content component="p" className={matchRequirementStyle}>
          {formatRuleMatchRequirement(rule)}
        </Content>
      </StackItem>
    </Stack>
  </div>
);

RuleConditionsExpandPanel.displayName = "RuleConditionsExpandPanel";
