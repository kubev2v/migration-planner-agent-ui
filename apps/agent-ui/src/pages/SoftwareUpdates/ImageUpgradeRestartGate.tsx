import type React from "react";
import { useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  didImageUpgradeApply,
  didImageUpgradeFail,
  getUpdatingApplianceVersionLabel,
} from "../../common/imageUpgradeUtils";
import { useGetAgentStatusQuery } from "../../store/api/lifecycleEndpoints";
import { useAppDispatch } from "../../store/hooks";
import {
  imageUpgradeFailed,
  imageUpgradeSucceeded,
} from "../../store/slices/imageUpgradeSlice";
import {
  clearImageUpgradePending,
  type ImageUpgradePendingSession,
  notifyImageUpgradePendingChanged,
} from "./imageUpgradeSession";
import { UpdatingApplianceScreen } from "./UpdatingApplianceScreen";

const POLL_INTERVAL_MS = 3000;

export interface ImageUpgradeRestartGateProps {
  pending: ImageUpgradePendingSession;
}

/**
 * Full-screen gate shown while the appliance restarts after a disconnected image
 * upload. Polls agent status until the backend returns and the host reports the
 * upgrade result.
 */
export const ImageUpgradeRestartGate: React.FC<
  ImageUpgradeRestartGateProps
> = ({ pending }) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { data: agentStatus } = useGetAgentStatusQuery(undefined, {
    pollingInterval: POLL_INTERVAL_MS,
  });

  const finishSuccess = useCallback(
    (version: string) => {
      clearImageUpgradePending();
      notifyImageUpgradePendingChanged();
      dispatch(imageUpgradeSucceeded(version));
      navigate(pending.successPath ?? "/report/vms-overview", {
        replace: true,
      });
    },
    [dispatch, navigate, pending.successPath],
  );

  const finishFailure = useCallback(() => {
    clearImageUpgradePending();
    notifyImageUpgradePendingChanged();
    dispatch(imageUpgradeFailed());
    navigate("/report/software-updates", { replace: true });
  }, [dispatch, navigate]);

  useEffect(() => {
    if (!agentStatus) {
      return;
    }

    const { imageUpgradeStatus } = agentStatus;
    if (didImageUpgradeFail(imageUpgradeStatus)) {
      finishFailure();
      return;
    }
    if (didImageUpgradeApply(pending.previousVersion, imageUpgradeStatus)) {
      finishSuccess(imageUpgradeStatus.currentVersion);
    }
  }, [agentStatus, finishFailure, finishSuccess, pending.previousVersion]);

  const targetVersionLabel = getUpdatingApplianceVersionLabel(
    pending.targetVersion,
    agentStatus?.imageUpgradeStatus,
  );

  return (
    <UpdatingApplianceScreen
      targetVersionLabel={targetVersionLabel}
      variant={pending.successPath ? "connected" : "disconnected"}
    />
  );
};

ImageUpgradeRestartGate.displayName = "ImageUpgradeRestartGate";
