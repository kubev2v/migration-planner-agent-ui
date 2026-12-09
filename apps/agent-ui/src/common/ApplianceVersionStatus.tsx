import { Flex, FlexItem, Icon } from "@patternfly/react-core";
import { BellIcon } from "@patternfly/react-icons";
import type React from "react";
import { Link } from "react-router-dom";
import {
  getInstalledApplianceVersion,
  isUpdateAvailableForConnectedAppliance,
} from "./imageUpgradeUtils";
import { useAgentStatus } from "./useAgentStatus";

export const ApplianceVersionStatus: React.FC = () => {
  const { agentStatus } = useAgentStatus();
  const currentVersion = getInstalledApplianceVersion(
    agentStatus?.imageUpgradeStatus,
  );
  const updateAvailable = isUpdateAvailableForConnectedAppliance(agentStatus);

  return (
    <Flex
      columnGap={{ default: "columnGapSm" }}
      alignItems={{ default: "alignItemsCenter" }}
      flexWrap={{ default: "wrap" }}
    >
      <FlexItem>
        Appliance version: <strong>{currentVersion}</strong>
      </FlexItem>
      {updateAvailable ? (
        <FlexItem>
          <Flex
            columnGap={{ default: "columnGapXs" }}
            alignItems={{ default: "alignItemsCenter" }}
          >
            <FlexItem>
              <Icon status="info">
                <BellIcon />
              </Icon>
            </FlexItem>
            <FlexItem>
              <Link to="/report/software-updates">Update available</Link>
            </FlexItem>
          </Flex>
        </FlexItem>
      ) : null}
    </Flex>
  );
};

ApplianceVersionStatus.displayName = "ApplianceVersionStatus";
