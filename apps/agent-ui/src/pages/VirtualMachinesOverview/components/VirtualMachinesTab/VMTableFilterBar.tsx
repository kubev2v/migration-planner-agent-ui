import ColumnManagementModal from "@patternfly/react-component-groups/dist/dynamic/ColumnManagementModal";
import {
  Button,
  Checkbox,
  Dropdown,
  DropdownItem,
  DropdownList,
  MenuToggle,
  type MenuToggleElement,
  ToolbarGroup,
  ToolbarItem,
} from "@patternfly/react-core";
import { RhUiColumnsIcon } from "@patternfly/react-icons";
import type React from "react";
import { AttributeValueFilter } from "../../../../common/components/attribute-value-filter";
import type { VMTableVariantUI } from "./vmTableShared";
import type { VMTableLogic } from "./vmTableTypes";

export interface VMTableFilterBarProps {
  logic: VMTableLogic;
  variantUI: VMTableVariantUI;
  selectedVMs: Set<string>;
  onSelectionChange?: (selected: Set<string>) => void;
  onFetchAllVmIds?: (
    filters: import("./vmFilters").VMFilters,
  ) => Promise<string[]>;
}

export const VMTableFilterBar: React.FC<VMTableFilterBarProps> = ({
  logic,
  variantUI,
  selectedVMs,
  onSelectionChange,
  onFetchAllVmIds,
}) => {
  const {
    pageVmIds,
    allPageSelected,
    totalMatchingCount,
    handleSelectAllMatching,
    isBulkSelectOpen,
    setIsBulkSelectOpen,
    isSelectingAll,
    filterAttributes,
    isColumnModalOpen,
    setIsColumnModalOpen,
    columnManagementData,
    handleApplyColumns,
  } = logic;

  const { showManageColumns } = variantUI;

  return (
    <>
      {onSelectionChange && (
        <ToolbarItem>
          <Dropdown
            isOpen={isBulkSelectOpen}
            onOpenChange={setIsBulkSelectOpen}
            toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
              <MenuToggle
                ref={toggleRef}
                onClick={() => setIsBulkSelectOpen(!isBulkSelectOpen)}
                variant="default"
                splitButtonItems={[
                  <Checkbox
                    key="select-page"
                    id="select-page-vms"
                    isChecked={
                      allPageSelected
                        ? true
                        : selectedVMs.size > 0
                          ? null
                          : false
                    }
                    onChange={(_event, checked) => {
                      if (checked) {
                        onSelectionChange(new Set(pageVmIds));
                      } else {
                        onSelectionChange(new Set());
                      }
                    }}
                    aria-label="Select VMs on this page"
                  />,
                ]}
              />
            )}
          >
            <DropdownList>
              <DropdownItem
                key="select-none"
                onClick={() => {
                  onSelectionChange(new Set());
                  setIsBulkSelectOpen(false);
                }}
              >
                Select none (0 items)
              </DropdownItem>
              <DropdownItem
                key="select-page"
                onClick={() => {
                  onSelectionChange(new Set(pageVmIds));
                  setIsBulkSelectOpen(false);
                }}
              >
                Select page ({pageVmIds.length} items)
              </DropdownItem>
              <DropdownItem
                key="select-all"
                isDisabled={!onFetchAllVmIds || isSelectingAll}
                onClick={() => {
                  void handleSelectAllMatching();
                }}
              >
                {isSelectingAll
                  ? "Selecting all..."
                  : `Select all (${totalMatchingCount} items)`}
              </DropdownItem>
            </DropdownList>
          </Dropdown>
        </ToolbarItem>
      )}

      <ToolbarGroup variant="filter-group">
        <ToolbarItem>
          <AttributeValueFilter
            attributes={filterAttributes}
            defaultActiveAttributeId="name"
          />
        </ToolbarItem>

        {showManageColumns && (
          <ToolbarItem>
            <Button
              variant="control"
              icon={<RhUiColumnsIcon />}
              onClick={() => setIsColumnModalOpen(true)}
              aria-label="Manage columns"
            />
          </ToolbarItem>
        )}
      </ToolbarGroup>
      <ColumnManagementModal
        isOpen={isColumnModalOpen}
        onClose={() => setIsColumnModalOpen(false)}
        appliedColumns={columnManagementData}
        applyColumns={handleApplyColumns}
      />
    </>
  );
};

VMTableFilterBar.displayName = "VMTableFilterBar";
