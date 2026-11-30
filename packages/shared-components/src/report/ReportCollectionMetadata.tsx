import { css } from "@emotion/css";
import {
  Button,
  Content,
  Popover,
  Stack,
  StackItem,
} from "@patternfly/react-core";
import type React from "react";
import {
  formatReportCollectionLineTimestamp,
  REPORT_DATA_COLLECTED_HELP,
  REPORT_LAST_UPDATED_HELP,
  type ReportTimestampSource,
  resolveReportTimestamps,
} from "./reportCollectionTimestamps.js";

const metadataLabelButtonStyle = css`
  && {
    color: var(--pf-t--global--text--color--regular);
    text-decoration: underline dotted;

    &:hover,
    &:focus-visible {
      color: var(--pf-t--global--text--color--regular);
    }
  }
`;

interface MetadataLabelProps {
  label: string;
  bodyContent: string;
}

const MetadataLabel: React.FC<MetadataLabelProps> = ({
  label,
  bodyContent,
}) => (
  <Popover
    position="bottom"
    headerContent={label}
    bodyContent={<Content component="p">{bodyContent}</Content>}
  >
    <Button
      type="button"
      variant="link"
      isInline
      className={metadataLabelButtonStyle}
      aria-label={`More information about ${label}`}
    >
      {label}:
    </Button>
  </Popover>
);

export type ReportCollectionMetadataProps = ReportTimestampSource;

export const ReportCollectionMetadata: React.FC<
  ReportCollectionMetadataProps
> = (source) => {
  const { dataCollectedOn, lastUpdated } = resolveReportTimestamps(source);

  if (!dataCollectedOn && !lastUpdated) {
    return null;
  }

  return (
    <Stack>
      {dataCollectedOn ? (
        <StackItem>
          <MetadataLabel
            label="Data collected on"
            bodyContent={REPORT_DATA_COLLECTED_HELP}
          />{" "}
          {formatReportCollectionLineTimestamp(dataCollectedOn)}
        </StackItem>
      ) : null}
      {lastUpdated ? (
        <StackItem>
          <MetadataLabel
            label="Last updated"
            bodyContent={REPORT_LAST_UPDATED_HELP}
          />{" "}
          {formatReportCollectionLineTimestamp(lastUpdated)}
        </StackItem>
      ) : null}
    </Stack>
  );
};

ReportCollectionMetadata.displayName = "ReportCollectionMetadata";
