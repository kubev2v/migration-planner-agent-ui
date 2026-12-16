import { PopoverIcon } from "@openshift-migration-advisor/shared-components";
import type React from "react";
import { CONFIDENCE_HELP_TOOLTIP } from "./applianceConfidence";

interface ApplianceConfidenceHelpPopoverProps {
  /** Avoid form-label help positioning (for inline text beside values). */
  inline?: boolean;
}

export const ApplianceConfidenceHelpPopover: React.FC<
  ApplianceConfidenceHelpPopoverProps
> = ({ inline = false }) => (
  <PopoverIcon
    noVerticalAlign
    buttonClassName={inline ? "pf-v6-u-p-0" : undefined}
    position="top"
    headerContent="Confidence"
    bodyContent={CONFIDENCE_HELP_TOOLTIP}
    aria-label="Confidence help"
    withFocusTrap={false}
  />
);

ApplianceConfidenceHelpPopover.displayName = "ApplianceConfidenceHelpPopover";
