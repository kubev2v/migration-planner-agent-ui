import { Content, Stack, StackItem } from "@patternfly/react-core";
import type React from "react";
import {
  getInstalledApplianceVersion,
  getLatestAvailableVersion,
} from "../../common/imageUpgradeUtils";
import { useAgentStatus } from "../../common/useAgentStatus";

export const ConnectedSoftwareUpdatesView: React.FC = () => {
  const { agentStatus } = useAgentStatus();
  const imageUpgradeStatus = agentStatus?.imageUpgradeStatus;
  const currentVersion = getInstalledApplianceVersion(imageUpgradeStatus);
  const latestVersion = getLatestAvailableVersion(imageUpgradeStatus);

  return (
    <Stack hasGutter>
      <StackItem>
        <Content component="p">
          This appliance is sharing with Red Hat and can receive update
          notifications when a newer version is published. Install updates from
          this page when an update is available.
        </Content>
      </StackItem>
      <StackItem>
        <Content component="p">
          <strong>Current appliance version:</strong> {currentVersion}
        </Content>
      </StackItem>
      {latestVersion ? (
        <StackItem>
          <Content component="p">
            <strong>Update available:</strong> version {latestVersion}
          </Content>
        </StackItem>
      ) : (
        <StackItem>
          <Content component="p">Your appliance is up to date.</Content>
        </StackItem>
      )}
    </Stack>
  );
};

ConnectedSoftwareUpdatesView.displayName = "ConnectedSoftwareUpdatesView";
