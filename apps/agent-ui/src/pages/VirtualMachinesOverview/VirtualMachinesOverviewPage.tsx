import {
  buildAgentUiPdfExportSectionTree,
  ChartExportProvider,
  InventoryDetailsPanel,
  InventoryDetailsView,
  MigrationRecommendationsPanel,
  NetworkingInventoryDetails,
  PdfExportModal,
  REPORT_TAB_PDF_CHART_IDS,
  type RecommendationToolId,
  ReportCollectionMetadata,
  useOverviewChartExportModal,
} from "@openshift-migration-advisor/shared-components";
import {
  Alert,
  Content,
  Flex,
  FlexItem,
  MenuToggle,
  type MenuToggleElement,
  PageSection,
  Select,
  SelectList,
  SelectOption,
  Stack,
  StackItem,
  Tab,
  TabContent,
  TabContentBody,
  Tabs,
  TabTitleText,
} from "@patternfly/react-core";
import { InboxIcon } from "@patternfly/react-icons";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { getAgentApiClient } from "../../api/agentApiClient";
import { ApplianceVersionStatus } from "../../common/ApplianceVersionStatus";
import { AppEmptyState } from "../../common/components/index";
import { DiscoveryStatus } from "../../common/DiscoveryStatus";
import { useListCollectionsQuery } from "../../store/api/comparisonEndpoints";
import {
  useGetAppliancesQuery,
  useGetApplicationsQuery,
  useGetClusterUtilizationQuery,
  useGetInventoryQuery,
  useGetVMFilterOptionsQuery,
  useGetVMsQuery,
} from "../../store/api/vmsEndpoints";
import { getSdkErrorMessage } from "../../store/baseQuery";
import {
  buildRecommendationScopeExpression,
  ENABLED_RECOMMENDATION_TOOL_IDS,
  RECOMMENDATION_TOOLS,
} from "../MigrationRecommendations";
import {
  buildClusterViewModel,
  type ClusterOption,
  getFleetHeaderCounts,
} from "./clusterView";
import { AppliancesView } from "./components/ApplicationsTab/AppliancesView";
import { ApplicationsView } from "./components/ApplicationsTab/ApplicationsView";
import { Dashboard } from "./components/Dashboard/Dashboard";
import { ExportCsvModal } from "./components/Export/ExportCsvModal";
import { useExportInventory } from "./components/Export/useExportInventory";
import { VirtualMachinesView } from "./components/VirtualMachinesTab/VirtualMachinesView";
import { VMUtilizationMetrics } from "./components/VirtualMachinesTab/VMUtilizationMetrics";
import {
  buildScopedVmByExpression,
  filtersToSearchParams,
  hasActiveFilters,
  scopeSelectionExpression,
  searchParamsToFilters,
  type VMFilters,
} from "./components/VirtualMachinesTab/vmFilters";
import {
  vmsTabContentBodyStyle,
  vmsTabContentStyle,
  vmsTabsStackItemStyle,
} from "./components/VirtualMachinesTab/vmTableShared";
import type { VMTableFilterOptions } from "./components/VirtualMachinesTab/vmTableTypes";
import { Header } from "./Header";
import {
  buildInventoryDetailsPanelModel,
  buildNetworkingInventoryModel,
} from "./inventoryDetailsViewModel";
import { getInventoryAggregateView } from "./inventoryParsing";
import { OverviewUpdateAvailableAlert } from "./OverviewUpdateAvailableAlert";
import { OverviewReportHeader, ReportPageHeader } from "./ReportPageHeader";
import {
  buildAppliancesTabUrl,
  buildApplicationsTabUrl,
  buildInventoryDetailsTabUrl,
  buildOverviewTabUrl,
  buildRecommendationsTabUrl,
  buildVmDetailUrl,
  buildVmsTabUrl,
  clearRecommendationToolParam,
  clearVmFilterParams,
  getClusterParam,
  getRecommendationToolParam,
  getVcenterParam,
  REPORT_TAB,
  resolveReportTab,
  setClusterParam,
  setRecommendationToolParam,
  setTabParam,
  setVcenterParam,
} from "./reportTabNavigation";
import { usePrepareOverviewPdfExport } from "./usePrepareOverviewPdfExport";
import { normalizeVirtualMachines } from "./virtualMachineParsing";

