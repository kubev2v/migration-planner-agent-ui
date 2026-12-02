import { Card, CardBody } from "@patternfly/react-core";
import { ServerIcon } from "@patternfly/react-icons";
import { Table, Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table";
import type { FC } from "react";
import { useMemo } from "react";
import { CardEmptyState } from "./CardEmptyState.js";
import { ChartExportSurface } from "./ChartExportSurface.js";
import { chartExportScrollProps } from "./chartExport.js";
import { REPORT_CARD_EMPTY_STATE_TITLES } from "./constants.js";
import {
  buildEsxiHostHardwareRows,
  type EsxiHostHardwareLike,
} from "./esxiHostHardwareModel.js";
import { InventoryReportCardTitle } from "./InventoryReportCardTitle.js";
import { inventoryTableScroll } from "./inventoryReportStyles.js";

export interface EsxiHostHardwareDetailsProps {
  hosts?: EsxiHostHardwareLike[];
}

const CHART_ID = "esxi-host-hardware-details";
const CHART_TITLE = "ESXi host hardware details";

export const EsxiHostHardwareDetails: FC<EsxiHostHardwareDetailsProps> = ({
  hosts,
}) => {
  const rows = useMemo(() => buildEsxiHostHardwareRows(hosts), [hosts]);

  return (
    <ChartExportSurface id={CHART_ID} title={CHART_TITLE}>
      <Card isFullHeight>
        <InventoryReportCardTitle
          title={CHART_TITLE}
          chartId={CHART_ID}
          icon={<ServerIcon aria-hidden />}
        />
        <CardBody>
          {rows.length === 0 ? (
            <CardEmptyState
              title={REPORT_CARD_EMPTY_STATE_TITLES.esxiHostHardware}
            />
          ) : (
            <div
              className={inventoryTableScroll}
              data-scroll-constrained="true"
              {...chartExportScrollProps}
            >
              <Table data-testid="esxi-host-hardware-details-table">
                <Thead>
                  <Tr>
                    <Th>Host ID</Th>
                    <Th>Vendor</Th>
                    <Th>Model</Th>
                    <Th>CPU sockets</Th>
                    <Th>CPU cores</Th>
                    <Th>Memory</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {rows.map((row) => (
                    <Tr key={row.id}>
                      <Td dataLabel="Host ID">{row.hostId}</Td>
                      <Td dataLabel="Vendor">{row.vendor}</Td>
                      <Td dataLabel="Model">{row.model}</Td>
                      <Td dataLabel="CPU sockets">{row.cpuSockets}</Td>
                      <Td dataLabel="CPU cores">{row.cpuCores}</Td>
                      <Td dataLabel="Memory">{row.memory}</Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </div>
          )}
        </CardBody>
      </Card>
    </ChartExportSurface>
  );
};

EsxiHostHardwareDetails.displayName = "EsxiHostHardwareDetails";
