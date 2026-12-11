import {
  Chart,
  ChartAxis,
  ChartBar,
  ChartLabel,
  ChartLine,
  ChartScatter,
} from "@patternfly/react-charts/dist/esm/victory/index.js";
import { chart_theme_blue_ColorScale_200 } from "@patternfly/react-tokens";
import type { FC } from "react";
import type { MigrationTimelineCalculation } from "./migrationTimelineModel.js";

const CHART_WIDTH = 1200;
const CHART_HEIGHT = 340;

export interface MigrationTimelineChartProps {
  timeline: MigrationTimelineCalculation;
  ariaTitle: string;
  ariaDesc: string;
}

export const MigrationTimelineChart: FC<MigrationTimelineChartProps> = ({
  timeline,
  ariaTitle,
  ariaDesc,
}) => {
  const monthlyMigrationData = timeline.data.map(({ vmsMigrated }, index) => ({
    x: index + 1,
    y: vmsMigrated,
  }));

  return (
    <div style={{ height: CHART_HEIGHT + 52, width: "100%" }}>
      <Chart
        ariaTitle={ariaTitle}
        ariaDesc={ariaDesc}
        domain={{
          x: [0, Math.max(timeline.months, 1)],
          y: [0, Math.max(timeline.maxVmCount, 1)],
        }}
        height={CHART_HEIGHT + 52}
        padding={{ top: 40, right: 50, bottom: 117, left: 100 }}
        width={CHART_WIDTH}
        legendData={[
          { name: "Migrated this month" },
          {
            name: "Cumulative migrated",
            symbol: {
              fill: chart_theme_blue_ColorScale_200.var,
              type: "minus",
            },
          },
        ]}
        legendPosition="bottom"
      >
        <ChartAxis
          label="Month"
          fixAxisLabelHeight
          tickFormat={(tick: number) => timeline.monthLabels.get(tick) ?? ""}
          tickValues={timeline.monthTicks}
        />
        <ChartAxis
          dependentAxis
          label="Estimated nb of migrated VMs"
          showGrid
          tickFormat={(tick: number) => Math.round(tick).toLocaleString()}
          style={{
            axisLabel: {
              padding: 70,
            },
          }}
        />
        <ChartBar
          data={monthlyMigrationData}
          barWidth={Math.min(
            20,
            ((CHART_WIDTH - 150) / Math.max(timeline.months, 1)) * 0.65,
          )}
          labels={({ datum, index }) =>
            index === 0 ? "" : Math.round(datum.y).toLocaleString()
          }
          labelComponent={
            <ChartLabel dy={0} textAnchor="middle" verticalAnchor="end" />
          }
          style={{
            labels: {
              fontSize: 10,
            },
          }}
        />
        <ChartLine
          data={timeline.chartData}
          style={{
            data: {
              stroke: chart_theme_blue_ColorScale_200.var,
              strokeWidth: 3,
            },
          }}
        />
        <ChartScatter
          data={timeline.chartData}
          labelComponent={
            <ChartLabel dy={-18} textAnchor="middle" verticalAnchor="end" />
          }
          labels={({ datum }) => Math.round(datum.y).toLocaleString()}
          size={4}
          style={{
            data: {
              fill: "#fff",
              stroke: "#000",
              strokeWidth: 1,
            },
          }}
        />
      </Chart>
    </div>
  );
};

MigrationTimelineChart.displayName = "MigrationTimelineChart";
