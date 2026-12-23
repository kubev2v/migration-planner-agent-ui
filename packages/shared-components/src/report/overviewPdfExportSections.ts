import {
  getRecommendationToolDescription,
  getRecommendationToolTitle,
} from "./migration-recommendations/constants.js";
import type { RecommendationToolId } from "./migration-recommendations/types.js";
import type { PdfExportSectionDefinition } from "./pdfExportSections.js";
import {
  MIGRATION_RECOMMENDATION_PDF_EXPORT_NOTE,
  RECOMMENDATION_PDF_CHART_IDS,
} from "./recommendationPdfExport.js";

/** Top-level PDF modal groups; one per report overview tab. */
export const PDF_EXPORT_TAB_SECTION_IDS = {
  assessment: "tab-assessment",
  inventoryDetails: "tab-inventory-details",
  applications: "tab-applications",
  appliances: "tab-appliances",
  migrationRecommendations: "tab-migration-recommendations",
} as const;

/** Chart export ids for assessment report cards (matches ChartExportSurface ids). */
export const ASSESSMENT_REPORT_PDF_CHART_IDS = {
  vmMigrationStatus: "vm-migration-status",
  osDistribution: "os-distribution",
  cpuMemory: "cpu-memory-overview",
  storage: "storage-overview",
  clusters: "clusters-overview",
  hosts: "hosts-overview",
  networks: "network-overview",
  warnings: "warnings-table",
  errors: "errors-table",
} as const;

/** Chart export ids for whole report tabs (table / list snapshots). */
export const REPORT_TAB_PDF_CHART_IDS = {
  applications: "applications-report",
  appliances: "appliances-report",
} as const;

export const INVENTORY_DETAILS_PDF_CHART_IDS = {
  infrastructure: "infrastructure-summary",
  clusters: "vcenter-cluster-details",
  hosts: "esxi-host-hardware-details",
  storage: "storage-datastore-details",
  networks: "networking-inventory-details",
} as const;

const ASSESSMENT_REPORT_SECTIONS: PdfExportSectionDefinition[] = [
  {
    id: ASSESSMENT_REPORT_PDF_CHART_IDS.vmMigrationStatus,
    label: "VM migration status",
    chartId: ASSESSMENT_REPORT_PDF_CHART_IDS.vmMigrationStatus,
    help: "Migration readiness breakdown and blocking issues.",
  },
  {
    id: ASSESSMENT_REPORT_PDF_CHART_IDS.osDistribution,
    label: "Operating systems",
    chartId: ASSESSMENT_REPORT_PDF_CHART_IDS.osDistribution,
    help: "Guest operating systems and Red Hat support tiers.",
  },
  {
    id: ASSESSMENT_REPORT_PDF_CHART_IDS.cpuMemory,
    label: "CPU & memory",
    chartId: ASSESSMENT_REPORT_PDF_CHART_IDS.cpuMemory,
    help: "Resource distribution across virtual machines.",
  },
  {
    id: ASSESSMENT_REPORT_PDF_CHART_IDS.storage,
    label: "Disks",
    chartId: ASSESSMENT_REPORT_PDF_CHART_IDS.storage,
    help: "Disk capacity tiers and shared disk usage.",
  },
  {
    id: ASSESSMENT_REPORT_PDF_CHART_IDS.clusters,
    label: "Clusters",
    chartId: ASSESSMENT_REPORT_PDF_CHART_IDS.clusters,
    help: "vSphere clusters in the fleet scope (fleet view only).",
  },
  {
    id: ASSESSMENT_REPORT_PDF_CHART_IDS.hosts,
    label: "Host distribution by model",
    chartId: ASSESSMENT_REPORT_PDF_CHART_IDS.hosts,
    help: "ESXi hosts grouped by hardware model.",
  },
  {
    id: ASSESSMENT_REPORT_PDF_CHART_IDS.networks,
    label: "Networks",
    chartId: ASSESSMENT_REPORT_PDF_CHART_IDS.networks,
    help: "Network topology and NIC distribution on the assessment report.",
  },
  {
    id: ASSESSMENT_REPORT_PDF_CHART_IDS.warnings,
    label: "Warnings",
    chartId: ASSESSMENT_REPORT_PDF_CHART_IDS.warnings,
    help: "Migration warnings that may require attention.",
  },
  {
    id: ASSESSMENT_REPORT_PDF_CHART_IDS.errors,
    label: "Errors",
    chartId: ASSESSMENT_REPORT_PDF_CHART_IDS.errors,
    help: "Blocking issues that prevent migration.",
  },
];

const INVENTORY_DETAILS_SECTIONS: PdfExportSectionDefinition[] = [
  {
    id: INVENTORY_DETAILS_PDF_CHART_IDS.infrastructure,
    label: "Infrastructure summary",
    chartId: INVENTORY_DETAILS_PDF_CHART_IDS.infrastructure,
    help: "Counts of clusters, hosts, VMs, datastores, and related inventory.",
  },
  {
    id: INVENTORY_DETAILS_PDF_CHART_IDS.clusters,
    label: "vCenter clusters",
    chartId: INVENTORY_DETAILS_PDF_CHART_IDS.clusters,
    help: "Cluster configuration in the selected scope (fleet view only).",
  },
  {
    id: INVENTORY_DETAILS_PDF_CHART_IDS.hosts,
    label: "ESXi host hardware",
    chartId: INVENTORY_DETAILS_PDF_CHART_IDS.hosts,
    help: "Host models, CPU, memory, and ESXi versions.",
  },
  {
    id: INVENTORY_DETAILS_PDF_CHART_IDS.storage,
    label: "Storage datastores",
    chartId: INVENTORY_DETAILS_PDF_CHART_IDS.storage,
    help: "Datastore capacity, type, and usage.",
  },
  {
    id: INVENTORY_DETAILS_PDF_CHART_IDS.networks,
    label: "Networking inventory",
    chartId: INVENTORY_DETAILS_PDF_CHART_IDS.networks,
    help: "Port groups, VLANs, and VM network assignments.",
  },
];

