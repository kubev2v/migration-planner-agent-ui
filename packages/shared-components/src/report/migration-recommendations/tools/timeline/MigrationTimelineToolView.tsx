import { css } from "@emotion/css";
import type { DatePickerProps } from "@patternfly/react-core";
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
import { useState } from "react";

import { ChartExportSurface } from "../../../ChartExportSurface.js";
import { dashboardStyles } from "../../../dashboardStyles.js";
import {
  getRecommendationToolDescription,
  getRecommendationToolTitle,
} from "../../constants.js";
import type { RecommendationScopedToolProps } from "../../scopedRecommendationToolProps.js";
import { ToolLayout } from "../ToolLayout.js";
import { MigrationTimelineChart } from "./MigrationTimelineChart.js";
import { MigrationTimelineHeader } from "./MigrationTimelineHeader.js";
import { calculateMigrationTimelineData } from "./migrationTimelineModel.js";

const CHART_ID = "migration-timeline-chart";
const CHART_TITLE = "Estimated VM migrations";

const timelineChartStyle = css`
  width: 100%;
  @media (min-width: 112rem) {
    max-width: 50%;
  }
`;

const getFirstDayOfNextMonth = (): Date => {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth() + 1, 1);
};

const formatMonthYear = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
};

const parseMonthYear = (value: string): Date => {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
  if (!match) {
    return new Date(Number.NaN);
  }

  const date = new Date(0);
  date.setFullYear(Number(match[1]), Number(match[2]) - 1, 1);
  date.setHours(0, 0, 0, 0);
  return date;
};

export interface MigrationTimelineToolViewProps
  extends RecommendationScopedToolProps {
  vmCount: number;
  isLoading: boolean;
  isError: boolean;
}

export const MigrationTimelineToolView: FC<MigrationTimelineToolViewProps> = ({
  onBack,
  scopeLabel,
  vmCount,
  isLoading,
  isError,
}) => {
  const [startDate, setStartDate] = useState(getFirstDayOfNextMonth);
  const startDateValue = formatMonthYear(startDate);
  const timeline = calculateMigrationTimelineData(vmCount, startDate);

  const onStartDateChange: NonNullable<DatePickerProps["onChange"]> = (
    _event,
    _value,
    date,
  ) => {
    if (date) {
      setStartDate(new Date(date.getFullYear(), date.getMonth(), 1));
    }
  };

  return (
    <ToolLayout
      title={getRecommendationToolTitle("timeline")}
      description={getRecommendationToolDescription("timeline")}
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
                    dateFormat={formatMonthYear}
                    dateParse={parseMonthYear}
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
                      ariaTitle={`Estimated cumulative virtual machines migrated for ${scopeLabel} by month`}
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
