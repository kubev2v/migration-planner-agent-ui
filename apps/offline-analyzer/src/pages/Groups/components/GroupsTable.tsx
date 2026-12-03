import type { Group } from "@openshift-migration-advisor/offline-analyzer-sdk";
import {
  formatGroupLabelsCell,
  formatReportTimestamp,
  parseVmLabelsFromGroupFilter,
} from "@openshift-migration-advisor/shared-components";
import {
  Button,
  Content,
  ContentVariants,
  Dropdown,
  DropdownItem,
  DropdownList,
  EmptyStateActions,
  EmptyStateFooter,
  Flex,
  FlexItem,
  MenuToggle,
  type MenuToggleElement,
  Pagination,
  Spinner,
  Stack,
  StackItem,
  Toolbar,
  ToolbarContent,
  ToolbarGroup,
  ToolbarItem,
  Tooltip,
} from "@patternfly/react-core";
import {
  DesktopIcon,
  EllipsisVIcon,
  InfoCircleIcon,
  SearchIcon,
} from "@patternfly/react-icons";
import { Table, Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table";
import type React from "react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AppEmptyState } from "../../../common/components";
import {
  AttributeValueFilter,
  type AttributeValueFilterAttribute,
  attributeValueFilterToolbarStyle,
} from "../../../common/components/attribute-value-filter";

function formatCreatedDate(date?: Date): string {
  if (!date) {
    return "—";
  }
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatVmCount(count?: number): string {
  if (count == null) {
    return "—";
  }
  return count.toLocaleString();
}

function formatUpdatedDate(date?: Date): string {
  if (!date) {
    return "—";
  }
  return formatReportTimestamp(date);
}

const TABLE_COLUMN_COUNT = 6;

interface GroupsTableProps {
  groups: Group[];
  loading: boolean;
  total: number;
  page: number;
  pageSize: number;
  nameFilter: string;
  onNameFilterChange: (value: string) => void;
  onPageChange: (page: number, pageSize: number) => void;
  onCreateGroup: () => void;
  onEditGroupName: (group: Group) => void;
  onDeleteGroup: (group: Group) => void;
}

export const GroupsTable: React.FC<GroupsTableProps> = ({
  groups,
  loading,
  total,
  page,
  pageSize,
  nameFilter,
  onNameFilterChange,
  onPageChange,
  onCreateGroup,
  onEditGroupName,
  onDeleteGroup,
}) => {
  const [openMenuGroupId, setOpenMenuGroupId] = useState<string | null>(null);

  const clearAllFilters = () => {
    onNameFilterChange("");
  };

  const filterAttributes = useMemo(
    (): AttributeValueFilterAttribute[] => [
      {
        id: "name",
        label: "Name",
        type: "text",
        value: nameFilter,
        onChange: onNameFilterChange,
        placeholder: "Filter by name",
        ariaLabel: "Filter by name",
      },
    ],
    [nameFilter, onNameFilterChange],
  );

  const hasActiveFilters = nameFilter.trim().length > 0;
  const showWelcomeEmpty =
    !loading && total === 0 && groups.length === 0 && !hasActiveFilters;

  return (
    <Stack hasGutter>
      <StackItem>
        <Content component={ContentVariants.h1}>Groups</Content>
      </StackItem>
      <StackItem>
        <Toolbar
          className={attributeValueFilterToolbarStyle}
          clearAllFilters={clearAllFilters}
        >
          <ToolbarContent>
            <ToolbarGroup variant="filter-group">
              <ToolbarItem>
                <AttributeValueFilter attributes={filterAttributes} />
              </ToolbarItem>
            </ToolbarGroup>
            <ToolbarItem>
              <Button variant="primary" onClick={onCreateGroup}>
                Create VM group
              </Button>
            </ToolbarItem>
            <ToolbarItem align={{ default: "alignEnd" }}>
              <Pagination
                itemCount={total}
                perPage={pageSize}
                page={page}
                onSetPage={(_event, newPage) => onPageChange(newPage, pageSize)}
                onPerPageSelect={(_event, newPerPage) =>
                  onPageChange(1, newPerPage)
                }
                variant="top"
                isCompact
              />
            </ToolbarItem>
          </ToolbarContent>
        </Toolbar>
      </StackItem>
      <StackItem>
        <Table aria-label="VM groups" variant="compact">
          <Thead>
            <Tr>
              <Th>Group name</Th>
              <Th>Virtual machines</Th>
              <Th>Labels</Th>
              <Th>Created on</Th>
              <Th>
                <Flex
                  spaceItems={{ default: "spaceItemsXs" }}
                  alignItems={{ default: "alignItemsCenter" }}
                  display={{ default: "inlineFlex" }}
                >
                  <FlexItem>Last updated</FlexItem>
                  <FlexItem>
                    <Tooltip content="When the group name, filter, or membership was last changed.">
                      <InfoCircleIcon aria-label="Last updated information" />
                    </Tooltip>
                  </FlexItem>
                </Flex>
              </Th>
              <Th screenReaderText="Actions" />
            </Tr>
          </Thead>
          <Tbody>
            {loading ? (
              <Tr>
                <Td colSpan={TABLE_COLUMN_COUNT}>
                  <AppEmptyState
                    titleText="Loading groups"
                    icon={Spinner}
                    wrapInBullseye={false}
                  />
                </Td>
              </Tr>
            ) : showWelcomeEmpty ? (
              <Tr>
                <Td colSpan={TABLE_COLUMN_COUNT}>
                  <AppEmptyState
                    headingLevel="h2"
                    titleText="No virtual machine groups yet"
                    body="Create virtual machine groups to generate targeted assessment reports and enhanced VM management."
                    icon={DesktopIcon}
                  >
                    <EmptyStateFooter>
                      <EmptyStateActions>
                        <Button variant="primary" onClick={onCreateGroup}>
                          Create VM group
                        </Button>
                      </EmptyStateActions>
                    </EmptyStateFooter>
                  </AppEmptyState>
                </Td>
              </Tr>
            ) : groups.length === 0 ? (
              <Tr>
                <Td colSpan={TABLE_COLUMN_COUNT}>
                  <AppEmptyState
                    titleText="No groups match the current filters"
                    body="Try adjusting your filters or clear all filters."
                    icon={SearchIcon}
                  />
                </Td>
              </Tr>
            ) : (
              groups.map((group) => (
                <Tr key={group.id}>
                  <Td dataLabel="Group name">
                    <Link to={`/report/groups/${group.id}?tab=vms`}>
                      {group.name}
                    </Link>
                  </Td>
                  <Td dataLabel="Virtual machines">
                    {formatVmCount(group.vmCount)}
                  </Td>
                  <Td dataLabel="Labels">
                    {formatGroupLabelsCell(
                      parseVmLabelsFromGroupFilter(group.filter),
                    )}
                  </Td>
                  <Td dataLabel="Created on">
                    {formatCreatedDate(group.createdAt)}
                  </Td>
                  <Td dataLabel="Last updated">
                    {formatUpdatedDate(group.updatedAt)}
                  </Td>
                  <Td isActionCell>
                    <Dropdown
                      isOpen={openMenuGroupId === group.id}
                      onOpenChange={(isOpen) =>
                        setOpenMenuGroupId(isOpen ? group.id : null)
                      }
                      onSelect={() => setOpenMenuGroupId(null)}
                      toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
                        <MenuToggle
                          ref={toggleRef}
                          variant="plain"
                          onClick={() =>
                            setOpenMenuGroupId((current) =>
                              current === group.id ? null : group.id,
                            )
                          }
                          isExpanded={openMenuGroupId === group.id}
                          aria-label={`Actions for ${group.name}`}
                        >
                          <EllipsisVIcon />
                        </MenuToggle>
                      )}
                      popperProps={{ position: "right" }}
                    >
                      <DropdownList>
                        <DropdownItem
                          key="edit"
                          onClick={() => {
                            setOpenMenuGroupId(null);
                            onEditGroupName(group);
                          }}
                        >
                          Edit group name
                        </DropdownItem>
                        <DropdownItem
                          key="delete"
                          onClick={() => {
                            setOpenMenuGroupId(null);
                            onDeleteGroup(group);
                          }}
                        >
                          Delete group
                        </DropdownItem>
                      </DropdownList>
                    </Dropdown>
                  </Td>
                </Tr>
              ))
            )}
          </Tbody>
        </Table>
      </StackItem>
    </Stack>
  );
};

GroupsTable.displayName = "GroupsTable";
