import { css } from "@emotion/css";
import {
  Alert,
  AlertActionCloseButton,
  Button,
  Content,
  ContentVariants,
  Flex,
  FlexItem,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Stack,
  StackItem,
  Tab,
  TabContent,
  Tabs,
  TabTitleText,
} from "@patternfly/react-core";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { DefaultApiInterface } from "../../../../api/agentApi";
import { TechnologyPreviewBadge } from "../../../../common/components/TechnologyPreviewBadge";
import {
  useDeleteApplianceRuleMutation,
  useGetApplianceRulesQuery,
  useSaveApplianceRuleMutation,
  useSetApplianceRuleActiveMutation,
} from "../../../../store/api/applianceRulesEndpoints";
import { useGetApplianceUnmatchedVmsQuery } from "../../../../store/api/vmsEndpoints";
import { getSdkErrorMessage } from "../../../../store/baseQuery";
import {
  APPLIANCES_SUBTAB_PARAM,
  REPORT_TAB,
  setTabParam,
} from "../../reportTabNavigation";
import type { ApplianceRule, ApplianceRuleRequest } from "./applianceRulesApi";
import {
  type ApplianceOverview,
  buildRuleMatchingVmCounts,
} from "./appliancesApi";
import { EditApplianceRuleFormModal } from "./CreateApplianceRuleModals";
import { DetectedAppliancesTab } from "./DetectedAppliancesTab";
import { DetectionRulesTab } from "./DetectionRulesTab";

const APPLIANCES_SUBTAB = {
  detected: "detected",
  rules: "rules",
} as const;

const h2TitleStyle = css`
  margin-block-end: var(--pf-v6-c-content--h2--MarginBlockEnd);
`;

type AppliancesSubTab =
  (typeof APPLIANCES_SUBTAB)[keyof typeof APPLIANCES_SUBTAB];

interface AppliancesViewProps {
  appliances: ApplianceOverview[];
  loading?: boolean;
  error?: string | null;
  isActive?: boolean;
  agentApi?: DefaultApiInterface;
  vmScopeExpression?: string;
  /** When set, unmatched VMs load from the group rule-evidences API. */
  groupId?: string;
  selectedApplianceName?: string | null;
  onClearSelectedAppliance?: () => void;
  onNavigateToVm?: (vmId: string) => void;
  onViewInVmList?: (applianceName: string) => void;
}