const EMPTY_FILTER_OPTIONS: VMTableFilterOptions = {
  clusters: [],
  datacenters: [],
  concernLabels: [],
  concernCategories: [],
  vmLabels: [],
  vsphereTags: [],
  groups: [],
  applications: [],
  guestOs: [],
  osConfigs: [],
  osTools: [],
};

export const ReportContainer: React.FC = () => (
  <ChartExportProvider>
    <ReportContainerInner />
  </ChartExportProvider>
);

ReportContainer.displayName = "ReportContainer";

const ReportContainerInner: React.FC = () => {
  const agentApi = getAgentApiClient();
  const { data: collections } = useListCollectionsQuery();
  const hasCollectionData = (collections?.length ?? 0) > 0;
  const newestCollectionId = collections?.[0]?.id;
  const latestCollectionCreatedAt = collections?.[0]?.createdAt;
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const locationSearchParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search],
  );
  const selectedClusterId = getClusterParam(searchParams);
  const selectedVcenterId = getVcenterParam(searchParams);
  const [isClusterSelectOpen, setIsClusterSelectOpen] = useState(false);
  const [isVcenterSelectOpen, setIsVcenterSelectOpen] = useState(false);

  // VM pagination state (client-only; the query keys on these values)
  const [vmsPage, setVmsPage] = useState(1);
  const [vmsPageSize, setVmsPageSize] = useState(20);
  const [vmsSortFields, setVmsSortFields] = useState<string[]>([]);
  const [pdfExportPrefetch, setPdfExportPrefetch] = useState({
    applications: false,
    appliances: false,
  });

  const overviewTabRef = useRef<HTMLElement>(null);
  const inventoryDetailsTabRef = useRef<HTMLElement>(null);
  const vmsTabRef = useRef<HTMLElement>(null);
  const applicationsTabRef = useRef<HTMLElement>(null);
  const appliancesTabRef = useRef<HTMLElement>(null);
  const recommendationsTabRef = useRef<HTMLElement>(null);

  const initialVMFilters = useMemo(
    () => searchParamsToFilters(searchParams),
    [searchParams],
  );

  const handleNavigateToVMFilters = useCallback(
    (filters: VMFilters) => {
      setVmsPage(1);
      const newParams = filtersToSearchParams(filters);
      setTabParam(newParams, REPORT_TAB.vms);
      setClusterParam(newParams, getClusterParam(searchParams));
      setVcenterParam(newParams, getVcenterParam(searchParams));
      setSearchParams(newParams, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handleClearSelectedApplication = useCallback(() => {
    setSearchParams(buildApplicationsTabUrl(searchParams), { replace: true });
  }, [searchParams, setSearchParams]);

  const handleClearSelectedAppliance = useCallback(() => {
    setSearchParams(buildAppliancesTabUrl(searchParams), { replace: true });
  }, [searchParams, setSearchParams]);

  const handleViewApplicationInVmList = useCallback(
    (applicationName: string) => {
      handleNavigateToVMFilters({ applications: [applicationName] });
    },
    [handleNavigateToVMFilters],
  );

  const handleOpenRecommendationTool = useCallback(
    (toolId: RecommendationToolId) => {
      const params = buildRecommendationsTabUrl(locationSearchParams);
      setRecommendationToolParam(params, toolId);
      navigate(
        { pathname: location.pathname, search: params.toString() },
        { replace: true },
      );
    },
    [location.pathname, locationSearchParams, navigate],
  );

  const handleCloseRecommendationTool = useCallback(() => {
    const params = new URLSearchParams(searchParams);
    clearRecommendationToolParam(params);
    setSearchParams(params, { replace: true });
  }, [searchParams, setSearchParams]);

  const selectedApplicationName = searchParams.get("application");
  const selectedApplianceName = searchParams.get("appliance");

  const activeTab: string | number = resolveReportTab(
    locationSearchParams,
    hasActiveFilters(initialVMFilters),
  );
  const selectedRecommendationTool =
    getRecommendationToolParam(locationSearchParams);

  useEffect(() => {
    if (
      !selectedRecommendationTool ||
      locationSearchParams.get("tab") === "recommendations"
    ) {
      return;
    }
    const params = buildRecommendationsTabUrl(locationSearchParams);
    navigate(
      { pathname: location.pathname, search: params.toString() },
      { replace: true },
    );
  }, [
    location.pathname,
    locationSearchParams,
    navigate,
    selectedRecommendationTool,
  ]);

  // --- Server data (RTK Query) ---------------------------------------------
  // The assessment inventory drives the dashboard, the header counts and the
  // gating of the whole page (loading / error / no-inventory states).
  const {
    data: inventoryResult,
    isLoading: inventoryLoading,
    error: inventoryError,
  } = useGetInventoryQuery({ selectedVcenterId });

  const inventory = inventoryResult?.inventory ?? null;
  const vcenters = inventoryResult?.vcenters ?? [];
  const showVcenterSelect = vcenters.length > 1;

  const reportTimestampSource = useMemo(
    () => ({
      collectionTime: inventory?.collection_time ?? undefined,
      inventoryBuiltAt: inventory?.created_at ?? undefined,
      collectionCreatedAt: latestCollectionCreatedAt ?? undefined,
    }),
    [inventory, latestCollectionCreatedAt],
  );

  useEffect(() => {
    if (!showVcenterSelect || vcenters.length === 0) {
      return;
    }
    if (
      selectedVcenterId !== "all" &&
      !vcenters.some((v) => v.id === selectedVcenterId)
    ) {
      const params = new URLSearchParams(searchParams);
      setVcenterParam(params, "all");
      setSearchParams(params, { replace: true });
    }
  }, [
    showVcenterSelect,
    vcenters,
    selectedVcenterId,
    searchParams,
    setSearchParams,
  ]);

  const clusterScopeId = useMemo(() => {
    if (!inventory) {
      return "all";
    }
    const aggregateView = getInventoryAggregateView(inventory);
    return buildClusterViewModel({
      infra: aggregateView.infra,
      vms: aggregateView.vms,
      clusters: aggregateView.clusters,
      selectedClusterId,
    }).selectionId;
  }, [inventory, selectedClusterId]);

  // Per-cluster usage stats only; there is no aggregate across clusters, so the
  // query is skipped for the "all" scope. `currentData` (not `data`) is used so a
  // previously selected cluster's value doesn't linger when switching scopes.
  const { currentData: utilizationMetrics } = useGetClusterUtilizationQuery(
    clusterScopeId,
    { skip: clusterScopeId === "all" },
  );

  const { data: filterOptionsData } = useGetVMFilterOptionsQuery(undefined, {
    skip: activeTab !== REPORT_TAB.vms || !inventory,
  });
  const availableFilterOptions = filterOptionsData ?? EMPTY_FILTER_OPTIONS;

  const byExpression = useMemo(
    () =>
      buildScopedVmByExpression(
        initialVMFilters,
        clusterScopeId,
        selectedVcenterId,
      ),
    [initialVMFilters, clusterScopeId, selectedVcenterId],
  );
  const clusterScopeExpression = scopeSelectionExpression(
    selectedVcenterId,
    clusterScopeId,
  );

  const { data: vmsData, isFetching: vmsFetching } = useGetVMsQuery(
    {
      byExpression,
      sort: vmsSortFields,
      page: vmsPage,
      pageSize: vmsPageSize,
    },
    {
      skip: activeTab !== REPORT_TAB.vms && activeTab !== REPORT_TAB.appliances,
    },
  );
  const vmsList = useMemo(
    () => normalizeVirtualMachines(vmsData?.virtualMachines),
    [vmsData],
  );
  const vmsTotalCount = vmsData?.total ?? 0;

  const {
    data: applicationsData,
    isFetching: applicationsFetching,
    error: applicationsQueryError,
  } = useGetApplicationsQuery(undefined, {
    skip:
      activeTab !== REPORT_TAB.applications && !pdfExportPrefetch.applications,
  });
  const applicationsList = applicationsData ?? [];
  const applicationsError = applicationsQueryError
    ? getSdkErrorMessage(applicationsQueryError, "Failed to load applications.")
    : null;

  const {
    data: appliancesData,
    isFetching: appliancesFetching,
    error: appliancesQueryError,
  } = useGetAppliancesQuery(byExpression, {
    skip: activeTab !== REPORT_TAB.appliances && !pdfExportPrefetch.appliances,
  });
  const appliancesList = appliancesData ?? [];
  const appliancesError = appliancesQueryError
    ? getSdkErrorMessage(appliancesQueryError, "Failed to load appliances.")
    : null;

  // A completed report invalidates the inventory/VM caches through the
  // collection-completion listener (see
  // `store/listeners/vmsInvalidationListeners.ts`), so the queries above refetch
  // on their own. The page only needs to reset its client-side pagination back
  // to the first page when a newer collection replaces the current one.
  const [pagedCollectionId, setPagedCollectionId] = useState<
    string | undefined
  >(newestCollectionId);
  useEffect(() => {
    if (newestCollectionId !== pagedCollectionId) {
      setPagedCollectionId(newestCollectionId);
      setVmsPage(1);
    }
  }, [newestCollectionId, pagedCollectionId]);

  const {
    isExportModalOpen,
    modalInitialFormat,
    showExport,
    exportError,
    isExporting,
    openExportModal,
    closeExportModal,
    clearExportError,
    confirmExport,
    exportJsonZip,
  } = useExportInventory(agentApi, {
    hasCollectionData,
    hasInventory: Boolean(inventory),
  });

  const pdfDocumentTitle = useMemo(() => {
    if (!inventory) {
      return "Virtual machines overview";
    }
    const aggregateView = getInventoryAggregateView(inventory);
    const view = buildClusterViewModel({
      infra: aggregateView.infra,
      vms: aggregateView.vms,
      clusters: aggregateView.clusters,
      selectedClusterId,
    });
    return `Virtual machines overview - ${view.selectionLabel}`;
  }, [inventory, selectedClusterId]);

  const pdfExportSectionTree = useMemo(
    () => buildAgentUiPdfExportSectionTree(ENABLED_RECOMMENDATION_TOOL_IDS),
    [],
  );

  const clearPdfExportPrefetch = useCallback(() => {
    setPdfExportPrefetch({
      applications: false,
      appliances: false,
    });
  }, []);

  const { preparePdfExport } = usePrepareOverviewPdfExport({
    applicationsFetching,
    appliancesFetching,
  });

  const {
    isOpen: isChartExportModalOpen,
    exportFormat: chartExportModalFormat,
    sectionTree: chartExportSections,
    availableChartIds: chartExportAvailableChartIds,
    openExportModal: openChartExportModal,
    closeModal: closeChartExportModal,
    confirmExport: confirmChartExport,
    isExporting: isChartExportBusy,
  } = useOverviewChartExportModal({
    documentTitle: pdfDocumentTitle,
    sectionTree: pdfExportSectionTree,
    onPrepareExport: async (chartIds) => {
      const prefetch = {
        applications: chartIds.includes(REPORT_TAB_PDF_CHART_IDS.applications),
        appliances: chartIds.includes(REPORT_TAB_PDF_CHART_IDS.appliances),
      };
      setPdfExportPrefetch(prefetch);
      await preparePdfExport(chartIds, prefetch);
    },
    onExportComplete: clearPdfExportPrefetch,
  });

  const vcenterSelectDisabled = !showVcenterSelect;

  const formatVcenterLabel = (id: string): string => {
    if (id.length <= 12) {
      return id;
    }
    return `${id.slice(0, 8)}…${id.slice(-4)}`;
  };

  const handleVcenterSelect = (
    _event: React.MouseEvent<Element, MouseEvent> | undefined,
    value: string | number | undefined,
  ): void => {
    if (typeof value === "string") {
      setVmsPage(1);
      const newParams = new URLSearchParams(searchParams);
      setVcenterParam(newParams, value);
      setClusterParam(newParams, "all");
      setTabParam(newParams, activeTab);
      newParams.delete("vmId");
      clearVmFilterParams(newParams);
      setSearchParams(newParams, { replace: true });
    }
    setIsVcenterSelectOpen(false);
  };

  if (inventoryLoading) {
    return (
      <PageSection hasBodyWrapper={false} isFilled>
        <Stack hasGutter>
          <StackItem>
            <ReportPageHeader />
          </StackItem>
          <StackItem>
            <DiscoveryStatus />
          </StackItem>
          <StackItem>
            <ReportCollectionMetadata
              collectionCreatedAt={latestCollectionCreatedAt ?? undefined}
            />
          </StackItem>
          <StackItem>
            <Header totalVMs={0} totalClusters={0} />
          </StackItem>
          <StackItem>
            <Content component="p">Loading inventory data...</Content>
          </StackItem>
        </Stack>
      </PageSection>
    );
  }

  if (inventoryError) {
    return (
      <PageSection hasBodyWrapper={false} isFilled>
        <Stack hasGutter>
          <StackItem>
            <ReportPageHeader />
          </StackItem>
          <StackItem>
            <DiscoveryStatus />
          </StackItem>
          <StackItem>
            <ReportCollectionMetadata
              collectionCreatedAt={latestCollectionCreatedAt ?? undefined}
            />
          </StackItem>
          <StackItem>
            <Header totalVMs={0} totalClusters={0} />
          </StackItem>
          <StackItem>
            <Alert variant="danger" title="Error loading inventory">
              {getSdkErrorMessage(inventoryError, "Failed to load data")}
            </Alert>
          </StackItem>
        </Stack>
      </PageSection>
    );
  }

  if (!inventory) {
    return (
      <PageSection hasBodyWrapper={false} isFilled>
        <Stack hasGutter>
          <StackItem>
            <ReportPageHeader />
          </StackItem>
          <StackItem>
            <DiscoveryStatus />
          </StackItem>
          <StackItem>
            <ReportCollectionMetadata
              collectionCreatedAt={latestCollectionCreatedAt ?? undefined}
            />
          </StackItem>
          <StackItem>
            <Header totalVMs={0} totalClusters={0} />
          </StackItem>
          <StackItem>
            <Alert variant="info" title="No inventory available">
              The inventory has not been collected yet. Please start the
              collector to gather information about your virtual machines.
            </Alert>
          </StackItem>
        </Stack>
      </PageSection>
    );
  }

  const aggregateView = getInventoryAggregateView(inventory);
  const clusterView = buildClusterViewModel({
    infra: aggregateView.infra,
    vms: aggregateView.vms,
    clusters: aggregateView.clusters,
    selectedClusterId,
  });
  const inventoryDetailsPanel = buildInventoryDetailsPanelModel(
    clusterView,
    inventory,
    selectedVcenterId,
  );
  const networkingInventory = buildNetworkingInventoryModel(clusterView);
  const { totalVMs, totalClusters } = getFleetHeaderCounts(aggregateView);

  const clusterSelectDisabled = clusterView.clusterOptions.length <= 1;
  const recommendationScopeExpression = buildRecommendationScopeExpression(
    selectedVcenterId,
    clusterScopeId,
  );

  const handleClusterSelect = (
    _event: React.MouseEvent<Element, MouseEvent> | undefined,
    value: string | number | undefined,
  ): void => {
    if (typeof value === "string") {
      setVmsPage(1);
      const newParams = new URLSearchParams(searchParams);
      setClusterParam(newParams, value);
      setTabParam(newParams, activeTab);
      newParams.delete("vmId");
      clearVmFilterParams(newParams);
      setSearchParams(newParams, { replace: true });
    }
    setIsClusterSelectOpen(false);
  };

  const handleTabSelect = (
    _event: React.MouseEvent<HTMLElement, MouseEvent>,
    tabIndex: string | number,
  ) => {
    let newParams: URLSearchParams;
    if (tabIndex === REPORT_TAB.inventoryDetails) {
      newParams = buildInventoryDetailsTabUrl(searchParams);
    } else if (tabIndex === REPORT_TAB.vms) {
      newParams = buildVmsTabUrl(searchParams);
      setVmsPage(1);
    } else if (tabIndex === REPORT_TAB.applications) {
      newParams = buildApplicationsTabUrl(searchParams);
    } else if (tabIndex === REPORT_TAB.appliances) {
      newParams = buildAppliancesTabUrl(searchParams);
    } else if (tabIndex === REPORT_TAB.recommendations) {
      newParams = buildRecommendationsTabUrl(searchParams);
    } else {
      newParams = buildOverviewTabUrl(searchParams);
    }
    setSearchParams(newParams, { replace: true });
  };

  const handleNavigateToVm = (vmId: string) => {
    setSearchParams(buildVmDetailUrl(searchParams, vmId));
    setVmsPage(1);
  };

  const handleFiltersChange = () => {
    // Filters are already in URL params via initialVMFilters
    // Reset to page 1 when filters change
    setVmsPage(1);
  };

  const handlePageChange = (page: number, pageSize: number) => {
    setVmsPage(page);
    setVmsPageSize(pageSize);
  };

  const handleSortChange = (sortFields: string[]) => {
    setVmsSortFields(sortFields);
  };

  const handleConcernClick = (concernLabel: string) => {
    const newParams = filtersToSearchParams({
      concernLabels: [concernLabel],
    });
    setTabParam(newParams, REPORT_TAB.vms);
    setClusterParam(newParams, getClusterParam(searchParams));
    setVcenterParam(newParams, getVcenterParam(searchParams));
    setSearchParams(newParams, { replace: true });
    setVmsPage(1);
  };

  return (
    <>
      <PageSection hasBodyWrapper={false}>
        <Stack hasGutter>
          <StackItem>
            <OverviewReportHeader
              showExport={showExport}
              onExportCsv={() => openExportModal("zip")}
              onExportXlsx={() => openExportModal("xlsx")}
              onExportJsonZip={() => {
                void exportJsonZip();
              }}
              onExportPdf={() => openChartExportModal("pdf")}
              onExportHtml={() => openChartExportModal("html")}
              onExportPng={() => openChartExportModal("png")}
              isInventoryExporting={isExporting && !isExportModalOpen}
              inventoryExportError={!isExportModalOpen ? exportError : null}
              onClearInventoryExportError={clearExportError}
              documentTitle={pdfDocumentTitle}
              enableHtml={clusterView.isAggregateView}
            />
          </StackItem>

          <StackItem>
            <DiscoveryStatus />
          </StackItem>

          <StackItem>
            <ApplianceVersionStatus />
          </StackItem>

          <StackItem>
            <OverviewUpdateAvailableAlert />
          </StackItem>

          <StackItem>
            <ReportCollectionMetadata {...reportTimestampSource} />
          </StackItem>

          <StackItem>
            <Header totalVMs={totalVMs} totalClusters={totalClusters} />
          </StackItem>

          {/* vCenter + cluster scope (multi-vCenter assessments list vCenters from the API). */}
          <StackItem>
            <Flex
              gap={{ default: "gapMd" }}
              alignItems={{ default: "alignItemsFlexStart" }}
              flexWrap={{ default: "wrap" }}
            >
              {showVcenterSelect ? (
                <FlexItem>
                  <Select
                    isScrollable
                    isOpen={isVcenterSelectOpen}
                    selected={
                      selectedVcenterId === "all" ||
                      vcenters.some((v) => v.id === selectedVcenterId)
                        ? selectedVcenterId
                        : "all"
                    }
                    onSelect={handleVcenterSelect}
                    onOpenChange={(isOpen: boolean) => {
                      if (!vcenterSelectDisabled) {
                        setIsVcenterSelectOpen(isOpen);
                      }
                    }}
                    toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
                      <MenuToggle
                        ref={toggleRef}
                        isExpanded={isVcenterSelectOpen}
                        onClick={() => {
                          if (!vcenterSelectDisabled) {
                            setIsVcenterSelectOpen((prev) => !prev);
                          }
                        }}
                        isDisabled={vcenterSelectDisabled}
                        style={{ minWidth: "320px" }}
                      >
                        {selectedVcenterId === "all"
                          ? "All vCenters"
                          : formatVcenterLabel(selectedVcenterId)}
                      </MenuToggle>
                    )}
                  >
                    <SelectList>
                      <SelectOption key="all" value="all">
                        All vCenters
                      </SelectOption>
                      {vcenters.map((vc) => (
                        <SelectOption key={vc.id} value={vc.id}>
                          {formatVcenterLabel(vc.id)}
                        </SelectOption>
                      ))}
                    </SelectList>
                  </Select>
                </FlexItem>
              ) : null}
              <FlexItem>
                <Select
                  isScrollable
                  isOpen={isClusterSelectOpen}
                  selected={clusterView.selectionId}
                  onSelect={handleClusterSelect}
                  onOpenChange={(isOpen: boolean) => {
                    if (!clusterSelectDisabled) setIsClusterSelectOpen(isOpen);
                  }}
                  toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
                    <MenuToggle
                      ref={toggleRef}
                      isExpanded={isClusterSelectOpen}
                      onClick={() => {
                        if (!clusterSelectDisabled) {
                          setIsClusterSelectOpen((prev) => !prev);
                        }
                      }}
                      isDisabled={clusterSelectDisabled}
                      style={{ minWidth: "422px" }}
                    >
                      {clusterView.selectionLabel}
                    </MenuToggle>
                  )}
                >
                  <SelectList>
                    {clusterView.clusterOptions.map((option: ClusterOption) => (
                      <SelectOption key={option.id} value={option.id}>
                        {option.label}
                      </SelectOption>
                    ))}
                  </SelectList>
                </Select>
              </FlexItem>
            </Flex>
          </StackItem>

          {utilizationMetrics && (
            <StackItem>
              <Content component="p">
                Total usage statistics{" "}
                <VMUtilizationMetrics
                  cpu={utilizationMetrics.cpu_avg}
                  disk={utilizationMetrics.disk}
                  ram={utilizationMetrics.mem_avg}
                />
              </Content>
            </StackItem>
          )}
        </Stack>
      </PageSection>

      <PageSection hasBodyWrapper={false} isFilled>
        <div className={vmsTabsStackItemStyle}>
          <Tabs activeKey={activeTab} onSelect={handleTabSelect}>
            <Tab
              eventKey={REPORT_TAB.overview}
              title={<TabTitleText>Assessment report</TabTitleText>}
              tabContentId="report-tab-overview"
              tabContentRef={overviewTabRef}
            />
            <Tab
              eventKey={REPORT_TAB.inventoryDetails}
              title={<TabTitleText>Inventory details</TabTitleText>}
              tabContentId="report-tab-inventory-details"
              tabContentRef={inventoryDetailsTabRef}
            />
            <Tab
              eventKey={REPORT_TAB.vms}
              title={<TabTitleText>Virtual Machines</TabTitleText>}
              tabContentId="report-tab-vms"
              tabContentRef={vmsTabRef}
            />
            <Tab
              eventKey={REPORT_TAB.applications}
              title={<TabTitleText>Applications</TabTitleText>}
              tabContentId="report-tab-applications"
              tabContentRef={applicationsTabRef}
            />
            <Tab
              eventKey={REPORT_TAB.appliances}
              title={<TabTitleText>Appliances</TabTitleText>}
              tabContentId="report-tab-appliances"
              tabContentRef={appliancesTabRef}
            />
            <Tab
              eventKey={REPORT_TAB.recommendations}
              title={<TabTitleText>Migration recommendations</TabTitleText>}
              tabContentId="report-tab-recommendations"
              tabContentRef={recommendationsTabRef}
            />
          </Tabs>

          {/* TabsContent */}
          <TabContent
            eventKey={REPORT_TAB.overview}
            id="report-tab-overview"
            ref={overviewTabRef}
            hidden={activeTab !== REPORT_TAB.overview}
          >
            <TabContentBody hasPadding>
              {clusterView.viewInfra && clusterView.viewVms ? (
                <Dashboard
                  key={`assessment-${clusterView.viewVms.total ?? 0}-${clusterView.selectionId}`}
                  infra={clusterView.viewInfra}
                  cpuCores={clusterView.cpuCores}
                  ramGB={clusterView.ramGB}
                  vms={clusterView.viewVms}
                  clusters={clusterView.viewClusters}
                  isAggregateView={clusterView.isAggregateView}
                  clusterFound={clusterView.clusterFound}
                  onConcernClick={handleConcernClick}
                  onNavigateToVMFilters={handleNavigateToVMFilters}
                />
              ) : (
                <AppEmptyState
                  titleText={
                    clusterView.isAggregateView
                      ? "This assessment does not have report data yet"
                      : "No data is available for the selected cluster"
                  }
                  body={
                    clusterView.isAggregateView
                      ? "Report data will appear here once inventory collection is complete."
                      : "Select a different cluster or check that inventory data has been collected."
                  }
                  icon={InboxIcon}
                  bullseyeStyle={{ minHeight: "240px" }}
                />
              )}
            </TabContentBody>
          </TabContent>

          <TabContent
            eventKey={REPORT_TAB.inventoryDetails}
            id="report-tab-inventory-details"
            ref={inventoryDetailsTabRef}
            hidden={activeTab !== REPORT_TAB.inventoryDetails}
          >
            <TabContentBody hasPadding>
              <InventoryDetailsView>
                {inventoryDetailsPanel && networkingInventory ? (
                  <Stack hasGutter>
                    <StackItem>
                      <InventoryDetailsPanel
                        key={inventoryDetailsPanel.key}
                        {...inventoryDetailsPanel.props}
                      />
                    </StackItem>
                    <StackItem>
                      <NetworkingInventoryDetails
                        key={networkingInventory.key}
                        networks={networkingInventory.networks}
                        scopeLabel={networkingInventory.scopeLabel}
                      />
                    </StackItem>
                  </Stack>
                ) : (
                  <AppEmptyState
                    titleText={
                      clusterView.isAggregateView
                        ? "Network inventory is not available yet"
                        : "No network data for the selected cluster"
                    }
                    body={
                      clusterView.isAggregateView
                        ? "Network inventory will appear here once collection completes."
                        : "Select a different cluster or verify that network data was collected."
                    }
                    icon={InboxIcon}
                    bullseyeStyle={{ minHeight: "240px" }}
                  />
                )}
              </InventoryDetailsView>
            </TabContentBody>
          </TabContent>

          <TabContent
            eventKey={REPORT_TAB.vms}
            id="report-tab-vms"
            ref={vmsTabRef}
            hidden={activeTab !== REPORT_TAB.vms}
            className={vmsTabContentStyle}
          >
            <TabContentBody hasPadding className={vmsTabContentBodyStyle}>
              <VirtualMachinesView
                key={`vms-${clusterView.selectionId}`}
                vms={vmsList}
                loading={vmsFetching}
                initialFilters={initialVMFilters}
                totalVMs={vmsTotalCount}
                currentPage={vmsPage}
                pageSize={vmsPageSize}
                onFiltersChange={handleFiltersChange}
                onPageChange={handlePageChange}
                onSortChange={handleSortChange}
                sortFields={vmsSortFields}
                availableFilterOptions={availableFilterOptions}
                agentApi={agentApi}
                scopedFilterExpression={clusterScopeExpression}
              />
            </TabContentBody>
          </TabContent>

          <TabContent
            eventKey={REPORT_TAB.applications}
            id="report-tab-applications"
            ref={applicationsTabRef}
            hidden={activeTab !== REPORT_TAB.applications}
          >
            <TabContentBody hasPadding>
              <ApplicationsView
                applications={applicationsList}
                loading={applicationsFetching}
                error={applicationsError}
                agentApi={agentApi}
                selectedApplicationName={selectedApplicationName}
                onClearSelectedApplication={handleClearSelectedApplication}
                onNavigateToVm={handleNavigateToVm}
                onViewInVmList={handleViewApplicationInVmList}
              />
            </TabContentBody>
          </TabContent>

          <TabContent
            eventKey={REPORT_TAB.appliances}
            id="report-tab-appliances"
            ref={appliancesTabRef}
            hidden={activeTab !== REPORT_TAB.appliances}
          >
            <TabContentBody hasPadding>
              <AppliancesView
                appliances={appliancesList}
                loading={appliancesFetching}
                error={appliancesError}
                isActive={activeTab === REPORT_TAB.appliances}
                agentApi={agentApi}
                vmScopeExpression={byExpression}
                selectedApplianceName={selectedApplianceName}
                onClearSelectedAppliance={handleClearSelectedAppliance}
                onNavigateToVm={handleNavigateToVm}
              />
            </TabContentBody>
          </TabContent>

          <TabContent
            eventKey={REPORT_TAB.recommendations}
            id="report-tab-recommendations"
            ref={recommendationsTabRef}
            hidden={activeTab !== REPORT_TAB.recommendations}
          >
            <TabContentBody hasPadding>
              <MigrationRecommendationsPanel
                selectedTool={selectedRecommendationTool}
                onSelectTool={handleOpenRecommendationTool}
                onBack={handleCloseRecommendationTool}
                isAggregateView={clusterView.isAggregateView}
                areToolsDisabled={!hasCollectionData || !inventory}
                scopeLabel={clusterView.selectionLabel}
                collectionId={newestCollectionId}
                filterExpression={recommendationScopeExpression}
                enabledToolIds={ENABLED_RECOMMENDATION_TOOL_IDS}
                tools={RECOMMENDATION_TOOLS}
              />
            </TabContentBody>
          </TabContent>
        </div>

        <ExportCsvModal
          isOpen={isExportModalOpen}
          initialFormat={modalInitialFormat}
          error={exportError}
          isExporting={isExporting}
          onClose={closeExportModal}
          onExport={confirmExport}
        />
        <PdfExportModal
          isOpen={isChartExportModalOpen}
          exportFormat={chartExportModalFormat}
          sections={chartExportSections}
          availableChartIds={chartExportAvailableChartIds}
          isExporting={isChartExportBusy}
          onClose={closeChartExportModal}
          onExport={confirmChartExport}
        />
      </PageSection>
    </>
  );
};

ReportContainerInner.displayName = "ReportContainerInner";
