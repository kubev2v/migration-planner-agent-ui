import { css } from "@emotion/css";
import {
  Card,
  CardBody,
  CardTitle,
  Content,
  Flex,
  FlexItem,
  Grid,
  GridItem,
  Pagination,
  SearchInput,
  Stack,
  StackItem,
  Title,
  Toolbar,
  ToolbarContent,
  ToolbarItem,
} from "@patternfly/react-core";
import { Table, Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table";
import type { FC } from "react";
import { useEffect, useMemo, useState } from "react";
import { CardEmptyState } from "./CardEmptyState.js";
import { ChartHeaderActions } from "./ChartDownloadButton.js";
import { ChartExportSurface } from "./ChartExportSurface.js";
import { chartExportHideProps } from "./chartExport.js";
import { useChartExport } from "./chartExportContext.js";
import { REPORT_CARD_EMPTY_STATE_TITLES } from "./constants.js";
import { INVENTORY_DETAILS_PDF_SECTION_TITLE } from "./inventoryExportSection.js";
import { tableFullWidthStyle } from "./inventoryReportStyles.js";
import {
  buildNetworkingInventorySummary,
  buildNetworkingInventoryTableRows,
  filterNetworkingRowsBySearch,
  type InventoryNetworkRowLike,
} from "./networkingInventoryModel.js";

const DEFAULT_PAGE_SIZE = 10;
const NETWORKING_INVENTORY_CHART_ID = "networking-inventory-details";
const NETWORKING_INVENTORY_CHART_TITLE = "Networking";

const networksInventoryTable = css`
  && tbody td {
    border-block-end: 1px solid var(--pf-t--global--border--color--default);
  }
`;

const centerCellStyle = { textAlign: "center" } as const;

export interface NetworkingInventoryDetailsProps {
  networks?: InventoryNetworkRowLike[];
  /** Human-readable scope for the Scope column (e.g. "Entire environment"). */
  scopeLabel: string;
}

const SummaryMetricTile: FC<{ value: number; label: string }> = ({
  value,
  label,
}) => (
  <Stack hasGutter>
    <StackItem>
      <Content component="small">{label}</Content>
    </StackItem>
    <StackItem>
      <Title headingLevel="h3" size="4xl">
        {value}
      </Title>
    </StackItem>
  </Stack>
);

SummaryMetricTile.displayName = "SummaryMetricTile";

export const NetworkingInventoryDetails: FC<
  NetworkingInventoryDetailsProps
> = ({ networks, scopeLabel }) => {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(DEFAULT_PAGE_SIZE);
  const chartExport = useChartExport();

  const summary = useMemo(
    () => buildNetworkingInventorySummary(networks),
    [networks],
  );

  const allRows = useMemo(
    () => buildNetworkingInventoryTableRows(networks, scopeLabel),
    [networks, scopeLabel],
  );

  const filteredRows = useMemo(
    () => filterNetworkingRowsBySearch(allRows, search),
    [allRows, search],
  );

  useEffect(() => {
    const maxPage = Math.max(1, Math.ceil(filteredRows.length / perPage) || 1);
    if (page > maxPage) {
      setPage(maxPage);
    }
  }, [filteredRows.length, page, perPage]);

  const pageRows = useMemo(() => {
    const start = (page - 1) * perPage;
    return filteredRows.slice(start, start + perPage);
  }, [filteredRows, page, perPage]);

  const isCapturingForExport =
    chartExport?.downloadingChartId === NETWORKING_INVENTORY_CHART_ID ||
    chartExport?.isExportingAll;
  const tableRows = isCapturingForExport ? filteredRows : pageRows;

  const hasNetworks = allRows.length > 0;

  if (!hasNetworks) {
    return <CardEmptyState title={REPORT_CARD_EMPTY_STATE_TITLES.networks} />;
  }

  return (
    <ChartExportSurface
      id={NETWORKING_INVENTORY_CHART_ID}
      title={NETWORKING_INVENTORY_CHART_TITLE}
      pdfSection={INVENTORY_DETAILS_PDF_SECTION_TITLE}
    >
      <Card>
        <CardTitle>
          <Flex
            justifyContent={{ default: "justifyContentSpaceBetween" }}
            alignItems={{ default: "alignItemsCenter" }}
          >
            <FlexItem>{NETWORKING_INVENTORY_CHART_TITLE}</FlexItem>
            <ChartHeaderActions
              chartId={NETWORKING_INVENTORY_CHART_ID}
              title={NETWORKING_INVENTORY_CHART_TITLE}
            />
          </Flex>
        </CardTitle>
        <CardBody>
          <Stack hasGutter>
            <StackItem>
              <Content component="p">
                Networks in the selected scope. VM counts are network
                memberships; a VM can connect to more than one network.
              </Content>
            </StackItem>

            <StackItem>
              <Grid hasGutter>
                <GridItem sm={6} lg={3}>
                  <SummaryMetricTile
                    value={summary.networks}
                    label="Networks"
                  />
                </GridItem>
                <GridItem sm={6} lg={3}>
                  <SummaryMetricTile
                    value={summary.vlansAndRanges}
                    label="VLANs and ranges"
                  />
                </GridItem>
                <GridItem sm={6} lg={3}>
                  <SummaryMetricTile
                    value={summary.distributedNetworks}
                    label="Distributed networks"
                  />
                </GridItem>
                <GridItem sm={6} lg={3}>
                  <SummaryMetricTile
                    value={summary.standardNetworks}
                    label="Standard networks"
                  />
                </GridItem>
              </Grid>
            </StackItem>

            <StackItem>
              <div {...chartExportHideProps}>
                <Toolbar
                  id={`${NETWORKING_INVENTORY_CHART_ID}-toolbar`}
                  hasNoPadding
                >
                  <ToolbarContent>
                    <ToolbarItem>
                      <SearchInput
                        placeholder="Search networks"
                        value={search}
                        onChange={(_event, value) => {
                          setSearch(value);
                          setPage(1);
                        }}
                        onClear={() => {
                          setSearch("");
                          setPage(1);
                        }}
                        aria-label="Search networks"
                      />
                    </ToolbarItem>
                    <ToolbarItem
                      variant="pagination"
                      align={{ default: "alignEnd" }}
                    >
                      <Pagination
                        itemCount={filteredRows.length}
                        perPage={perPage}
                        page={page}
                        onSetPage={(_event, newPage) => setPage(newPage)}
                        onPerPageSelect={(_event, newPerPage, newPage) => {
                          setPerPage(newPerPage);
                          setPage(newPage);
                        }}
                        variant="top"
                        isCompact
                        widgetId={`${NETWORKING_INVENTORY_CHART_ID}-pagination-top`}
                      />
                    </ToolbarItem>
                  </ToolbarContent>
                </Toolbar>
              </div>
            </StackItem>

            <StackItem>
              <Table
                aria-label="Networks inventory"
                variant="compact"
                borders={false}
                className={`${tableFullWidthStyle} ${networksInventoryTable}`}
              >
                <Thead>
                  <Tr>
                    <Th>Network</Th>
                    <Th>Type</Th>
                    <Th style={centerCellStyle}>VLAN</Th>
                    <Th style={centerCellStyle}>Connected VMs</Th>
                    <Th>Distributed switch</Th>
                    <Th>Scope</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {tableRows.map((row) => (
                    <Tr key={row.id}>
                      <Td dataLabel="Network">{row.name}</Td>
                      <Td dataLabel="Type">{row.typeLabel}</Td>
                      <Td dataLabel="VLAN" style={centerCellStyle}>
                        {row.vlanLabel}
                      </Td>
                      <Td dataLabel="Connected VMs" style={centerCellStyle}>
                        {row.connectedVmsLabel}
                      </Td>
                      <Td dataLabel="Distributed switch">
                        {row.distributedSwitchLabel}
                      </Td>
                      <Td dataLabel="Scope">{row.scopeLabel}</Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </StackItem>
          </Stack>
        </CardBody>
      </Card>
    </ChartExportSurface>
  );
};

NetworkingInventoryDetails.displayName = "NetworkingInventoryDetails";
