import { css } from "@emotion/css";
import {
  Alert,
  Button,
  Content,
  ContentVariants,
  Pagination,
  SearchInput,
  Stack,
  StackItem,
  Toolbar,
  ToolbarContent,
  ToolbarItem,
} from "@patternfly/react-core";
import { ArrowLeftIcon } from "@patternfly/react-icons";
import { Table, Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table";
import type React from "react";
import { useMemo, useState } from "react";
import { AppEmptyState } from "../../../../common/components";
import type { UndetectedVm } from "./appliancesApi";
import { paginateItems } from "./applicationFilters";

const vmSearchInputStyle = css`
  min-width: 17.5rem;
`;

interface UnmatchedAppliancesPanelProps {
  vms: UndetectedVm[];
  loading?: boolean;
  error?: string | null;
  onBack: () => void;
  onRetry?: () => void;
}

export const UnmatchedAppliancesPanel: React.FC<
  UnmatchedAppliancesPanelProps
> = ({ vms, loading = false, error = null, onBack, onRetry }) => {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return vms;
    }
    return vms.filter((vm) => vm.name.toLowerCase().includes(q));
  }, [search, vms]);

  const paginated = useMemo(
    () => paginateItems(filtered, page, pageSize),
    [filtered, page, pageSize],
  );

  return (
    <Stack hasGutter>
      <StackItem>
        <Button variant="link" onClick={onBack} icon={<ArrowLeftIcon />}>
          Back to detection results
        </Button>
      </StackItem>
      <StackItem>
        <Content component={ContentVariants.p}>
          Virtual machines in scope with no match from an enabled detection
          rule.
        </Content>
      </StackItem>
      {error ? (
        <StackItem>
          <Alert
            variant="danger"
            title="Unable to load unmatched virtual machines"
            actionLinks={
              onRetry ? (
                <Button variant="link" onClick={onRetry} isInline>
                  Retry
                </Button>
              ) : undefined
            }
          >
            {error}
          </Alert>
        </StackItem>
      ) : null}
      <StackItem>
        <Toolbar>
          <ToolbarContent>
            <ToolbarItem>
              <SearchInput
                aria-label="Search by VM name"
                placeholder="Search by VM name"
                value={search}
                onChange={(_event, value) => {
                  setSearch(value);
                  setPage(1);
                }}
                onClear={() => {
                  setSearch("");
                  setPage(1);
                }}
                className={vmSearchInputStyle}
              />
            </ToolbarItem>
            <ToolbarItem align={{ default: "alignEnd" }}>
              <Pagination
                itemCount={filtered.length}
                perPage={pageSize}
                page={page}
                onSetPage={(_event, newPage) => setPage(newPage)}
                onPerPageSelect={(_event, newPerPage) => {
                  setPage(1);
                  setPageSize(newPerPage);
                }}
                variant="top"
                isCompact
              />
            </ToolbarItem>
          </ToolbarContent>
        </Toolbar>
        <Table
          aria-label="VMs without appliance rule matches"
          variant="compact"
        >
          <Thead>
            <Tr>
              <Th>VM name</Th>
            </Tr>
          </Thead>
          <Tbody>
            {loading ? (
              <Tr>
                <Td colSpan={1}>Loading unmatched virtual machines...</Td>
              </Tr>
            ) : paginated.length === 0 ? (
              <Tr>
                <Td colSpan={1}>
                  <AppEmptyState
                    titleText={
                      vms.length === 0
                        ? "No unmatched virtual machines"
                        : "No virtual machines match your search"
                    }
                    body={
                      vms.length === 0
                        ? "Every virtual machine in scope matched at least one enabled rule."
                        : "Try a different VM name search."
                    }
                  />
                </Td>
              </Tr>
            ) : (
              paginated.map((vm) => (
                <Tr key={vm.id}>
                  <Td dataLabel="VM name">{vm.name}</Td>
                </Tr>
              ))
            )}
          </Tbody>
        </Table>
      </StackItem>
    </Stack>
  );
};

UnmatchedAppliancesPanel.displayName = "UnmatchedAppliancesPanel";
