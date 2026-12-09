import type React from "react";
import { useState } from "react";
import { ApplianceUpdateAvailableAlert } from "../../common/components/ApplianceUpdateAvailableAlert";
import {
  dismissOverviewUpdateAlertForVersion,
  readOverviewUpdateAlertDismissedVersion,
} from "../../common/components/updateAvailableAlertSession";
import {
  canStartConnectedInPlaceUpgrade,
  getInstalledApplianceVersion,
  getLatestAvailableVersion,
  isImageUpgradeTransferInProgress,
  isUpdateAvailableForConnectedAppliance,
} from "../../common/imageUpgradeUtils";
import { useAgentStatus } from "../../common/useAgentStatus";
import { useImageUpgradePending } from "../SoftwareUpdates/useImageUpgradePending";

export const OverviewUpdateAvailableAlert: React.FC = () => {
  const { agentStatus } = useAgentStatus();
  const pending = useImageUpgradePending();
  const imageUpgradeStatus = agentStatus?.imageUpgradeStatus;

  const availableVersion = getLatestAvailableVersion(imageUpgradeStatus);
  const currentVersion = getInstalledApplianceVersion(imageUpgradeStatus);

  const [dismissedVersion, setDismissedVersion] = useState<string | null>(() =>
    readOverviewUpdateAlertDismissedVersion(),
  );

  if (!isUpdateAvailableForConnectedAppliance(agentStatus)) {
    return null;
  }
  if (!availableVersion) {
    return null;
  }
  if (pending || isImageUpgradeTransferInProgress(imageUpgradeStatus)) {
    return null;
  }
  if (dismissedVersion === availableVersion) {
    return null;
  }

  return (
    <ApplianceUpdateAvailableAlert
      placement="overview"
      availableVersion={availableVersion}
      currentVersion={currentVersion}
      showUpdateApplianceAction={canStartConnectedInPlaceUpgrade(
        imageUpgradeStatus,
      )}
      onDismiss={() => {
        dismissOverviewUpdateAlertForVersion(availableVersion);
        setDismissedVersion(availableVersion);
      }}
    />
  );
};

OverviewUpdateAvailableAlert.displayName = "OverviewUpdateAvailableAlert";
