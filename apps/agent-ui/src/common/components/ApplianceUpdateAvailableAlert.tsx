import { css } from "@emotion/css";
import {
  Alert,
  AlertActionCloseButton,
  Button,
  Content,
  Flex,
  FlexItem,
} from "@patternfly/react-core";
import { BellIcon, ExternalLinkAltIcon } from "@patternfly/react-icons";
import type React from "react";
import { Link } from "react-router-dom";
import { MIGRATION_ADVISOR_RELEASE_NOTES_URL } from "./redHatSharingLinks";

const updateAlertStyle = css`
  border-inline-start-color: var(--pf-t--global--color--teal--default);
`;

export type ApplianceUpdateAlertPlacement = "overview" | "software-updates";

interface ApplianceUpdateAvailableAlertProps {
  placement: ApplianceUpdateAlertPlacement;
  availableVersion: string;
  currentVersion: string;
  showUpdateApplianceAction?: boolean;
  updateApplianceDisabled?: boolean;
  onUpdateAppliance?: () => void;
  onDismiss?: () => void;
}

export const ApplianceUpdateAvailableAlert: React.FC<
  ApplianceUpdateAvailableAlertProps
> = ({
  placement,
  availableVersion,
  currentVersion,
  showUpdateApplianceAction = true,
  updateApplianceDisabled = false,
  onUpdateAppliance,
  onDismiss,
}) => {
  const title =
    placement === "overview"
      ? `Update available. Agent version ${availableVersion} is ready. Your appliance is running version ${currentVersion}.`
      : "Update available";

  return (
    <Alert
      variant="custom"
      isInline
      className={updateAlertStyle}
      customIcon={<BellIcon />}
      title={title}
      actionClose={
        onDismiss ? <AlertActionCloseButton onClose={onDismiss} /> : undefined
      }
    >
      {placement === "software-updates" ? (
        <Content component="p">
          Version {availableVersion} is available. You can install the update
          directly from this appliance.
          <br />
          The appliance will shut down for a few minutes while the update is in
          progress. Your collected reports will remain intact after upgrade.
        </Content>
      ) : null}
      <Content component="p">
        <Flex
          columnGap={{ default: "columnGapLg" }}
          flexWrap={{ default: "wrap" }}
        >
          {showUpdateApplianceAction ? (
            <FlexItem>
              {placement === "overview" ? (
                <Link to="/report/software-updates">Update appliance</Link>
              ) : (
                <Button
                  variant="link"
                  isInline
                  isDisabled={updateApplianceDisabled}
                  onClick={onUpdateAppliance}
                >
                  Update appliance
                </Button>
              )}
            </FlexItem>
          ) : null}
          <FlexItem>
            <Button
              variant="link"
              isInline
              component="a"
              href={MIGRATION_ADVISOR_RELEASE_NOTES_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Learn more <ExternalLinkAltIcon />
            </Button>
          </FlexItem>
        </Flex>
      </Content>
    </Alert>
  );
};

ApplianceUpdateAvailableAlert.displayName = "ApplianceUpdateAvailableAlert";
