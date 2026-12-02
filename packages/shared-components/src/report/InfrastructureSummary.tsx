import {
  Card,
  CardBody,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
} from "@patternfly/react-core";
import type { FC } from "react";
import { ChartExportSurface } from "./ChartExportSurface.js";
import { InventoryReportCardTitle } from "./InventoryReportCardTitle.js";
import type { InfrastructureSummaryModel } from "./infrastructureSummaryModel.js";

export interface InfrastructureSummaryProps {
  summary: InfrastructureSummaryModel;
}

const formatCount = (value: number | undefined): string =>
  typeof value === "number" ? String(value) : "—";

const INFRA_CHART_ID = "infrastructure-summary";
const INFRA_TITLE = "Infrastructure summary";

export const InfrastructureSummary: FC<InfrastructureSummaryProps> = ({
  summary,
}) => (
  <ChartExportSurface id={INFRA_CHART_ID} title={INFRA_TITLE}>
    <Card isFullHeight>
      <InventoryReportCardTitle title={INFRA_TITLE} chartId={INFRA_CHART_ID} />
      <CardBody>
        <DescriptionList isAutoFit displaySize="lg">
          <DescriptionListGroup>
            <DescriptionListTerm>VMware version</DescriptionListTerm>
            <DescriptionListDescription>
              {summary.vmwareVersion}
            </DescriptionListDescription>
          </DescriptionListGroup>
          <DescriptionListGroup>
            <DescriptionListTerm>Datacenters</DescriptionListTerm>
            <DescriptionListDescription>
              {formatCount(summary.datacenters)}
            </DescriptionListDescription>
          </DescriptionListGroup>
          <DescriptionListGroup>
            <DescriptionListTerm>vCenters</DescriptionListTerm>
            <DescriptionListDescription>
              {formatCount(summary.vCenters)}
            </DescriptionListDescription>
          </DescriptionListGroup>
          <DescriptionListGroup>
            <DescriptionListTerm>ESXi hosts</DescriptionListTerm>
            <DescriptionListDescription>
              {formatCount(summary.esxiHosts)}
            </DescriptionListDescription>
          </DescriptionListGroup>
        </DescriptionList>
      </CardBody>
    </Card>
  </ChartExportSurface>
);

InfrastructureSummary.displayName = "InfrastructureSummary";