function buildMigrationRecommendationToolSections(
  enabledToolIds: RecommendationToolId[],
): PdfExportSectionDefinition[] {
  return enabledToolIds
    .filter(
      (toolId): toolId is keyof typeof RECOMMENDATION_PDF_CHART_IDS =>
        toolId in RECOMMENDATION_PDF_CHART_IDS,
    )
    .map((toolId) => ({
      id: `recommendation-tool-${toolId}`,
      label: getRecommendationToolTitle(toolId),
      chartId: RECOMMENDATION_PDF_CHART_IDS[toolId],
      help: `${getRecommendationToolDescription(toolId)} ${MIGRATION_RECOMMENDATION_PDF_EXPORT_NOTE}`,
    }));
}

const APPLICATIONS_TAB_SECTION: PdfExportSectionDefinition = {
  id: PDF_EXPORT_TAB_SECTION_IDS.applications,
  label: "Applications",
  help: "Discovered applications from the Applications tab.",
  children: [
    {
      id: REPORT_TAB_PDF_CHART_IDS.applications,
      label: "Applications list",
      chartId: REPORT_TAB_PDF_CHART_IDS.applications,
      help: "Applications and their virtual machine mappings.",
    },
  ],
};

const APPLIANCES_TAB_SECTION: PdfExportSectionDefinition = {
  id: PDF_EXPORT_TAB_SECTION_IDS.appliances,
  label: "Appliances",
  help: "Detected appliances from the Appliances tab.",
  children: [
    {
      id: REPORT_TAB_PDF_CHART_IDS.appliances,
      label: "Appliance detection results",
      chartId: REPORT_TAB_PDF_CHART_IDS.appliances,
      help: "Detected virtual appliances and matched detection rules.",
    },
  ],
};

/** Report tabs on the agent-ui virtual machines overview. */
export function buildAgentUiPdfExportSectionTree(
  enabledRecommendationToolIds: RecommendationToolId[],
): PdfExportSectionDefinition[] {
  const migrationTools = buildMigrationRecommendationToolSections(
    enabledRecommendationToolIds,
  );

  return [
    {
      id: PDF_EXPORT_TAB_SECTION_IDS.assessment,
      label: "Assessment report",
      help: "Dashboard cards on the Assessment report tab.",
      children: ASSESSMENT_REPORT_SECTIONS,
    },
    {
      id: PDF_EXPORT_TAB_SECTION_IDS.inventoryDetails,
      label: "Inventory details",
      help: "Infrastructure, host, storage, and network inventory on the Inventory details tab.",
      children: INVENTORY_DETAILS_SECTIONS,
    },
    APPLICATIONS_TAB_SECTION,
    APPLIANCES_TAB_SECTION,
    {
      id: PDF_EXPORT_TAB_SECTION_IDS.migrationRecommendations,
      label: "Migration recommendations",
      help: `Planning tools on the Migration recommendations tab. ${MIGRATION_RECOMMENDATION_PDF_EXPORT_NOTE}`,
      children: migrationTools,
    },
  ];
}

/** Report tabs on the offline-analyzer virtual machines overview. */
export function buildOfflineAnalyzerPdfExportSectionTree(
  enabledRecommendationToolIds: RecommendationToolId[],
): PdfExportSectionDefinition[] {
  const migrationTools = buildMigrationRecommendationToolSections(
    enabledRecommendationToolIds,
  );

  return [
    {
      id: PDF_EXPORT_TAB_SECTION_IDS.assessment,
      label: "Assessment report",
      help: "Dashboard cards on the Assessment report tab.",
      children: ASSESSMENT_REPORT_SECTIONS,
    },
    {
      id: PDF_EXPORT_TAB_SECTION_IDS.inventoryDetails,
      label: "Inventory details",
      help: "Infrastructure, host, storage, and network inventory on the Inventory details tab.",
      children: INVENTORY_DETAILS_SECTIONS,
    },
    {
      id: PDF_EXPORT_TAB_SECTION_IDS.migrationRecommendations,
      label: "Migration recommendations",
      help: `Planning tools on the Migration recommendations tab. ${MIGRATION_RECOMMENDATION_PDF_EXPORT_NOTE}`,
      children: migrationTools,
    },
  ];
}

/** @deprecated Use {@link buildAgentUiPdfExportSectionTree} or {@link buildOfflineAnalyzerPdfExportSectionTree}. */
export type BuildOverviewPdfExportSectionTreeOptions = {
  includeApplications?: boolean;
};

/** @deprecated Use app-specific builders instead. */
export function buildOverviewPdfExportSectionTree({
  includeApplications = false,
}: BuildOverviewPdfExportSectionTreeOptions = {}): PdfExportSectionDefinition[] {
  const sections: PdfExportSectionDefinition[] = [
    {
      id: PDF_EXPORT_TAB_SECTION_IDS.assessment,
      label: "Assessment report",
      children: ASSESSMENT_REPORT_SECTIONS,
    },
  ];

  if (includeApplications) {
    sections.push(APPLICATIONS_TAB_SECTION);
  }

  return sections;
}
