import { css } from "@emotion/css";
import {
  Content,
  DrawerActions,
  DrawerCloseButton,
  DrawerHead,
  DrawerPanelBody,
  Stack,
  StackItem,
  Title,
} from "@patternfly/react-core";
import type React from "react";

const helpSectionBodyStyle = css`
  margin-top: var(--pf-t--global--spacer--xs);
`;

const subtleHelpTextStyle = css`
  color: var(--pf-t--global--text--color--subtle);
`;

interface ApplianceRuleJsonHelpPanelProps {
  onClose: () => void;
}

const HELP_SECTIONS: { title: string; body: React.ReactNode }[] = [
  {
    title: "name",
    body: "Appliance product name shown when the rule matches (required, non-blank string).",
  },
  {
    title: "vendor",
    body: "Vendor of the appliance product (required).",
  },
  {
    title: "category",
    body: "Functional category for migration planning, for example Firewall / NGFW (required).",
  },
  {
    title: "osv_verdict",
    body: (
      <>
        Migration readiness cap: <code>blocked</code>, <code>conditional</code>,{" "}
        <code>supported</code>, or <code>unknown</code>.
      </>
    ),
  },
  {
    title: "max_confidence",
    body: (
      <>
        Highest confidence the rule may assign: <code>low</code>,{" "}
        <code>medium</code>, or <code>high</code>.
      </>
    ),
  },
  {
    title: "min_matched",
    body: "Integer from 1 through the number of conditions. At least this many conditions must match before the rule fires.",
  },
  {
    title: "conditions",
    body: (
      <>
        Non-empty array. Each item needs a <code>name</code> from the supported
        condition vocabulary (for example <code>vapp_product</code>,{" "}
        <code>annotation</code>, <code>name</code>, <code>guest_id</code>,{" "}
        <code>os_tools</code>) and either an <code>expression</code> (filter
        DSL) or a <code>function</code> payload such as{" "}
        <code>disk_geometry</code>.
      </>
    ),
  },
];

export const ApplianceRuleJsonHelpPanel: React.FC<
  ApplianceRuleJsonHelpPanelProps
> = ({ onClose }) => (
  <>
    <DrawerHead>
      <Title headingLevel="h2" size="xl">
        JSON rule help
      </Title>
      <DrawerActions>
        <DrawerCloseButton onClick={onClose} />
      </DrawerActions>
    </DrawerHead>
    <DrawerPanelBody>
      <Stack hasGutter>
        <StackItem>
          <Content component="p">
            Enter a rule as JSON matching the appliance rules API. All top-level
            fields below are required unless noted.
          </Content>
        </StackItem>
        {HELP_SECTIONS.map((section) => (
          <StackItem key={section.title}>
            <Title headingLevel="h3" size="md">
              <code>{section.title}</code>
            </Title>
            <Content component="p" className={helpSectionBodyStyle}>
              {section.body}
            </Content>
          </StackItem>
        ))}
        <StackItem>
          <Content component="p" className={subtleHelpTextStyle}>
            Text matching is case-insensitive when you use{" "}
            <code>~ /(?i)pattern/</code> (not a trailing <code>/i</code>).
            Condition names determine how strongly a match contributes to
            confidence.
          </Content>
        </StackItem>
      </Stack>
    </DrawerPanelBody>
  </>
);

ApplianceRuleJsonHelpPanel.displayName = "ApplianceRuleJsonHelpPanel";
