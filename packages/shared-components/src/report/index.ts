export {
  AddRvtoolsFilesButton,
  type AddRvtoolsFilesButtonProps,
  MAX_RVTOOLS_FILES,
} from "./AddRvtoolsFilesButton.js";
export {
  CARD_EMPTY_STATE_DESCRIPTION,
  CardEmptyState,
  type CardEmptyStateProps,
} from "./CardEmptyState.js";
export {
  ChartDownloadButton,
  ChartHeaderActions,
} from "./ChartDownloadButton.js";
export {
  type BuildHtmlDocument,
  type BuildPdfDocument,
  type CaptureChartElement,
  ChartExportProvider,
  type ChartExportProviderProps,
  type EncodeChartPng,
  type ZipChartFiles,
} from "./ChartExportProvider.js";
export { ChartExportSurface } from "./ChartExportSurface.js";
export {
  ClustersOverview,
  type ClustersOverviewProps,
  type InventoryDataLike,
} from "./ClustersOverview.js";
export {
  CpuAndMemoryOverview,
  type CpuAndMemoryOverviewProps,
} from "./CpuAndMemoryOverview.js";
export {
  CHART_EXPORT_CAPTURING_ATTR,
  CHART_EXPORT_HIDE_ATTR,
  CHART_EXPORT_SCROLL_ATTR,
  type ChartCaptureSource,
  type ChartExportFile,
  type ChartExportMeta,
  type ChartExportView,
  canvasToBlob,
  chartExportHideProps,
  chartExportRootStyle,
  chartExportScrollProps,
  chartExportViewsFromLabels,
  chartPngFilename,
  downloadBlob,
  type PdfTextPage,
  type PdfTextPageItem,
  type RegisteredChart,
  releaseCanvas,
  restoreChartExportViews,
  shouldIgnoreChartExportElement,
  slugifyExportName,
  sortRegisteredChartsByDocumentOrder,
  toBulkChartCaptureSources,
  waitForChartExportPaint,
} from "./chartExport.js";
export {
  type ChartExportApi,
  type ChartExportFormat,
  type DownloadPdfOptions,
  useChartExport,
  useRegisterChart,
} from "./chartExportContext.js";
export {
  getChartExportFilename,
  getChartZipFilename,
  getDatedChartExportBasename,
} from "./chartExportFilenames.js";
export {
  type ChartExportChartGroup,
  type ChartExportSelectionOptions,
  resolveRegisteredChartGroups,
} from "./chartExportSelection.js";
export {
  chartColorFailure,
  chartColorSuccess,
  REPORT_CARD_EMPTY_STATE_TITLES,
} from "./constants.js";
export {
  DashboardEmptyStateBase,
  type DashboardEmptyStateBaseProps,
} from "./DashboardEmptyStateBase.js";
export { DatastoreBackingDeviceDetails } from "./DatastoreBackingDeviceDetails.js";
export { dashboardStyles } from "./dashboardStyles.js";
export {
  EmptySearchResults,
  type EmptySearchResultsProps,
} from "./EmptySearchResults.js";
export {
  ErrorTable,
  type ErrorTableProps,
  type MigrationIssueLike,
} from "./ErrorTable.js";
export {
  EsxiHostHardwareDetails,
  type EsxiHostHardwareDetailsProps,
} from "./EsxiHostHardwareDetails.js";
export {
  buildEsxiHostHardwareRows,
  type EsxiHostHardwareLike,
  type EsxiHostHardwareRow,
  formatHostMemoryGiB,
} from "./esxiHostHardwareModel.js";
export {
  FeatureStatusBadge,
  type FeatureStatusBadgeProps,
} from "./FeatureStatusBadge.js";
export {
  formatGroupLabelsCell,
  parseVmLabelsFromGroupFilter,
} from "./groupFilterLabels.js";
export {
  HostPowerStates,
  type HostPowerStatesProps,
} from "./HostPowerStates.js";
export {
  type HostLike,
  HostsOverview,
  type HostsOverviewProps,
} from "./HostsOverview.js";
export {
  buildHtmlFromCharts,
  buildHtmlReport,
  escapeHtml,
  type HtmlReportImage,
} from "./htmlExport.js";
export {
  InfrastructureSummary,
  type InfrastructureSummaryProps,
} from "./InfrastructureSummary.js";
export {
  type InventoryDetailsInfra,
  InventoryDetailsPanel,
  type InventoryDetailsPanelProps,
} from "./InventoryDetailsPanel.js";
export {
  InventoryDetailsView,
  type InventoryDetailsViewProps,
} from "./InventoryDetailsView.js";
export { InventoryReportCardTitle } from "./InventoryReportCardTitle.js";
export type {
  ClusterDetailRow,
  ClusterDetailsModel,
  FeatureStatus,
  HostCapability,
  InfrastructureSummaryModel,
  InventoryCluster,
  InventoryDatastore,
  InventoryHost,
  InventoryInfra,
  InventoryNetwork,
  InventoryVms,
  NetworkLabel,
} from "./infrastructureSummaryModel.js";
export {
  booleanToFeatureStatus,
  buildClusterDetailRows,
  buildClusterDetails,
  buildInfrastructureSummary,
  countVCenters,
  formatVSphereVersion,
  hostCapabilityStatus,
  visibleNetworks,
  vsanStatus,
} from "./infrastructureSummaryModel.js";
export {
  inventoryTableScroll,
  tableFullWidthStyle,
} from "./inventoryReportStyles.js";
export {
  canCopyToClipboard,
  copyToClipboard,
} from "./migration-recommendations/clipboard.js";
export {
  getRecommendationToolCards,
  getRecommendationToolDescription,
  getRecommendationToolTitle,
  isRecommendationToolAvailable,
  RECOMMENDATION_TOOL_CARDS,
} from "./migration-recommendations/constants.js";
export { estimationFormToParams } from "./migration-recommendations/estimationFormParams.js";
export { groupRecommendationFilterExpression } from "./migration-recommendations/filterExpressions.js";
export {
  MigrationRecommendationsPanel,
  type MigrationRecommendationsPanelProps,
} from "./migration-recommendations/MigrationRecommendationsPanel.js";
export {
  MigrationRecommendationsView,
  type MigrationRecommendationsViewProps,
} from "./migration-recommendations/MigrationRecommendationsView.js";
export {
  disabledToolCardStyle,
  RecommendationToolsLanding,
  type RecommendationToolsLandingProps,
  toolCardStyle,
} from "./migration-recommendations/RecommendationToolsLanding.js";
export {
  type RecommendationToolComponent,
  RecommendationToolsRouter,
  type RecommendationToolsRouterProps,
} from "./migration-recommendations/RecommendationToolsRouter.js";
export type { RecommendationScopedToolProps } from "./migration-recommendations/scopedRecommendationToolProps.js";
export {
  ArchitectureToolView,
  type ArchitectureToolViewModelState,
  type ArchitectureToolViewProps,
} from "./migration-recommendations/tools/ArchitectureToolView.js";
export type {
  ClusterRequirementsResponseLike,
  ClusterSizingLike,
  InventoryTotalsLike,
  OptimizationStatusLike,
  ResourceConsumptionLike,
  SavingsLike,
} from "./migration-recommendations/tools/architecture/clusterRequirementsResponseLike.js";
export { SizingInputForm } from "./migration-recommendations/tools/architecture/SizingInputForm.js";
export {
  SizingResult,
  type SizingResultProps,
} from "./migration-recommendations/tools/architecture/SizingResult.js";
export {
  CLUSTER_MODE_OPTIONS,
  CONTROL_PLANE_CPU_OPTIONS,
  CONTROL_PLANE_MEMORY_OPTIONS,
  CONTROL_PLANE_OPTIONS,
  CPU_OPTIONS,
  CPU_OVERCOMMIT_OPTIONS,
  DEFAULT_FORM_VALUES,
  DEFAULT_WORKLOAD_FORM_VALUES,
  HA_OPTIONS,
  MEMORY_OPTIONS,
  MEMORY_OVERCOMMIT_OPTIONS,
  SMT_THREADS_MAX,
  SMT_THREADS_MIN,
  WORKER_NODE_PRESETS,
} from "./migration-recommendations/tools/architecture/sizingConstants.js";
export {
  formatNumber,
  formatRatio,
  getCpuOvercommitLabel,
  getMemoryOvercommitLabel,
} from "./migration-recommendations/tools/architecture/sizingFormatters.js";
export {
  type ClusterMode,
  type HAReplicaCount,
  isControlPlaneOnlyClusterMode,
  type MemoryOvercommitRatio,
  type OvercommitRatio,
  type SizingFormValues,
  type WorkerNodePreset,
  type WorkloadFormValues,
} from "./migration-recommendations/tools/architecture/sizingFormTypes.js";
export { UtilizationComparisonCards } from "./migration-recommendations/tools/architecture/UtilizationComparisonCards.js";
export {
  getUtilizationComparisonData,
  type UtilizationComparisonData,
} from "./migration-recommendations/tools/architecture/utilizationComparisonData.js";
export {
  computeEffectiveCpu,
  computeEffectiveMemory,
  formatUtilizationPercent,
  getOptimizationStatusMessage,
  hasUtilizationComparison,
  type UtilizationComparisonResponse,
} from "./migration-recommendations/tools/architecture/utilizationSizing.js";
export {
  ComplexityToolView,
  type ComplexityToolViewModelState,
  type ComplexityToolViewProps,
} from "./migration-recommendations/tools/ComplexityToolView.js";
export {
  ComplexityResult,
  type ComplexityResultProps,
} from "./migration-recommendations/tools/complexity/ComplexityResult.js";
export {
  COMPLEXITY_COLORS,
  COMPLEXITY_LABELS,
} from "./migration-recommendations/tools/complexity/complexityConstants.js";
export type {
  ComplexityDiskScoreEntryLike,
  ComplexityOSNameEntryLike,
  MigrationComplexityResponseLike,
  MigrationEstimationByComplexityResponseLike,
  OsDiskEstimationEntryLike,
} from "./migration-recommendations/tools/complexity/complexityTypes.js";
export { MigrationComplexityHelpPopover } from "./migration-recommendations/tools/complexity/MigrationComplexityHelpPopover.js";
export { OsComplexityChart } from "./migration-recommendations/tools/complexity/OsComplexityChart.js";
export {
  limitOsChartData,
  OS_CHART_MAX_BARS,
  sortComplexityOsData,
} from "./migration-recommendations/tools/complexity/osComplexityChartData.js";
export {
  type RecommendationPhase,
  RecommendationTemplate,
} from "./migration-recommendations/tools/RecommendationTemplate.js";
export {
  RecommendationToolActions,
  type RecommendationToolActionsProps,
} from "./migration-recommendations/tools/RecommendationToolActions.js";
export {
  TimeEstimationToolView,
  type TimeEstimationToolViewModelState,
  type TimeEstimationToolViewProps,
} from "./migration-recommendations/tools/TimeEstimationToolView.js";
export {
  ToolLayout,
  type ToolLayoutProps,
} from "./migration-recommendations/tools/ToolLayout.js";
export type {
  EstimationDetailLike,
  MigrationEstimationResponseLike,
  SchemaEstimationResultLike,
} from "./migration-recommendations/tools/time-estimation/migrationEstimationResponseLike.js";
export { TimeEstimationForm } from "./migration-recommendations/tools/time-estimation/TimeEstimationForm.js";
export {
  generateTimeEstimationPlainText,
  TimeEstimationResult,
  type TimeEstimationResultProps,
} from "./migration-recommendations/tools/time-estimation/TimeEstimationResult.js";
export {
  DEFAULT_ESTIMATION_FORM_VALUES,
  ESTIMATION_SLIDER_LIMITS,
} from "./migration-recommendations/tools/time-estimation/timeEstimationConstants.js";
export type { EstimationFormValues } from "./migration-recommendations/tools/time-estimation/timeEstimationFormTypes.js";
export {
  type ParsedAssumption,
  parsePostMigrationChecks,
  parseStorageOffload,
  parseStorageTransfer,
} from "./migration-recommendations/tools/time-estimation/timeParsingUtils.js";
export {
  durationToHours,
  formatDuration,
  formatHumanDuration,
  parseDuration,
} from "./migration-recommendations/tools/time-estimation/timeUtils.js";
export { MigrationTimelineChart } from "./migration-recommendations/tools/timeline/MigrationTimelineChart.js";
export { MigrationTimelineHeader } from "./migration-recommendations/tools/timeline/MigrationTimelineHeader.js";
export {
  MigrationTimelineToolView,
  type MigrationTimelineToolViewProps,
} from "./migration-recommendations/tools/timeline/MigrationTimelineToolView.js";
export {
  calculateMigrationTimelineData,
  type MigrationTimelineCalculation,
  type MigrationTimelineMonthData,
} from "./migration-recommendations/tools/timeline/migrationTimelineModel.js";
export type {
  RecommendationToolCard,
  RecommendationToolCatalogOptions,
  RecommendationToolId,
} from "./migration-recommendations/types.js";
export {
  NetworkAdaptersInventoryDetails,
  type NetworkAdaptersInventoryDetailsProps,
} from "./NetworkAdaptersInventoryDetails.js";
export {
  NetworkingInventoryDetails,
  type NetworkingInventoryDetailsProps,
} from "./NetworkingInventoryDetails.js";
export {
  type NetworkInfraLike,
  type NetworkLike,
  NetworkOverview,
  type NetworkOverviewProps,
  type NicCountHistogram,
  type NicCountSummary,
} from "./NetworkOverview.js";
export {
  buildNetworkAdaptersInventoryTableRows,
  filterNetworkAdapterRowsBySearch,
  formatAdapterText,
  formatAdapterVlan,
  formatAddressList,
  type InventoryNetworkAdapterLike,
  NETWORK_ADAPTER_NOT_REPORTED,
  NETWORK_ADAPTER_VLAN_UNKNOWN,
  type NetworkAdaptersInventoryTableRow,
} from "./networkAdaptersInventoryModel.js";
export {
  buildNetworkingInventorySummary,
  buildNetworkingInventoryTableRows,
  type InventoryNetworkRowLike,
  type NetworkingInventorySummary,
  type NetworkingInventoryTableRow,
} from "./networkingInventoryModel.js";
export { OSBarChart, OSDistribution } from "./OSDistribution.js";
export { OsSupportTiersHelpPopover } from "./OsSupportTiersHelpPopover.js";
export { OsUpgradeNotice } from "./OsUpgradeNotice.js";
export {
  OsNameCell,
  OsUpgradeRecommendationPopover,
} from "./OsUpgradeRecommendationPopover.js";
export type {
  OSDistributionEntry,
  SupportTierBadgeStyle,
} from "./osSupportTier.js";
export {
  getSupportTierBadgeColor,
  getSupportTierBadgeInlineStyle,
  getSupportTierDefinition,
  getSupportTierLegendLabel,
  getSupportTierSortOrder,
  hasOsUpgradeNotice,
  ORDERED_SUPPORT_TIERS,
  resolveSupportTier,
  SUPPORT_TIER_BADGE_COLORS,
  SUPPORT_TIER_BADGE_INLINE_STYLES,
  SUPPORT_TIER_DEFINITIONS,
  SUPPORT_TIER_LABELS,
  SUPPORT_TIER_LEARN_MORE_URL,
  SupportTier,
} from "./osSupportTier.js";
export {
  ASSESSMENT_REPORT_PDF_CHART_IDS,
  type BuildOverviewPdfExportSectionTreeOptions,
  buildAgentUiPdfExportSectionTree,
  buildOfflineAnalyzerPdfExportSectionTree,
  buildOverviewPdfExportSectionTree,
  INVENTORY_DETAILS_PDF_CHART_IDS,
  PDF_EXPORT_TAB_SECTION_IDS,
  REPORT_TAB_PDF_CHART_IDS,
} from "./overviewPdfExportSections.js";
export {
  PdfExportModal,
  type PdfExportModalProps,
} from "./PdfExportModal.js";
export { default as PopoverIcon } from "./PopoverIcon.js";
export {
  PowerStateCard,
  type PowerStateCardProps,
} from "./PowerStateCard.js";
export {
  buildPdfFromChartGroups,
  buildPdfFromCharts,
  type PdfChartDocumentGroup,
} from "./pdfExport.js";
export {
  collectAvailablePdfExportLeafIds,
  collectPdfExportLeafIds,
  collectPdfExportLeaves,
  countSelectedPdfExportLeaves,
  countSelectedPdfExportLeavesForAvailability,
  filterRegisteredChartsByChartIds,
  isPdfExportLeafAvailable,
  orderRegisteredChartsByChartIds,
  type PdfExportChartGroupSelection,
  type PdfExportSectionDefinition,
  type PdfExportSectionNode,
  pdfExportGroupSelectionState,
  pdfExportSelectionToChartGroups,
  pdfExportSelectionToChartIds,
  prunePdfExportSectionTree,
  togglePdfExportSectionSelection,
} from "./pdfExportSections.js";
export {
  type PdfExportSegment,
  sliceCanvas,
  splitSegmentForPageHeight,
} from "./pdfPage.js";
export type { PowerStateChartModel } from "./powerStates.js";
export {
  buildHostPowerStateChart,
  buildVmPowerStateChart,
  HOST_POWER_COLORS,
  VM_POWER_COLORS,
} from "./powerStates.js";
export {
  ReportCollectionMetadata,
  type ReportCollectionMetadataProps,
} from "./ReportCollectionMetadata.js";
export {
  ExportReportButton,
  type ExportReportButtonProps,
  ReportExportMenu,
  type ReportExportMenuProps,
} from "./ReportExportMenu.js";
export { ReportTable, type ReportTableProps } from "./ReportTable.js";
export {
  ReportTabPdfExportSurface,
  type ReportTabPdfExportSurfaceProps,
} from "./ReportTabPdfExportSurface.js";
export {
  MIGRATION_RECOMMENDATION_PDF_EXPORT_NOTE,
  RECOMMENDATION_PDF_CHART_IDS,
  RecommendationResultsExportSurface,
} from "./recommendationPdfExport.js";
export {
  formatReportCollectionLineTimestamp,
  formatReportTimestamp,
  REPORT_DATA_COLLECTED_HELP,
  REPORT_DATA_COLLECTED_TOOLTIP,
  REPORT_LAST_UPDATED_HELP,
  REPORT_LAST_UPDATED_TOOLTIP,
  type ReportTimestampSource,
  resolveReportTimestamps,
} from "./reportCollectionTimestamps.js";
export {
  type ReportExportOption,
  type ReportExportSection,
  type StandardReportExportHandlers,
  type StandardReportExportOptionsConfig,
  standardReportExportOptions,
} from "./reportExportOptions.js";
export { StorageCapacitySummaryBar } from "./StorageCapacitySummaryBar.js";
export {
  StorageDatastoreDetails,
  type StorageDatastoreDetailsProps,
} from "./StorageDatastoreDetails.js";
export {
  type StorageDiskTierData,
  StorageOverview,
  type StorageOverviewProps,
} from "./StorageOverview.js";
export { SupportTierBadge } from "./SupportTierBadge.js";
export {
  buildStorageCapacitySummary,
  buildStorageDatastoreRows,
  type DatastoreInventoryLike,
  filterStorageDatastoreRows,
  formatCapacityGiB,
  formatDatastoreDisplayName,
  getDatastoreFilterOptions,
  STORAGE_DATASTORE_FILTER_ALL,
  type StorageCapacitySummary,
  type StorageDatastoreFilters,
  type StorageDatastoreRow,
} from "./storageDatastoreModel.js";
export {
  ALL_TIERS_FILTER,
  type OsBarChartViewModel,
  type OsTableRow,
  useOsBarChartViewModel,
} from "./useOsBarChartViewModel.js";
export {
  type UseOverviewChartExportModalOptions,
  type UseOverviewPdfExportModalOptions,
  useOverviewChartExportModal,
  useOverviewPdfExportModal,
} from "./useOverviewChartExportModal.js";
export {
  VCenterClusterDetails,
  type VCenterClusterDetailsProps,
} from "./VCenterClusterDetails.js";
export {
  type IssuesBreakdownLike,
  VMMigrationStatus,
  type VMMigrationStatusProps,
} from "./VMMigrationStatus.js";
export {
  VmPowerStates,
  type VmPowerStatesProps,
} from "./VmPowerStates.js";
export {
  WarningsTable,
  type WarningsTableProps,
} from "./WarningsTable.js";
export { zipChartPngs } from "./zipChartPngs.js";
