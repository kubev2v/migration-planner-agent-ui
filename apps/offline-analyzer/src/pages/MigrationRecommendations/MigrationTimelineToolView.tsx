import { css } from "@emotion/css";
import {
  ChartExportSurface,
  dashboardStyles,
  getRecommendationToolTitle,
  ToolLayout,
} from "@openshift-migration-advisor/shared-components";
import {
  Alert,
  Card,
  CardBody,
  CardTitle,
  DatePicker,
  HelperText,
  HelperTextItem,
  Spinner,
  Stack,
  StackItem,
  Toolbar,
  ToolbarContent,
  ToolbarItem,
} from "@patternfly/react-core";
import type { FC } from "react";
import { getRecommendationToolDescription } from "../../../../../packages/shared-components/src/report/migration-recommendations/constants";
import { MigrationTimelineChart } from "./MigrationTimelineChart";
import { MigrationTimelineHeader } from "./MigrationTimelineHeader";
import { calculateMigrationTimelineData } from "./migrationTimelineModel";
import { useTimelineViewModel } from "./useTimelineViewModel";

const CHART_ID = "migration-timeline-chart";
const CHART_TITLE = "Estimated VM migrations";

const timelineChartStyle = css`
  width: 100%;
  @media (min-width: 112rem) {
    max-width: 50%;
  }
`;

export interface MigrationTimelineToolViewProps {
  onBack: () => void;
  clusterName: string;
  filterExpression: string | undefined;
}

export const MigrationTimelineToolView: FC<MigrationTimelineToolViewProps> = ({
  onBack,
  clusterName,
  filterExpression,
}) => {
  const {
    vmCount,
    isLoading,
    isError,
    startDate,
    startDateValue,
    datePickerDateFormat,
    datePickerDateParse,
    onStartDateChange,
  } = useTimelineViewModel(filterExpression);
  const timeline = calculateMigrationTimelineData(vmCount, startDate);

  return (
    <ToolLayout
      title={getRecommendationToolTitle("time-estimation")}
      description={getRecommendationToolDescription("time-estimation")}
      onBack={onBack}
    >
      {isLoading ? (
        <Spinner aria-label="Loading virtual machine count" />
      ) : isError ? (
        <Alert
          variant="danger"
          title="Unable to load virtual machines"
          isInline
        >
          The virtual machine count could not be loaded.
        </Alert>
      ) : (
        <Stack hasGutter>
          <StackItem>
            <Toolbar>
              <ToolbarContent>
                <ToolbarItem>
                  <DatePicker
                    aria-label="Migration start month"
                    placeholder="YYYY-MM"
                    value={startDateValue}
                    dateFormat={datePickerDateFormat}
                    dateParse={datePickerDateParse}
                    onChange={onStartDateChange}
                    helperText={
                      <HelperText>
                        <HelperTextItem>
                          Select the month and year your migration project is
                          scheduled to start.
                        </HelperTextItem>
                      </HelperText>
                    }
                  />
                </ToolbarItem>
              </ToolbarContent>
            </Toolbar>
          </StackItem>
          <StackItem>
            <div className={timelineChartStyle}>
              <ChartExportSurface id={CHART_ID} title={CHART_TITLE}>
                <Card>
                  <CardTitle>
                    <MigrationTimelineHeader
                      chartId={CHART_ID}
                      timeline={timeline}
                    />
                  </CardTitle>
                  <CardBody className={dashboardStyles.cardBodyScrollable}>
                    <MigrationTimelineChart
                      timeline={timeline}
                      ariaTitle={`Estimated cumulative virtual machines migrated for ${clusterName} by month`}
                      ariaDesc="Bars show the estimated number of virtual machines migrated each month. The line and points show the cumulative number migrated."
                    />
                  </CardBody>
                </Card>
              </ChartExportSurface>
            </div>
          </StackItem>
        </Stack>
      )}
    </ToolLayout>
  );
};

MigrationTimelineToolView.displayName = "MigrationTimelineToolView";
