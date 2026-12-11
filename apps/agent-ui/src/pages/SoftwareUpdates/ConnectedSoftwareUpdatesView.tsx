import {
  Alert,
  Card,
  CardBody,
  CardTitle,
  Content,
  Stack,
  StackItem,
} from "@patternfly/react-core";
import type React from "react";
import { useState } from "react";
import { ApplianceUpdateAvailableAlert } from "../../common/components/ApplianceUpdateAvailableAlert";
import { ConfirmApplianceUpdateModal } from "./ConfirmApplianceUpdateModal";
import { useApplianceUpdate } from "./useApplianceUpdate";

export const ConnectedSoftwareUpdatesView: React.FC = () => {
  const {
    currentVersion,
    availableVersion,
    updateAvailable,
    inPlaceUpdateSupported,
    canStartUpdate,
    updateBlockedByWorkload,
    isStartingUpdate,
    startConnectedUpdate,
  } = useApplianceUpdate();

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const handleConfirmUpdate = async (): Promise<void> => {
    setStartError(null);
    try {
      await startConnectedUpdate();
      setIsConfirmOpen(false);
    } catch (err) {
      setStartError(
        err instanceof Error ? err.message : "The update could not be started.",
      );
    }
  };

  return (
    <>
      <Stack hasGutter>
        <StackItem>
          <Content component="p">
            Current appliance version: <strong>{currentVersion}</strong>
          </Content>
        </StackItem>

        {updateAvailable && availableVersion ? (
          <>
            <StackItem>
              <ApplianceUpdateAvailableAlert
                placement="software-updates"
                availableVersion={availableVersion}
                currentVersion={currentVersion}
                showUpdateApplianceAction={inPlaceUpdateSupported}
                updateApplianceDisabled={!canStartUpdate}
                onUpdateAppliance={() => {
                  setStartError(null);
                  setIsConfirmOpen(true);
                }}
              />
            </StackItem>
            {!inPlaceUpdateSupported ? (
              <StackItem>
                <Alert
                  variant="warning"
                  isInline
                  title="In-place update not available"
                >
                  A newer version is published, but this appliance must be
                  redeployed from a new image before it can run that release.
                </Alert>
              </StackItem>
            ) : null}
            {updateBlockedByWorkload && inPlaceUpdateSupported ? (
              <StackItem>
                <Alert variant="info" isInline title="Update unavailable">
                  Wait until the current report collection or inspection
                  finishes before updating the appliance.
                </Alert>
              </StackItem>
            ) : null}
          </>
        ) : (
          <StackItem>
            <Card>
              <CardTitle>Appliance is up to date</CardTitle>
              <CardBody>
                This appliance is running the latest version, {currentVersion}.
              </CardBody>
            </Card>
          </StackItem>
        )}

        {startError ? (
          <StackItem>
            <Alert variant="danger" title="Update failed" isInline>
              {startError}
            </Alert>
          </StackItem>
        ) : null}
      </Stack>

      {availableVersion ? (
        <ConfirmApplianceUpdateModal
          isOpen={isConfirmOpen}
          currentVersion={currentVersion}
          availableVersion={availableVersion}
          isConfirming={isStartingUpdate}
          onConfirm={() => {
            void handleConfirmUpdate();
          }}
          onClose={() => {
            if (!isStartingUpdate) {
              setIsConfirmOpen(false);
            }
          }}
        />
      ) : null}
    </>
  );
};

ConnectedSoftwareUpdatesView.displayName = "ConnectedSoftwareUpdatesView";
