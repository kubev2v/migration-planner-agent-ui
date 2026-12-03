import {
  Card,
  CardBody,
  Content,
  Flex,
  FlexItem,
  FormSelect,
  FormSelectOption,
  Pagination,
  Progress,
  SearchInput,
  Stack,
  StackItem,
  Toolbar,
  ToolbarContent,
  ToolbarGroup,
  ToolbarItem,
} from "@patternfly/react-core";
import { DatabaseIcon } from "@patternfly/react-icons";
import { Table, Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table";
import type { FC } from "react";
import { Fragment, useCallback, useMemo, useState } from "react";
import { CardEmptyState } from "./CardEmptyState.js";
import { ChartExportSurface } from "./ChartExportSurface.js";
import { chartExportScrollProps } from "./chartExport.js";
import { REPORT_CARD_EMPTY_STATE_TITLES } from "./constants.js";
import { DatastoreBackingDeviceDetails } from "./DatastoreBackingDeviceDetails.js";
import { InventoryReportCardTitle } from "./InventoryReportCardTitle.js";
import {
  inventoryTableScroll,
  storageDatastoreUsedCell,
  tableFullWidthStyle,
} from "./inventoryReportStyles.js";
import { StorageCapacitySummaryBar } from "./StorageCapacitySummaryBar.js";
import {
  buildStorageCapacitySummary,
  buildStorageDatastoreRows,
  type DatastoreInventoryLike,
  filterStorageDatastoreRows,
  getDatastoreFilterOptions,
  STORAGE_DATASTORE_FILTER_ALL,
} from "./storageDatastoreModel.js";

export interface StorageDatastoreDetailsProps {
  datastores?: DatastoreInventoryLike[];
}

const CHART_ID = "storage-datastore-details";
const CHART_TITLE = "Storage";
const CARD_SUBTITLE =
  "Datastore capacity and backing storage across the selected vSphere inventory.";
const DEFAULT_PAGE_SIZE = 10;

export const StorageDatastoreDetails: FC<StorageDatastoreDetailsProps> = ({
  datastores,
}) => {
  const rows = useMemo(
    () => buildStorageDatastoreRows(datastores),
    [datastores],
  );
  const summary = useMemo(() => buildStorageCapacitySummary(rows), [rows]);
  const filterOptions = useMemo(() => getDatastoreFilterOptions(rows), [rows]);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState(STORAGE_DATASTORE_FILTER_ALL);
  const [protocolFilter, setProtocolFilter] = useState(
    STORAGE_DATASTORE_FILTER_ALL,
  );
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(DEFAULT_PAGE_SIZE);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const filteredRows = useMemo(
    () =>
      filterStorageDatastoreRows(rows, {
        search,
        typeFilter,
        protocolFilter,
      }),
    [rows, search, typeFilter, protocolFilter],
  );

  const resetPage = useCallback(() => setPage(1), []);

  const pageStart = (page - 1) * perPage;
  const pagedRows = filteredRows.slice(pageStart, pageStart + perPage);

  const toggleExpanded = (rowId: string): void => {
    setExpandedRows((current) => {
      const next = new Set(current);
      if (next.has(rowId)) {
        next.delete(rowId);
      } else {
        next.add(rowId);
      }
      return next;
    });
  };

  return (
    <ChartExportSurface id={CHART_ID} title={CHART_TITLE}>
      <Card isFullHeight>
        <InventoryReportCardTitle
          title={CHART_TITLE}
          chartId={CHART_ID}
          subtitle={CARD_SUBTITLE}
          icon={<DatabaseIcon aria-hidden />}
        />
        <CardBody>
          {rows.length === 0 ? (
            <CardEmptyState
              title={REPORT_CARD_EMPTY_STATE_TITLES.storageDatastores}
            />
          ) : (
            <Stack hasGutter>
              <StackItem>
                <StorageCapacitySummaryBar summary={summary} />
              </StackItem>
              <StackItem>
                <Toolbar
                  id={`${CHART_ID}-toolbar`}
                  clearAllFilters={() => {
                    setSearch("");
                    setTypeFilter(STORAGE_DATASTORE_FILTER_ALL);
                    setProtocolFilter(STORAGE_DATASTORE_FILTER_ALL);
                    resetPage();
                  }}
                >
                  <ToolbarContent>
                    <ToolbarGroup variant="filter-group">
                      <ToolbarItem>
                        <SearchInput
                          placeholder="Search datastores"
                          value={search}
                          onChange={(_event, value) => {
                            setSearch(value);
                            resetPage();
                          }}
                          onClear={() => {
                            setSearch("");
                            resetPage();
                          }}
                          aria-label="Search datastores"
                        />
                      </ToolbarItem>
                      <ToolbarItem>
                        <FormSelect
                          aria-label="All datastore types"
                          value={typeFilter}
                          onChange={(_event, value) => {
                            setTypeFilter(value);
                            resetPage();
                          }}
                        >
                          <FormSelectOption
                            value={STORAGE_DATASTORE_FILTER_ALL}
                            label="All datastore types"
                          />
                          {filterOptions.types.map((type) => (
                            <FormSelectOption
                              key={type}
                              value={type}
                              label={type}
                            />
                          ))}
                        </FormSelect>
                      </ToolbarItem>
                      <ToolbarItem>
                        <FormSelect
                          aria-label="All protocols"
                          value={protocolFilter}
                          onChange={(_event, value) => {
                            setProtocolFilter(value);
                            resetPage();
                          }}
                        >
                          <FormSelectOption
                            value={STORAGE_DATASTORE_FILTER_ALL}
                            label="All protocols"
                          />
                          {filterOptions.protocols.map((protocol) => (
                            <FormSelectOption
                              key={protocol}
                              value={protocol}
                              label={protocol}
                            />
                          ))}
                        </FormSelect>
                      </ToolbarItem>
                    </ToolbarGroup>
                    <ToolbarItem
                      variant="pagination"
                      align={{ default: "alignEnd" }}
                    >
                      <Pagination
                        itemCount={filteredRows.length}
                        page={page}
                        perPage={perPage}
                        onSetPage={(_event, newPage) => setPage(newPage)}
                        onPerPageSelect={(_event, newPerPage, newPage) => {
                          setPerPage(newPerPage);
                          setPage(newPage);
                        }}
                        variant="top"
                        isCompact
                        widgetId={`${CHART_ID}-pagination-top`}
                      />
                    </ToolbarItem>
                  </ToolbarContent>
                </Toolbar>
              </StackItem>
              <StackItem>
                <div
                  className={inventoryTableScroll}
                  data-scroll-constrained="true"
                  {...chartExportScrollProps}
                >
                  <Table
                    variant="compact"
                    isStickyHeader
                    isExpandable
                    className={tableFullWidthStyle}
                    data-testid="storage-datastore-details-table"
                  >
                    <Thead>
                      <Tr>
                        <Th />
                        <Th>Datastore</Th>
                        <Th>Type</Th>
                        <Th>Filesystem</Th>
                        <Th>Storage protocol</Th>
                        <Th>Storage category</Th>
                        <Th modifier="fitContent">Capacity</Th>
                        <Th modifier="fitContent">Used</Th>
                        <Th modifier="fitContent">Free</Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {pagedRows.map((row, rowIndex) => {
                        const isExpanded = expandedRows.has(row.id);
                        return (
                          <Fragment key={row.id}>
                            <Tr>
                              <Td
                                expand={{
                                  rowIndex,
                                  isExpanded,
                                  onToggle: () => toggleExpanded(row.id),
                                }}
                              />
                              <Td dataLabel="Datastore">{row.datastore}</Td>
                              <Td dataLabel="Type">{row.type}</Td>
                              <Td dataLabel="Filesystem">{row.filesystem}</Td>
                              <Td dataLabel="Storage protocol">
                                {row.storageProtocol}
                              </Td>
                              <Td dataLabel="Storage category">
                                {row.storageCategory}
                              </Td>
                              <Td dataLabel="Capacity" modifier="fitContent">
                                <Flex
                                  justifyContent={{
                                    default: "justifyContentFlexEnd",
                                  }}
                                >
                                  <FlexItem>
                                    <Content component="p">
                                      {row.capacityGiB}
                                    </Content>
                                  </FlexItem>
                                </Flex>
                              </Td>
                              <Td dataLabel="Used" modifier="fitContent">
                                <Flex
                                  alignItems={{ default: "alignItemsCenter" }}
                                  spaceItems={{ default: "spaceItemsSm" }}
                                  className={storageDatastoreUsedCell}
                                >
                                  <FlexItem grow={{ default: "grow" }}>
                                    <Progress
                                      size="sm"
                                      value={row.usedPercent}
                                      measureLocation="none"
                                      aria-label={`${row.usedPercent.toFixed(0)} percent used`}
                                    />
                                  </FlexItem>
                                  <FlexItem>
                                    <Content component="small">
                                      {row.usedPercent.toFixed(0)}%
                                    </Content>
                                  </FlexItem>
                                </Flex>
                              </Td>
                              <Td dataLabel="Free" modifier="fitContent">
                                <Flex
                                  justifyContent={{
                                    default: "justifyContentFlexEnd",
                                  }}
                                >
                                  <FlexItem>
                                    <Content component="p">
                                      {row.freeGiB}
                                    </Content>
                                  </FlexItem>
                                </Flex>
                              </Td>
                            </Tr>
                            {isExpanded ? (
                              <Tr isExpanded={isExpanded}>
                                <Td />
                                <Td colSpan={8}>
                                  <div className="pf-v6-c-table__expandable-row-content">
                                    <DatastoreBackingDeviceDetails row={row} />
                                  </div>
                                </Td>
                              </Tr>
                            ) : null}
                          </Fragment>
                        );
                      })}
                    </Tbody>
                  </Table>
                </div>
              </StackItem>
            </Stack>
          )}
        </CardBody>
      </Card>
    </ChartExportSurface>
  );
};

StorageDatastoreDetails.displayName = "StorageDatastoreDetails";
