import { css } from "@emotion/css";
import {
  Button,
  DrawerActions,
  DrawerCloseButton,
  DrawerHead,
  DrawerPanelBody,
  DrawerPanelContent,
  SearchInput,
  Title,
} from "@patternfly/react-core";
import { SearchIcon } from "@patternfly/react-icons";
import { Table, Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table";
import type React from "react";
import { useMemo, useState } from "react";
import { AppEmptyState } from "../../../../common/components";
import { getRuleDisplayName } from "./applianceRuleDisplay";
import type { ApplianceRule } from "./applianceRulesApi";
import {
  type ApplianceOverview,
  listVmsMatchingApplianceRule,
} from "./appliancesApi";
import { filterVmsBySearch } from "./applicationFilters";

const drawerPanelStyle = css`
  min-width: 640px;
  position: sticky;
  top: 0;
  align-self: flex-start;
  max-height: 100vh;
  overflow-y: auto;
`;

const searchStyle = css`
  min-width: 15rem;
  margin-bottom: var(--pf-t--global--spacer--md);
`;

interface RuleMatchingVmsDrawerProps {
  rule: ApplianceRule;
  appliances: ApplianceOverview[];
  onClose: () => void;
  onNavigateToVm?: (vmId: string) => void;
}

export const RuleMatchingVmsDrawer: React.FC<RuleMatchingVmsDrawerProps> = ({
  rule,
  appliances,
  onClose,
  onNavigateToVm,
}) => {
  const [vmSearch, setVmSearch] = useState("");
  const matchingVms = useMemo(
    () => listVmsMatchingApplianceRule(appliances, rule),
    [appliances, rule],
  );
  const filteredVms = useMemo(
    () => filterVmsBySearch(matchingVms, vmSearch),
    [matchingVms, vmSearch],
  );

  const title = `VMs matching ${getRuleDisplayName(rule)}`;

  return (
    <DrawerPanelContent className={drawerPanelStyle}>
      <DrawerHead>
        <Title headingLevel="h2" size="xl">
          {title}
        </Title>
        <DrawerActions>
          <DrawerCloseButton onClick={onClose} />
        </DrawerActions>
      </DrawerHead>
      <DrawerPanelBody>
        <SearchInput
          placeholder="Find by virtual machine name"
          value={vmSearch}
          onChange={(_event, value) => setVmSearch(value)}
          onClear={() => setVmSearch("")}
          className={searchStyle}
          aria-label="Find by virtual machine name"
        />

        {filteredVms.length === 0 ? (
          <AppEmptyState
            titleText={
              matchingVms.length === 0
                ? "No virtual machines match this rule"
                : "No virtual machines match this search criteria"
            }
            body={
              matchingVms.length === 0
                ? "Run detection again after enabling or changing this rule to refresh matches."
                : "Try a different search term or clear the search field."
            }
            icon={SearchIcon}
            wrapInBullseye={false}
          />
        ) : (
          <Table aria-label={title} variant="compact">
            <Thead>
              <Tr>
                <Th>Virtual machine name</Th>
              </Tr>
            </Thead>
            <Tbody>
              {filteredVms.map((vm) => (
                <Tr key={vm.id}>
                  <Td dataLabel="Virtual machine name">
                    {onNavigateToVm ? (
                      <Button
                        variant="link"
                        isInline
                        onClick={() => onNavigateToVm(vm.id)}
                      >
                        {vm.name}
                      </Button>
                    ) : (
                      vm.name
                    )}
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        )}
      </DrawerPanelBody>
    </DrawerPanelContent>
  );
};

RuleMatchingVmsDrawer.displayName = "RuleMatchingVmsDrawer";
