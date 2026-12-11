import { Content, ContentVariants } from "@patternfly/react-core";
import type React from "react";

export const SoftwareUpdatesHeader: React.FC = () => (
  <Content component={ContentVariants.h1}>Software updates</Content>
);

SoftwareUpdatesHeader.displayName = "SoftwareUpdatesHeader";
