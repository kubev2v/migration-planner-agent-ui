import { PageSection, Stack, StackItem } from "@patternfly/react-core";
import type React from "react";
import { useEffect } from "react";
import { useAgentStatus } from "../../common/useAgentStatus";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import {
  clearImageUpgradeFailed,
  selectShowImageUpgradeFailedAlert,
} from "../../store/slices/imageUpgradeSlice";
import { ConnectedSoftwareUpdatesView } from "./ConnectedSoftwareUpdatesView";
import { DisconnectedSoftwareUpdatesView } from "./DisconnectedSoftwareUpdatesView";
import { SoftwareUpdatesHeader } from "./SoftwareUpdatesHeader";

export const SoftwareUpdatesPage: React.FC = () => {
  const { isDataShared } = useAgentStatus();
  const dispatch = useAppDispatch();
  const showFailedFromRestart = useAppSelector(
    selectShowImageUpgradeFailedAlert,
  );

  useEffect(() => {
    document.title = "Software updates | Migration Advisor";
  }, []);

  useEffect(() => {
    if (showFailedFromRestart) {
      dispatch(clearImageUpgradeFailed());
    }
  }, [dispatch, showFailedFromRestart]);

  return (
    <PageSection hasBodyWrapper={false} isFilled>
      <Stack hasGutter>
        <StackItem>
          <SoftwareUpdatesHeader />
        </StackItem>
        <StackItem>
          {isDataShared ? (
            <ConnectedSoftwareUpdatesView />
          ) : (
            <DisconnectedSoftwareUpdatesView
              initialRestartFailure={showFailedFromRestart}
            />
          )}
        </StackItem>
      </Stack>
    </PageSection>
  );
};

SoftwareUpdatesPage.displayName = "SoftwareUpdatesPage";
