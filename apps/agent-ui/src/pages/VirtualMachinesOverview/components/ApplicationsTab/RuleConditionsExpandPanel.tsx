import { css } from "@emotion/css";
import { Content, Stack, StackItem, Title } from "@patternfly/react-core";
import type React from "react";
import {
  formatConditionHumanSummary,
  formatRuleMatchRequirement,
} from "./applianceRuleDisplay";
import type { ApplianceRule } from "./applianceRulesApi";

const expandPanelStyle = css`
  padding: var(--pf-t--global--spacer--md) var(--pf-t--global--spacer--lg)
    var(--pf-t--global--spacer--md) var(--pf-t--global--spacer--2xl);
`;

const conditionListStyle = css`
  margin: var(--pf-t--global--spacer--sm) 0 0;
`;

const conditionLineStyle = css`
  margin: var(--pf-t--global--spacer--sm) 0 0;

  &:first-child {
    margin-top: 0;
  }
`;

const matchRequirementStyle = css`
  margin: var(--pf-t--global--spacer--md) 0 0;
  font-weight: var(--pf-t--global--font--weight--body--bold);
`;

interface RuleConditionsExpandPanelProps {
  rule: ApplianceRule;
}

export const RuleConditionsExpandPanel: React.FC<
  RuleConditionsExpandPanelProps
> = ({ rule }) => (
  <div className={expandPanelStyle}>
    <Title headingLevel="h4" size="md">
      Condition
    </Title>
    <div className={conditionListStyle}>
      <Stack hasGutter>
        {rule.conditions.map((condition) => (
          <StackItem
            key={`${condition.name}-${condition.expression ?? condition.function?.name ?? "condition"}`}
          >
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
  </div>
);

RuleConditionsExpandPanel.displayName = "RuleConditionsExpandPanel";
