import { Button } from "@patternfly/react-core";
import { SyncAltIcon } from "@patternfly/react-icons";
import type React from "react";
import { useCredentialsModal } from "../../credentials/CredentialsModalController";
import { useCapability } from "../../credentials/useCapability";
import { useListCollectionsQuery } from "../../store/api/comparisonEndpoints";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import {
  openModal,
  selectIsCollecting,
} from "../../store/slices/collectionLifecycleSlice";

export const RunNewReportButton: React.FC = () => {
  const dispatch = useAppDispatch();
  const isCollecting = useAppSelector(selectIsCollecting);
  const { data: collections } = useListCollectionsQuery();
  const { shouldRequestCredentials, isPending } = useCapability("collector");
  const { openCredentialsModal } = useCredentialsModal();

  const latestCollection = collections?.[0];
  if (!latestCollection) return null;
  return (
    <Button
      variant="secondary"
      onClick={() => {
        if (shouldRequestCredentials) {
          openCredentialsModal(() => dispatch(openModal()));
        } else {
          dispatch(openModal());
        }
      }}
      icon={<SyncAltIcon />}
      isDisabled={isCollecting || isPending}
    >
      Run new report
    </Button>
  );
};

RunNewReportButton.displayName = "RunNewReportButton";
