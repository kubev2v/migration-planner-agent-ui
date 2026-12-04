import {
  Bullseye,
  Card,
  CardBody,
  CardTitle,
  Pagination,
  SearchInput,
  Spinner,
  Toolbar,
  ToolbarContent,
  ToolbarItem,
} from "@patternfly/react-core";
import { NetworkIcon } from "@patternfly/react-icons";
import { Table, Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table";
import type { FC } from "react";
import { useEffect, useMemo, useState } from "react";
import { CardEmptyState } from "./CardEmptyState.js";
import { REPORT_CARD_EMPTY_STATE_TITLES } from "./constants.js";
import {
  buildNetworkAdaptersInventoryTableRows,
  filterNetworkAdapterRowsBySearch,
  type InventoryNetworkAdapterLike,
} from "./networkAdaptersInventoryModel.js";

const DEFAULT_PAGE_SIZE = 10;
const CHART_ID = "network-adapters-inventory";

export interface NetworkAdaptersInventoryDetailsProps {
  adapters?: InventoryNetworkAdapterLike[];
  loading?: boolean;
}

export const NetworkAdaptersInventoryDetails: FC<
  NetworkAdaptersInventoryDetailsProps
> = ({ adapters, loading = false }) => {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(DEFAULT_PAGE_SIZE);

  const allRows = useMemo(
    () => buildNetworkAdaptersInventoryTableRows(adapters),
    [adapters],
  );

  const filteredRows = useMemo(
    () => filterNetworkAdapterRowsBySearch(allRows, search),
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

  if (loading) {
    return (
      <Card>
        <CardTitle>
          <NetworkIcon /> Network adapters
        </CardTitle>
        <CardBody>
          <Bullseye>
            <Spinner size="lg" aria-label="Loading network adapters" />
          </Bullseye>
        </CardBody>
      </Card>
    );
  }

  if (allRows.length === 0) {
    return (
      <CardEmptyState title={REPORT_CARD_EMPTY_STATE_TITLES.networkAdapters} />
    );
  }

  return (
    <Card>
      <CardTitle>
        <NetworkIcon /> Network adapters
      </CardTitle>
      <CardBody>
        <Toolbar id={`${CHART_ID}-toolbar`} hasNoPadding>
          <ToolbarContent>
            <ToolbarItem>
              <SearchInput
                placeholder="Search adapters"
                value={search}
                onChange={(_event, value) => {
                  setSearch(value);
                  setPage(1);
                }}
                onClear={() => {
                  setSearch("");
                  setPage(1);
                }}
                aria-label="Search network adapters"
              />
            </ToolbarItem>
            <ToolbarItem variant="pagination" align={{ default: "alignEnd" }}>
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
                widgetId={`${CHART_ID}-pagination-top`}
              />
            </ToolbarItem>
          </ToolbarContent>
        </Toolbar>

        <Table
          aria-label="Network adapters inventory"
          variant="compact"
          borders={false}
        >
          <Thead>
            <Tr>
              <Th>Network</Th>
              <Th>Model</Th>
              <Th>VLAN</Th>
              <Th>MAC address</Th>
              <Th>IPv4 addresses</Th>
              <Th>IPv6 addresses</Th>
            </Tr>
          </Thead>
          <Tbody>
            {pageRows.map((row) => (
              <Tr key={row.id}>
                <Td>{row.networkLabel}</Td>
                <Td>{row.modelLabel}</Td>
                <Td>{row.vlanLabel}</Td>
                <Td>{row.macLabel}</Td>
                <Td>{row.ipv4Label}</Td>
                <Td>{row.ipv6Label}</Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </CardBody>
    </Card>
  );
};

NetworkAdaptersInventoryDetails.displayName = "NetworkAdaptersInventoryDetails";
