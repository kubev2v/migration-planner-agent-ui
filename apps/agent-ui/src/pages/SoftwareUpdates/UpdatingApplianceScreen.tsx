import { css } from "@emotion/css";
import {
  Bullseye,
  EmptyState,
  EmptyStateBody,
  EmptyStateVariant,
  PageSection,
  Spinner,
} from "@patternfly/react-core";
import { SyncAltIcon } from "@patternfly/react-icons";
import type React from "react";

const updatingBullseyeStyle = css`
  min-height: 60vh;
`;

export interface UpdatingApplianceScreenProps {
  targetVersionLabel: string;
}

export const UpdatingApplianceScreen: React.FC<
  UpdatingApplianceScreenProps
> = ({ targetVersionLabel }) => (
  <PageSection hasBodyWrapper={false} isFilled>
    <Bullseye className={updatingBullseyeStyle}>
      <EmptyState
        headingLevel="h1"
        titleText="Updating appliance"
        icon={SyncAltIcon}
        variant={EmptyStateVariant.lg}
      >
        <EmptyStateBody>
          The appliance is restarting to apply version {targetVersionLabel}.
          Your reports will still be here when it is done. This page will
          refresh automatically.
        </EmptyStateBody>
        <Spinner size="lg" aria-label="Waiting for appliance restart" />
      </EmptyState>
    </Bullseye>
  </PageSection>
);

UpdatingApplianceScreen.displayName = "UpdatingApplianceScreen";
