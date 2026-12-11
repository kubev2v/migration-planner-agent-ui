import { useCallback, useMemo } from "react";
import { isCollectorInProgress } from "../../common/collectorStatus";
import {
  canStartConnectedInPlaceUpgrade,
  getInstalledApplianceVersion,
  getLatestAvailableVersion,
  isImageUpgradeTransferInProgress,
  isInPlaceUpdateSupported,
  isUpdateAvailableForConnectedAppliance,
} from "../../common/imageUpgradeUtils";
import { useAgentStatus } from "../../common/useAgentStatus";
import {
  useGetCollectorStatusQuery,
  useGetInspectorStatusQuery,
  usePostImageUpgradeMutation,
} from "../../store/api/lifecycleEndpoints";
import { getSdkErrorMessage } from "../../store/baseQuery";
import { useAppSelector } from "../../store/hooks";
import { selectIsCollecting } from "../../store/slices/collectionLifecycleSlice";
import {
  notifyImageUpgradePendingChanged,
  writeImageUpgradePending,
} from "./imageUpgradeSession";
import { useImageUpgradePending } from "./useImageUpgradePending";

const CONNECTED_UPGRADE_FAILED =
  "The update could not be started. Try again in a few minutes.";

export interface UseApplianceUpdateResult {
  currentVersion: string;
  availableVersion: string | null;
  updateAvailable: boolean;
  inPlaceUpdateSupported: boolean;
  canStartUpdate: boolean;
  updateBlockedByWorkload: boolean;
  isUpdateInProgress: boolean;
  isStartingUpdate: boolean;
  startConnectedUpdate: () => Promise<void>;
}

/**
 * Connected appliance image upgrade: availability from agent status, workload
 * guards, and POST /image-upgrades (no body) followed by the shared restart gate.
 */
export function useApplianceUpdate(): UseApplianceUpdateResult {
  const { agentStatus } = useAgentStatus();
  const imageUpgradeStatus = agentStatus?.imageUpgradeStatus;
  const pending = useImageUpgradePending();

  const isCollecting = useAppSelector(selectIsCollecting);
  const { data: collectorStatus } = useGetCollectorStatusQuery();
  const { data: inspectorStatus } = useGetInspectorStatusQuery(undefined);

  const [postImageUpgrade, { isLoading: isStartingUpdate }] =
    usePostImageUpgradeMutation();

  const currentVersion = getInstalledApplianceVersion(imageUpgradeStatus);
  const availableVersion = getLatestAvailableVersion(imageUpgradeStatus);
  const updateAvailable = isUpdateAvailableForConnectedAppliance(agentStatus);
  const inPlaceUpdateSupported = isInPlaceUpdateSupported(imageUpgradeStatus);

  const updateBlockedByWorkload = useMemo(
    () =>
      isCollecting ||
      isCollectorInProgress(collectorStatus?.status) ||
      inspectorStatus?.state === "running",
    [collectorStatus?.status, inspectorStatus?.state, isCollecting],
  );

  const isUpdateInProgress =
    Boolean(pending) || isImageUpgradeTransferInProgress(imageUpgradeStatus);

  const canStartUpdate =
    canStartConnectedInPlaceUpgrade(imageUpgradeStatus) &&
    !updateBlockedByWorkload &&
    !isUpdateInProgress &&
    !isStartingUpdate;

  const startConnectedUpdate = useCallback(async () => {
    if (!availableVersion) {
      return;
    }
    try {
      await postImageUpgrade(undefined).unwrap();
      writeImageUpgradePending({
        previousVersion: currentVersion === "—" ? "0.0.0" : currentVersion,
        targetVersion: availableVersion,
        startedAt: Date.now(),
        successPath: "/report/software-updates",
      });
      notifyImageUpgradePendingChanged();
    } catch (err) {
      throw new Error(getSdkErrorMessage(err, CONNECTED_UPGRADE_FAILED));
    }
  }, [availableVersion, currentVersion, postImageUpgrade]);

  return {
    currentVersion,
    availableVersion,
    updateAvailable,
    inPlaceUpdateSupported,
    canStartUpdate,
    updateBlockedByWorkload,
    isUpdateInProgress,
    isStartingUpdate,
    startConnectedUpdate,
  };
}