export const AppliancesView: React.FC<AppliancesViewProps> = ({
  appliances,
  loading = false,
  error = null,
  isActive = false,
  agentApi,
  vmScopeExpression,
  groupId,
  selectedApplianceName = null,
  onClearSelectedAppliance,
  onNavigateToVm,
  onViewInVmList,
}) => {
  const detectedSubTabRef = useRef<HTMLElement>(null);
  const rulesSubTabRef = useRef<HTMLElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeSubTab, setActiveSubTab] = useState<AppliancesSubTab>(() =>
    searchParams.get(APPLIANCES_SUBTAB_PARAM) === APPLIANCES_SUBTAB.rules
      ? APPLIANCES_SUBTAB.rules
      : APPLIANCES_SUBTAB.detected,
  );
  const [editingRule, setEditingRule] = useState<ApplianceRule | null>(null);
  const [rulePendingDelete, setRulePendingDelete] =
    useState<ApplianceRule | null>(null);
  const [rulePendingDisable, setRulePendingDisable] =
    useState<ApplianceRule | null>(null);
  const [rulesPendingBulkDisable, setRulesPendingBulkDisable] = useState<
    ApplianceRule[]
  >([]);
  const [rulesPendingBulkDelete, setRulesPendingBulkDelete] = useState<
    ApplianceRule[]
  >([]);
  const [rulesSelectionResetToken, setRulesSelectionResetToken] = useState(0);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const bumpRulesSelectionReset = useCallback(() => {
    setRulesSelectionResetToken((token) => token + 1);
  }, []);

  useEffect(() => {
    const subtab = searchParams.get(APPLIANCES_SUBTAB_PARAM);
    if (subtab === APPLIANCES_SUBTAB.rules) {
      setActiveSubTab(APPLIANCES_SUBTAB.rules);
    } else if (subtab === APPLIANCES_SUBTAB.detected) {
      setActiveSubTab(APPLIANCES_SUBTAB.detected);
    }
  }, [searchParams]);

  const handleSubTabSelect = useCallback(
    (
      _event: React.MouseEvent | React.KeyboardEvent,
      tabIndex: string | number,
    ) => {
      const nextTab = tabIndex as AppliancesSubTab;
      setActiveSubTab(nextTab);
      const nextParams = new URLSearchParams(searchParams);
      setTabParam(nextParams, REPORT_TAB.appliances);
      if (nextTab === APPLIANCES_SUBTAB.rules) {
        nextParams.set(APPLIANCES_SUBTAB_PARAM, APPLIANCES_SUBTAB.rules);
      } else {
        nextParams.set(APPLIANCES_SUBTAB_PARAM, APPLIANCES_SUBTAB.detected);
      }
      setSearchParams(nextParams, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const rulesEnabled = Boolean(agentApi);
  const {
    data: rulesData,
    isFetching: rulesFetching,
    error: rulesQueryError,
  } = useGetApplianceRulesQuery(undefined, { skip: !rulesEnabled });
  const rulesList = rulesData ?? [];
  const rulesError = rulesQueryError
    ? getSdkErrorMessage(rulesQueryError, "Failed to load appliance rules.")
    : null;

  const rulesSubTabActive = activeSubTab === APPLIANCES_SUBTAB.rules;
  const detectedSubTabActive = activeSubTab === APPLIANCES_SUBTAB.detected;
  const unmatchedQueryArg = useMemo(
    () => ({ scopeExpression: vmScopeExpression, groupId }),
    [groupId, vmScopeExpression],
  );
  const shouldLoadUnmatched =
    Boolean(agentApi) &&
    (rulesSubTabActive || (isActive && detectedSubTabActive));
  const {
    currentData: unmatchedVmsResult,
    isFetching: unmatchedVmsFetching,
    error: unmatchedVmsQueryError,
    refetch: refetchUnmatchedVms,
  } = useGetApplianceUnmatchedVmsQuery(unmatchedQueryArg, {
    skip: !shouldLoadUnmatched,
  });
  const unmatchedVmsError = unmatchedVmsQueryError
    ? getSdkErrorMessage(
        unmatchedVmsQueryError,
        "Failed to load unmatched virtual machines.",
      )
    : null;

  const ruleMatchingVmCounts = useMemo(
    () => buildRuleMatchingVmCounts(appliances),
    [appliances],
  );

  const [saveRule, { isLoading: isSavingRule }] =
    useSaveApplianceRuleMutation();
  const [deleteRule, { isLoading: isDeletingRule }] =
    useDeleteApplianceRuleMutation();
  const [setRuleActive, { isLoading: isUpdatingRuleActive }] =
    useSetApplianceRuleActiveMutation();

  const handleRequestSetRuleActive = useCallback(
    (rule: ApplianceRule, active: boolean) => {
      setMutationError(null);
      if (!rule.id) {
        return;
      }
      if (active) {
        void setRuleActive({ ruleId: rule.id, active: true })
          .unwrap()
          .then(() => {
            setSuccessMessage(`Rule "${rule.name}" is enabled.`);
            bumpRulesSelectionReset();
          })
          .catch((err) => {
            setMutationError(
              getSdkErrorMessage(err, "Failed to enable appliance rule."),
            );
          });
        return;
      }
      setRulePendingDisable(rule);
    },
    [bumpRulesSelectionReset, setRuleActive],
  );

  const handleRequestBulkDisable = useCallback((selected: ApplianceRule[]) => {
    const toDisable = selected.filter((rule) => rule.active);
    if (toDisable.length === 0) {
      return;
    }
    setMutationError(null);
    setRulesPendingBulkDisable(toDisable);
  }, []);

  const handleRequestBulkEnable = useCallback(
    async (selected: ApplianceRule[]) => {
      const toEnable = selected.filter((rule) => !rule.active && rule.id);
      if (toEnable.length === 0) {
        return;
      }
      setMutationError(null);
      try {
        await Promise.all(
          toEnable.map((rule) =>
            setRuleActive({ ruleId: rule.id as string, active: true }).unwrap(),
          ),
        );
        setSuccessMessage(
          toEnable.length === 1
            ? `Rule "${toEnable[0]?.name}" is enabled.`
            : `${toEnable.length} rules are enabled.`,
        );
        bumpRulesSelectionReset();
      } catch (err) {
        setMutationError(
          getSdkErrorMessage(err, "Failed to enable appliance rules."),
        );
      }
    },
    [bumpRulesSelectionReset, setRuleActive],
  );

  const handleRequestBulkDelete = useCallback((selected: ApplianceRule[]) => {
    const customRules = selected.filter(
      (rule) => rule.kind === "custom" && rule.id,
    );
    if (customRules.length === 0) {
      return;
    }
    setMutationError(null);
    setRulesPendingBulkDelete(customRules);
  }, []);

  const handleConfirmDisable = useCallback(async () => {
    if (!rulePendingDisable?.id) {
      return;
    }
    setMutationError(null);
    try {
      await setRuleActive({
        ruleId: rulePendingDisable.id,
        active: false,
      }).unwrap();
      setSuccessMessage(`Rule "${rulePendingDisable.name}" is disabled.`);
      setRulePendingDisable(null);
      bumpRulesSelectionReset();
    } catch (err) {
      setMutationError(
        getSdkErrorMessage(err, "Failed to disable appliance rule."),
      );
    }
  }, [bumpRulesSelectionReset, rulePendingDisable, setRuleActive]);

  const handleConfirmBulkDisable = useCallback(async () => {
    if (rulesPendingBulkDisable.length === 0) {
      return;
    }
    setMutationError(null);
    try {
      await Promise.all(
        rulesPendingBulkDisable.map((rule) =>
          setRuleActive({ ruleId: rule.id as string, active: false }).unwrap(),
        ),
      );
      const count = rulesPendingBulkDisable.length;
      setSuccessMessage(
        count === 1
          ? `Rule "${rulesPendingBulkDisable[0]?.name}" is disabled.`
          : `${count} rules are disabled.`,
      );
      setRulesPendingBulkDisable([]);
      bumpRulesSelectionReset();
    } catch (err) {
      setMutationError(
        getSdkErrorMessage(err, "Failed to disable appliance rules."),
      );
    }
  }, [bumpRulesSelectionReset, rulesPendingBulkDisable, setRuleActive]);

  const handleConfirmBulkDelete = useCallback(async () => {
    if (rulesPendingBulkDelete.length === 0) {
      return;
    }
    setMutationError(null);
    try {
      await Promise.all(
        rulesPendingBulkDelete.map((rule) =>
          deleteRule({ ruleId: rule.id as string }).unwrap(),
        ),
      );
      const count = rulesPendingBulkDelete.length;
      setSuccessMessage(
        count === 1
          ? `Rule "${rulesPendingBulkDelete[0]?.name}" was deleted.`
          : `${count} custom rules were deleted.`,
      );
      setRulesPendingBulkDelete([]);
      bumpRulesSelectionReset();
    } catch (err) {
      setMutationError(
        getSdkErrorMessage(err, "Failed to delete appliance rules."),
      );
    }
  }, [bumpRulesSelectionReset, deleteRule, rulesPendingBulkDelete]);

  const handleSaveRule = useCallback(
    async (request: ApplianceRuleRequest, ruleId?: string) => {
      setMutationError(null);
      try {
        await saveRule({ request, ruleId }).unwrap();
        setEditingRule(null);
      } catch (err) {
        setMutationError(
          getSdkErrorMessage(err, "Failed to save appliance rule."),
        );
        throw err;
      }
    },
    [saveRule],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!rulePendingDelete?.id) {
      return;
    }
    setMutationError(null);
    try {
      await deleteRule({ ruleId: rulePendingDelete.id }).unwrap();
      setRulePendingDelete(null);
      setSuccessMessage(`Rule "${rulePendingDelete.name}" was deleted.`);
      bumpRulesSelectionReset();
    } catch (err) {
      setMutationError(
        getSdkErrorMessage(err, "Failed to delete appliance rule."),
      );
    }
  }, [bumpRulesSelectionReset, deleteRule, rulePendingDelete]);

  const formInitialRequest = useMemo(() => {
    if (!editingRule) {
      return null;
    }
    return {
      name: editingRule.name,
      vendor: editingRule.vendor,
      category: editingRule.category,
      osv_verdict: editingRule.osv_verdict,
      max_confidence: editingRule.max_confidence,
      min_matched: editingRule.min_matched,
      conditions: editingRule.conditions,
    } satisfies ApplianceRuleRequest;
  }, [editingRule]);

  return (
    <>
      <Stack hasGutter>
        <StackItem>
          <Flex
            alignItems={{ default: "alignItemsCenter" }}
            spaceItems={{ default: "spaceItemsSm" }}
            className={h2TitleStyle}
          >
            <FlexItem>
              <Content component={ContentVariants.h2}>Appliances</Content>
            </FlexItem>
            <FlexItem>
              <TechnologyPreviewBadge />
            </FlexItem>
          </Flex>
          <Content component={ContentVariants.p}>
            Appliances are virtual machines that provide a dedicated product or
            service. Review detected appliances to help plan your migration.
          </Content>
        </StackItem>

        {successMessage ? (
          <StackItem>
            <Alert
              variant="success"
              title={successMessage}
              isInline
              actionClose={
                <AlertActionCloseButton
                  onClose={() => setSuccessMessage(null)}
                />
              }
            />
          </StackItem>
        ) : null}

        <StackItem>
          <Tabs
            activeKey={activeSubTab}
            onSelect={handleSubTabSelect}
            aria-label="Appliances views"
            tabListAriaLabel="Appliances views"
            isSubtab
            variant="secondary"
          >
            <Tab
              eventKey={APPLIANCES_SUBTAB.detected}
              title={<TabTitleText>Detection results</TabTitleText>}
              tabContentId="appliances-subtab-detected"
              tabContentRef={detectedSubTabRef}
            />
            <Tab
              eventKey={APPLIANCES_SUBTAB.rules}
              title={<TabTitleText>Detection rules</TabTitleText>}
              tabContentId="appliances-subtab-rules"
              tabContentRef={rulesSubTabRef}
            />
          </Tabs>
        </StackItem>

        <StackItem>
          <TabContent
            activeKey={activeSubTab}
            eventKey={APPLIANCES_SUBTAB.detected}
            id="appliances-subtab-detected"
            ref={detectedSubTabRef}
            hidden={activeSubTab !== APPLIANCES_SUBTAB.detected}
          >
            <DetectedAppliancesTab
              appliances={appliances}
              rules={rulesList}
              loading={loading}
              error={error}
              unmatchedVmCount={unmatchedVmsResult?.unmatchedVmCount ?? 0}
              unmatchedVms={unmatchedVmsResult?.unmatchedVms ?? []}
              unmatchedLoading={unmatchedVmsFetching}
              unmatchedError={unmatchedVmsError}
              onRetryUnmatched={() => {
                void refetchUnmatchedVms();
              }}
              agentApi={agentApi}
              vmScopeExpression={vmScopeExpression}
              selectedApplianceName={selectedApplianceName}
              onClearSelectedAppliance={onClearSelectedAppliance}
              onNavigateToVm={onNavigateToVm}
              onViewInVmList={onViewInVmList}
            />
          </TabContent>

          <TabContent
            activeKey={activeSubTab}
            eventKey={APPLIANCES_SUBTAB.rules}
            id="appliances-subtab-rules"
            ref={rulesSubTabRef}
            hidden={activeSubTab !== APPLIANCES_SUBTAB.rules}
          >
            <DetectionRulesTab
              rules={rulesList}
              ruleMatchingVmCounts={ruleMatchingVmCounts}
              matchingVmCountsLoading={loading}
              loading={rulesFetching}
              selectionResetToken={rulesSelectionResetToken}
              error={
                rulesError ??
                (rulesEnabled
                  ? null
                  : "Appliance rules require agent API access.")
              }
              onEditRuleWithForm={(rule) => {
                setEditingRule(rule);
                setMutationError(null);
              }}
              onDeleteRule={(rule) => {
                setMutationError(null);
                setRulePendingDelete(rule);
              }}
              onRequestSetRuleActive={handleRequestSetRuleActive}
              onRequestBulkDisable={handleRequestBulkDisable}
              onRequestBulkEnable={handleRequestBulkEnable}
              onRequestBulkDelete={handleRequestBulkDelete}
            />
          </TabContent>
        </StackItem>
      </Stack>

      {agentApi && editingRule && formInitialRequest && editingRule.id ? (
        <EditApplianceRuleFormModal
          isOpen
          isSubmitting={isSavingRule}
          error={mutationError}
          initialRequest={formInitialRequest}
          ruleId={editingRule.id}
          onClose={() => {
            setEditingRule(null);
            setMutationError(null);
          }}
          onSubmit={handleSaveRule}
        />
      ) : null}

      <Modal
        isOpen={rulePendingDelete !== null}
        onClose={() => setRulePendingDelete(null)}
        variant="small"
        aria-labelledby="delete-appliance-rule-title"
      >
        <ModalHeader
          title="Delete custom rule"
          titleIconVariant="warning"
          labelId="delete-appliance-rule-title"
        />
        <ModalBody>
          <Stack hasGutter>
            {mutationError ? (
              <StackItem>
                <Alert variant="danger" title="Unable to delete rule" isInline>
                  {mutationError}
                </Alert>
              </StackItem>
            ) : null}
            <StackItem>
              Delete custom rule <strong>{rulePendingDelete?.name}</strong>?
              This cannot be undone.
            </StackItem>
          </Stack>
        </ModalBody>
        <ModalFooter>
          <Button
            variant="danger"
            isLoading={isDeletingRule}
            onClick={() => void handleConfirmDelete()}
          >
            Delete
          </Button>
          <Button variant="link" onClick={() => setRulePendingDelete(null)}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>

      <Modal
        isOpen={rulePendingDisable !== null}
        onClose={() => setRulePendingDisable(null)}
        variant="small"
        aria-labelledby="disable-appliance-rule-title"
      >
        <ModalHeader
          title="Disable rule?"
          titleIconVariant="warning"
          labelId="disable-appliance-rule-title"
        />
        <ModalBody>
          Disabling <strong>{rulePendingDisable?.name}</strong> removes it from
          appliance analysis. Enable it again to include it in the next
          detection run.
        </ModalBody>
        <ModalFooter>
          <Button
            variant="danger"
            isLoading={isUpdatingRuleActive}
            onClick={() => void handleConfirmDisable()}
          >
            Disable rule
          </Button>
          <Button variant="link" onClick={() => setRulePendingDisable(null)}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>

      <Modal
        isOpen={rulesPendingBulkDisable.length > 0}
        onClose={() => setRulesPendingBulkDisable([])}
        variant="small"
        aria-labelledby="bulk-disable-appliance-rules-title"
      >
        <ModalHeader
          title={`Disable ${rulesPendingBulkDisable.length} rules?`}
          titleIconVariant="warning"
          labelId="bulk-disable-appliance-rules-title"
        />
        <ModalBody>
          Disabling the selected rules removes them from appliance analysis.
          Enable them again to include them in the next detection run.
        </ModalBody>
        <ModalFooter>
          <Button
            variant="danger"
            isLoading={isUpdatingRuleActive}
            onClick={() => void handleConfirmBulkDisable()}
          >
            Disable rules
          </Button>
          <Button variant="link" onClick={() => setRulesPendingBulkDisable([])}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>

      <Modal
        isOpen={rulesPendingBulkDelete.length > 0}
        onClose={() => setRulesPendingBulkDelete([])}
        variant="small"
        aria-labelledby="bulk-delete-appliance-rules-title"
      >
        <ModalHeader
          title={
            rulesPendingBulkDelete.length === 1
              ? "Delete custom rule"
              : `Delete ${rulesPendingBulkDelete.length} custom rules`
          }
          titleIconVariant="warning"
          labelId="bulk-delete-appliance-rules-title"
        />
        <ModalBody>
          {rulesPendingBulkDelete.length === 1 ? (
            <>
              Delete rule <strong>{rulesPendingBulkDelete[0]?.name}</strong>?
              This cannot be undone.
            </>
          ) : (
            <>Delete the selected custom rules? This cannot be undone.</>
          )}
        </ModalBody>
        <ModalFooter>
          <Button
            variant="danger"
            isLoading={isDeletingRule}
            onClick={() => void handleConfirmBulkDelete()}
          >
            Delete
          </Button>
          <Button variant="link" onClick={() => setRulesPendingBulkDelete([])}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
};

AppliancesView.displayName = "AppliancesView";
