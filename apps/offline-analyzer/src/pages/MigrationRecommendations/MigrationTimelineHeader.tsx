import { css } from "@emotion/css";
import { ChartHeaderActions } from "@openshift-migration-advisor/shared-components";
import {
  Content,
  Flex,
  FlexItem,
  Grid,
  GridItem,
  Stack,
  StackItem,
  Title,
} from "@patternfly/react-core";
import type { FC } from "react";
import type { MigrationTimelineCalculation } from "./migrationTimelineModel";

const CHART_TITLE = "Estimated VM migrations";

const timelineMetricStyle = css`
  text-align: center;
`;

const timelineMetricLabelStyle = css`
  color: var(--pf-t--global--text--color--subtle);
`;

const timelineMetricsRowStyle = css`
  padding-block: var(--pf-t--global--spacer--md);
`;

export interface MigrationTimelineHeaderProps {
  chartId: string;
  timeline: MigrationTimelineCalculation;
}

const TimelineMetric: FC<{ label: string; value: string | number }> = ({
  label,
  value,
}) => (
  <div className={timelineMetricStyle}>
    <Content component="p" className={timelineMetricLabelStyle}>
      {label}
    </Content>
    <Title headingLevel="h3" size="2xl">
      {value}
    </Title>
  </div>
);

export const MigrationTimelineHeader: FC<MigrationTimelineHeaderProps> = ({
  chartId,
  timeline,
}) => {
  const targetVmCount = timeline.maxVmCount.toLocaleString();
  const targetReachedMonth =
    timeline.data[timeline.data.length - 1]?.month ?? "—";

  return (
    <Stack hasGutter>
      <StackItem>
        <Flex
          alignItems={{ default: "alignItemsCenter" }}
          justifyContent={{ default: "justifyContentSpaceBetween" }}
        >
          <FlexItem grow={{ default: "grow" }}>
            <Title headingLevel="h2" size="lg">
              {CHART_TITLE}
            </Title>
          </FlexItem>
          <ChartHeaderActions chartId={chartId} title={CHART_TITLE} />
        </Flex>
      </StackItem>
      <StackItem className={timelineMetricsRowStyle}>
        <Grid hasGutter>
          <GridItem md={4}>
            <TimelineMetric label="Target VMs" value={targetVmCount} />
          </GridItem>
          <GridItem md={4}>
            <TimelineMetric
              label="Estimated nb of months"
              value={timeline.months}
            />
          </GridItem>
          <GridItem md={4}>
            <TimelineMetric label="Target Reached" value={targetReachedMonth} />
          </GridItem>
        </Grid>
      </StackItem>
    </Stack>
  );
};

MigrationTimelineHeader.displayName = "MigrationTimelineHeader";
