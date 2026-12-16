import { combineFilterExpressions } from "../../../Groups/utils/groupFilters";
import { parseVSphereTagFilterToken } from "../../virtualMachineParsing";

export interface VMFilters {
  hasIssues?: boolean;
  noIssues?: boolean;
  statuses?: string[];
  clusters?: string[];
  datacenters?: string[];
  networks?: string[];
  search?: string;
  /** Selected guest OS values (matches inventory: tools, else config). */
  guestOs?: string[];
  /** @deprecated Use `guestOs`. URL params from the two-column filter UI. */
  osConfigs?: string[];
  /** @deprecated Use `guestOs`. URL params from the two-column filter UI. */
  osTools?: string[];
  diskRange?: { min: number; max?: number };
  memoryRange?: { min: number; max?: number };
  cpuUsageRange?: { min: number; max?: number };
  ramUsageRange?: { min: number; max?: number };
  diskUsageRange?: { min: number; max?: number };
  migrationReadiness?: string[];
  vmLabels?: string[];
  /** Selected vSphere tags as `Category:Value` tokens. */
  vsphereTags?: string[];
  /**
   * Substring match on vSphere annotation (`annotation like '…'`).
   * Requires agent >= PR https://github.com/kubev2v/assisted-migration-agent/pull/728
   */
  vsphereAnnotation?: string;
  groups?: string[];
  concernLabels?: string[];
  concernCategories?: string[];
  applications?: string[];
  /** Filter VMs by vApp product name (appliance identity). */
  products?: string[];
  /** @deprecated Use `applications` instead. Kept for legacy URL params. */
  vmApplication?: string;
  reportInclusion?: string[];
}

/**
 * Escapes single quotes in filter values to prevent expression syntax errors
 */
function escapeFilterValue(value: string): string {
  return value.replace(/'/g, "\\'");
}

function stringFieldInExpression(
  field: string,
  values: string[],
): string | undefined {
  if (values.length === 0) {
    return undefined;
  }
  if (values.length === 1) {
    return `${field} = '${escapeFilterValue(values[0])}'`;
  }
  const list = values.map((value) => `'${escapeFilterValue(value)}'`).join(",");
  return `${field} in [${list}]`;
}

/**
 * Converts VM filters to backend byExpression format
 * The backend expects an expression language documented in:
 * https://github.com/kubev2v/assisted-migration-agent/blob/main/docs/filter-by-expression.md
 */
export function filtersToByExpression(filters: VMFilters): string | undefined {
  const conditions: string[] = [];

  // Search filter - searches in VM name only
  if (filters.search) {
    conditions.push(`name like '${escapeFilterValue(filters.search)}'`);
  }

  const guestOsValues =
    filters.guestOs && filters.guestOs.length > 0 ? filters.guestOs : undefined;
  if (guestOsValues) {
    const toolsCondition = stringFieldInExpression("os_tools", guestOsValues);
    const configCondition = stringFieldInExpression("os_config", guestOsValues);
    if (toolsCondition && configCondition) {
      conditions.push(`(${toolsCondition} or ${configCondition})`);
    } else if (toolsCondition) {
      conditions.push(toolsCondition);
    } else if (configCondition) {
      conditions.push(configCondition);
    }
  }

  // Status filter (powerstate field in backend)
  if (filters.statuses && filters.statuses.length > 0) {
    if (filters.statuses.length === 1) {
      conditions.push(`status = '${escapeFilterValue(filters.statuses[0])}'`);
    } else {
      const statusList = filters.statuses
        .map((s) => `'${escapeFilterValue(s)}'`)
        .join(",");
      conditions.push(`status in [${statusList}]`);
    }
  }

  // Cluster filter
  if (filters.clusters && filters.clusters.length > 0) {
    if (filters.clusters.length === 1) {
      conditions.push(`cluster = '${escapeFilterValue(filters.clusters[0])}'`);
    } else {
      const clusterList = filters.clusters
        .map((c) => `'${escapeFilterValue(c)}'`)
        .join(",");
      conditions.push(`cluster in [${clusterList}]`);
    }
  }

  // Datacenter filter
  if (filters.datacenters && filters.datacenters.length > 0) {
    if (filters.datacenters.length === 1) {
      conditions.push(
        `datacenter = '${escapeFilterValue(filters.datacenters[0])}'`,
      );
    } else {
      const datacenterList = filters.datacenters
        .map((d) => `'${escapeFilterValue(d)}'`)
        .join(",");
      conditions.push(`datacenter in [${datacenterList}]`);
    }
  }

  // Network filter
  if (filters.networks && filters.networks.length > 0) {
    if (filters.networks.length === 1) {
      conditions.push(
        `net.network = '${escapeFilterValue(filters.networks[0])}'`,
      );
    } else {
      const networkList = filters.networks
        .map((n) => `'${escapeFilterValue(n)}'`)
        .join(",");
      conditions.push(`net.network in [${networkList}]`);
    }
  }

  // Concern category filter (Critical, Warning, etc.)
  if (filters.concernCategories && filters.concernCategories.length > 0) {
    if (filters.concernCategories.length === 1) {
      conditions.push(
        `concern.category = '${escapeFilterValue(filters.concernCategories[0])}'`,
      );
    } else {
      const categoryList = filters.concernCategories
        .map((c) => `'${escapeFilterValue(c)}'`)
        .join(",");
      conditions.push(`concern.category in [${categoryList}]`);
    }
  }

  // Specific concern labels filter (can be combined with categories)
  if (filters.concernLabels && filters.concernLabels.length > 0) {
    if (filters.concernLabels.length === 1) {
      conditions.push(
        `concern.label = '${escapeFilterValue(filters.concernLabels[0])}'`,
      );
    } else {
      const concernList = filters.concernLabels
        .map((c) => `'${escapeFilterValue(c)}'`)
        .join(",");
      conditions.push(`concern.label in [${concernList}]`);
    }
  }

  // Generic issues filter - only apply if no specific concerns/categories selected
  const hasConcernFilters =
    (filters.concernCategories && filters.concernCategories.length > 0) ||
    (filters.concernLabels && filters.concernLabels.length > 0);

  if (!hasConcernFilters) {
    if (filters.hasIssues) {
      conditions.push("issues_count >= 1");
    } else if (filters.noIssues) {
      conditions.push("issues_count = 0");
    }
  }

  // Disk range filter (total_disk_capacity field, values in MB)
  if (filters.diskRange) {
    const { min, max } = filters.diskRange;
    if (max !== undefined) {
      conditions.push(
        `total_disk_capacity >= ${min} and total_disk_capacity <= ${max}`,
      );
    } else {
      conditions.push(`total_disk_capacity >= ${min}`);
    }
  }

  // Memory range filter (memory field, values in MB)
  if (filters.memoryRange) {
    const { min, max } = filters.memoryRange;
    if (max !== undefined) {
      conditions.push(`memory >= ${min} and memory <= ${max}`);
    } else {
      conditions.push(`memory >= ${min}`);
    }
  }

  // CPU usage filter (utilization.cpu_max field, values in %)
  if (filters.cpuUsageRange) {
    const { min, max } = filters.cpuUsageRange;
    if (max !== undefined) {
      conditions.push(
        `utilization.cpu_max >= ${min} and utilization.cpu_max <= ${max}`,
      );
    } else {
      conditions.push(`utilization.cpu_max >= ${min}`);
    }
  }

  // RAM usage filter (utilization.mem_max field, values in %)
  if (filters.ramUsageRange) {
    const { min, max } = filters.ramUsageRange;
    if (max !== undefined) {
      conditions.push(
        `utilization.mem_max >= ${min} and utilization.mem_max <= ${max}`,
      );
    } else {
      conditions.push(`utilization.mem_max >= ${min}`);
    }
  }

  // Disk usage filter (utilization.disk field, values in %)
  if (filters.diskUsageRange) {
    const { min, max } = filters.diskUsageRange;
    if (max !== undefined) {
      conditions.push(
        `utilization.disk >= ${min} and utilization.disk <= ${max}`,
      );
    } else {
      conditions.push(`utilization.disk >= ${min}`);
    }
  }

  // VM user-defined labels (array field; use contains; multiple = OR)
  if (filters.vmLabels && filters.vmLabels.length > 0) {
    if (filters.vmLabels?.length) {
      const condition = filters.vmLabels
        .map((label) => `labels contains '${escapeFilterValue(label)}'`)
        .join(" or ");

      conditions.push(`(${condition})`);
    }
  }

  if (filters.vsphereTags && filters.vsphereTags.length > 0) {
    const tagConditions = filters.vsphereTags
      .map((token) => {
        const parsed = parseVSphereTagFilterToken(token);
        if (!parsed) {
          return undefined;
        }
        return `(metadata.key = '${escapeFilterValue(parsed.key)}' and metadata.value = '${escapeFilterValue(parsed.value)}')`;
      })
      .filter((condition): condition is string => Boolean(condition));

    if (tagConditions.length > 0) {
      conditions.push(`(${tagConditions.join(" or ")})`);
    }
  }

  if (filters.vsphereAnnotation?.trim()) {
    conditions.push(
      `annotation like '${escapeFilterValue(filters.vsphereAnnotation.trim())}'`,
    );
  }

  // VM group membership (array field; use contains; multiple = OR)
  if (filters.groups && filters.groups.length > 0) {
    const condition = filters.groups
      .map((group) => `groups contains '${escapeFilterValue(group)}'`)
      .join(" or ");

    conditions.push(`(${condition})`);
  }

  if (filters.applications && filters.applications.length > 0) {
    if (filters.applications.length === 1) {
      conditions.push(
        `application = '${escapeFilterValue(filters.applications[0])}'`,
      );
    } else {
      const applicationList = filters.applications
        .map((application) => `'${escapeFilterValue(application)}'`)
        .join(",");
      conditions.push(`application in [${applicationList}]`);
    }
  } else if (filters.vmApplication) {
    conditions.push(
      `application = '${escapeFilterValue(filters.vmApplication)}'`,
    );
  }

  if (filters.products && filters.products.length > 0) {
    if (filters.products.length === 1) {
      conditions.push(
        `product.name = '${escapeFilterValue(filters.products[0])}'`,
      );
    } else {
      const productList = filters.products
        .map((product) => `'${escapeFilterValue(product)}'`)
        .join(",");
      conditions.push(`product.name in [${productList}]`);
    }
  }

  // Migration readiness filter
  if (filters.migrationReadiness && filters.migrationReadiness.length > 0) {
    const hasReady = filters.migrationReadiness.includes("ready");
    const hasNotReady = filters.migrationReadiness.includes("not-ready");

    if (hasReady && !hasNotReady) {
      conditions.push("migratable = true");
    } else if (hasNotReady && !hasReady) {
      conditions.push("migratable = false");
    }
    // If both are selected, don't add a filter (show all)
  }

  if (filters.reportInclusion?.length) {
    const hasIncluded = filters.reportInclusion.includes("included");
    const hasExcluded = filters.reportInclusion.includes("excluded");

    if (hasIncluded && !hasExcluded) {
      conditions.push("migration_excluded = false");
    } else if (hasExcluded && !hasIncluded) {
      conditions.push("migration_excluded = true");
    } else {
      // Both selected: show all (agent workaround below applies the same way).
      conditions.push(
        "(migration_excluded = true or migration_excluded = false)",
      );
    }
  }

  if (conditions.length === 0) {
    return undefined;
  }

  return conditions.join(" and ");
}

/**
 * vCenter clause for scoped VM queries (`vcenter_id` filter field).
 * Omitted when viewing all vCenters.
 */
export function vcenterSelectionExpression(
  vcenterId: string | undefined,
): string | undefined {
  if (!vcenterId || vcenterId === "all") {
    return undefined;
  }
  return `vcenter_id = '${escapeFilterValue(vcenterId)}'`;
}

/**
 * Cluster clause for the VM list.
 * The value is the inventory cluster id from the report dropdown
 * (`vcluster."Object ID"`), not the cluster name.
 * "All vSphere clusters" does not add a clause.
 */
export function clusterSelectionExpression(
  clusterId: string | undefined,
): string | undefined {
  if (!clusterId || clusterId === "all") {
    return undefined;
  }
  return `cluster_id = '${escapeFilterValue(clusterId)}'`;
}

/**
 * Combined vCenter + cluster scope clause for the VM list and bulk "select all"
 * actions. Each part is omitted when its selection is "all"/undefined, so viewing
 * all vCenters and all clusters yields no clause.
 */
export function scopeSelectionExpression(
  vcenterId: string | undefined,
  clusterId: string | undefined,
): string | undefined {
  return combineFilterExpressions(
    vcenterSelectionExpression(vcenterId),
    clusterSelectionExpression(clusterId),
  );
}

/**
 * VM list expression for the assessment report: table filters, limited to the
 * selected vCenter and inventory cluster id when a vCenter/cluster is selected.
 */
export function buildScopedVmByExpression(
  filters: VMFilters,
  clusterId: string | undefined,
  vcenterId?: string,
): string | undefined {
  return combineFilterExpressions(
    scopeSelectionExpression(vcenterId, clusterId),
    filtersToByExpression(withDefaultReportInclusion(filters)),
  );
}

/** VM list expression added by {@link withDefaultReportInclusion} when showing all report VMs. */
export const REPORT_INCLUSION_ALL_EXPRESSION =
  "(migration_excluded = true or migration_excluded = false)";

/**
 * Whether unmatched VMs from rule-evidences should be intersected with the VM
 * list scope. The default report-inclusion clause alone does not narrow scope.
 */
export function shouldScopeUnmatchedVmsToVmList(
  scopeExpression?: string,
): boolean {
  const trimmed = scopeExpression?.trim();
  if (!trimmed) {
    return false;
  }
  return trimmed !== REPORT_INCLUSION_ALL_EXPRESSION;
}

/**
 * Applies the default VM list behavior: show both included and excluded VMs.
 * Some agent versions hide migration_excluded VMs unless the expression
 * explicitly includes them.
 */
export function withDefaultReportInclusion(filters: VMFilters): VMFilters {
  if (filters.reportInclusion?.length) {
    return filters;
  }

  return {
    ...filters,
    reportInclusion: ["included", "excluded"],
  };
}

/**
 * Converts VM filters to URL search params
 */
export function filtersToSearchParams(filters: VMFilters): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.hasIssues !== undefined) {
    params.set("hasIssues", filters.hasIssues.toString());
  }

  if (filters.noIssues !== undefined) {
    params.set("noIssues", filters.noIssues.toString());
  }

  if (filters.statuses && filters.statuses.length > 0) {
    params.set("statuses", filters.statuses.join(","));
  }

  if (filters.clusters && filters.clusters.length > 0) {
    for (const cluster of filters.clusters) {
      params.append("clusters", cluster);
    }
  }

  if (filters.datacenters && filters.datacenters.length > 0) {
    params.set("datacenters", filters.datacenters.join(","));
  }

  if (filters.networks && filters.networks.length > 0) {
    for (const network of filters.networks) {
      params.append("networks", network);
    }
  }

  if (filters.search) {
    params.set("search", filters.search);
  }

  if (filters.guestOs && filters.guestOs.length > 0) {
    for (const os of filters.guestOs) {
      params.append("guestOs", os);
    }
  }

  if (filters.diskRange) {
    params.set("diskRangeMin", filters.diskRange.min.toString());
    if (filters.diskRange.max !== undefined) {
      params.set("diskRangeMax", filters.diskRange.max.toString());
    }
  }

  if (filters.memoryRange) {
    params.set("memoryRangeMin", filters.memoryRange.min.toString());
    if (filters.memoryRange.max !== undefined) {
      params.set("memoryRangeMax", filters.memoryRange.max.toString());
    }
  }

  if (filters.cpuUsageRange) {
    params.set("cpuUsageRangeMin", filters.cpuUsageRange.min.toString());
    if (filters.cpuUsageRange.max !== undefined) {
      params.set("cpuUsageRangeMax", filters.cpuUsageRange.max.toString());
    }
  }

  if (filters.ramUsageRange) {
    params.set("ramUsageRangeMin", filters.ramUsageRange.min.toString());
    if (filters.ramUsageRange.max !== undefined) {
      params.set("ramUsageRangeMax", filters.ramUsageRange.max.toString());
    }
  }

  if (filters.diskUsageRange) {
    params.set("diskUsageRangeMin", filters.diskUsageRange.min.toString());
    if (filters.diskUsageRange.max !== undefined) {
      params.set("diskUsageRangeMax", filters.diskUsageRange.max.toString());
    }
  }

  if (filters.migrationReadiness && filters.migrationReadiness.length > 0) {
    params.set("migrationReadiness", filters.migrationReadiness.join(","));
  }

  if (filters.vmLabels && filters.vmLabels.length > 0) {
    params.set("vmLabels", filters.vmLabels.join(","));
  }

  if (filters.vsphereTags && filters.vsphereTags.length > 0) {
    for (const tag of filters.vsphereTags) {
      params.append("vsphereTags", tag);
    }
  }

  if (filters.vsphereAnnotation?.trim()) {
    params.set("vsphereAnnotation", filters.vsphereAnnotation.trim());
  }

  if (filters.groups && filters.groups.length > 0) {
    for (const group of filters.groups) {
      params.append("groups", group);
    }
  }

  if (filters.concernLabels && filters.concernLabels.length > 0) {
    filters.concernLabels.forEach((label) => {
      params.append("concernLabels", label);
    });
  }

  if (filters.concernCategories && filters.concernCategories.length > 0) {
    filters.concernCategories.forEach((category) => {
      params.append("concernCategories", category);
    });
  }

  if (filters.applications && filters.applications.length > 0) {
    for (const application of filters.applications) {
      params.append("applications", application);
    }
  }

  if (filters.products && filters.products.length > 0) {
    for (const product of filters.products) {
      params.append("products", product);
    }
  }

  if (filters.reportInclusion && filters.reportInclusion.length > 0) {
    params.set("reportInclusion", filters.reportInclusion.join(","));
  }

  return params;
}

/**
 * Parses URL search params to VM filters
 */
export function searchParamsToFilters(
  searchParams: URLSearchParams,
): VMFilters {
  const filters: VMFilters = {};

  const hasIssues = searchParams.get("hasIssues");
  if (hasIssues !== null) {
    filters.hasIssues = hasIssues === "true";
  }

  const noIssues = searchParams.get("noIssues");
  if (noIssues !== null) {
    filters.noIssues = noIssues === "true";
  }

  const statuses = searchParams.get("statuses");
  if (statuses) {
    filters.statuses = statuses.split(",").filter(Boolean);
  }

  const clusters = searchParams.getAll("clusters");
  if (clusters.length > 0) {
    filters.clusters = clusters.filter(Boolean);
  }

  const datacenters = searchParams.get("datacenters");
  if (datacenters) {
    filters.datacenters = datacenters.split(",").filter(Boolean);
  }

  const networks = searchParams.getAll("networks");
  if (networks.length > 0) {
    filters.networks = networks.filter(Boolean);
  }

  const search = searchParams.get("search");
  if (search) {
    filters.search = search;
  }

  const guestOs = searchParams.getAll("guestOs");
  if (guestOs.length > 0) {
    filters.guestOs = guestOs.filter(Boolean);
  } else {
    const legacyOs = [
      ...searchParams.getAll("osConfigs"),
      ...searchParams.getAll("osTools"),
    ].filter(Boolean);
    if (legacyOs.length > 0) {
      filters.guestOs = [...new Set(legacyOs)];
    }
  }

  const diskRangeMin = searchParams.get("diskRangeMin");
  const diskRangeMax = searchParams.get("diskRangeMax");
  if (diskRangeMin !== null) {
    const min = Number.parseInt(diskRangeMin, 10);
    if (!Number.isNaN(min)) {
      filters.diskRange = { min };
      if (diskRangeMax !== null) {
        const max = Number.parseInt(diskRangeMax, 10);
        if (!Number.isNaN(max)) {
          filters.diskRange.max = max;
        }
      }
    }
  }

  const memoryRangeMin = searchParams.get("memoryRangeMin");
  const memoryRangeMax = searchParams.get("memoryRangeMax");
  if (memoryRangeMin !== null) {
    const min = Number.parseInt(memoryRangeMin, 10);
    if (!Number.isNaN(min)) {
      filters.memoryRange = { min };
      if (memoryRangeMax !== null) {
        const max = Number.parseInt(memoryRangeMax, 10);
        if (!Number.isNaN(max)) {
          filters.memoryRange.max = max;
        }
      }
    }
  }

  const cpuUsageRangeMin = searchParams.get("cpuUsageRangeMin");
  const cpuUsageRangeMax = searchParams.get("cpuUsageRangeMax");
  if (cpuUsageRangeMin !== null) {
    const min = Number.parseInt(cpuUsageRangeMin, 10);
    if (!Number.isNaN(min)) {
      filters.cpuUsageRange = { min };
      if (cpuUsageRangeMax !== null) {
        const max = Number.parseInt(cpuUsageRangeMax, 10);
        if (!Number.isNaN(max)) {
          filters.cpuUsageRange.max = max;
        }
      }
    }
  }

  const ramUsageRangeMin = searchParams.get("ramUsageRangeMin");
  const ramUsageRangeMax = searchParams.get("ramUsageRangeMax");
  if (ramUsageRangeMin !== null) {
    const min = Number.parseInt(ramUsageRangeMin, 10);
    if (!Number.isNaN(min)) {
      filters.ramUsageRange = { min };
      if (ramUsageRangeMax !== null) {
        const max = Number.parseInt(ramUsageRangeMax, 10);
        if (!Number.isNaN(max)) {
          filters.ramUsageRange.max = max;
        }
      }
    }
  }

  const diskUsageRangeMin = searchParams.get("diskUsageRangeMin");
  const diskUsageRangeMax = searchParams.get("diskUsageRangeMax");
  if (diskUsageRangeMin !== null) {
    const min = Number.parseInt(diskUsageRangeMin, 10);
    if (!Number.isNaN(min)) {
      filters.diskUsageRange = { min };
      if (diskUsageRangeMax !== null) {
        const max = Number.parseInt(diskUsageRangeMax, 10);
        if (!Number.isNaN(max)) {
          filters.diskUsageRange.max = max;
        }
      }
    }
  }

  const migrationReadiness = searchParams.get("migrationReadiness");
  if (migrationReadiness) {
    filters.migrationReadiness = migrationReadiness.split(",").filter(Boolean);
  }

  const vmLabels = searchParams.get("vmLabels");
  if (vmLabels) {
    filters.vmLabels = vmLabels.split(",").filter(Boolean);
  }

  const vsphereTags = searchParams.getAll("vsphereTags");
  if (vsphereTags.length > 0) {
    filters.vsphereTags = vsphereTags.filter(Boolean);
  }

  const vsphereAnnotation = searchParams.get("vsphereAnnotation");
  if (vsphereAnnotation) {
    filters.vsphereAnnotation = vsphereAnnotation;
  }

  const groups = searchParams.getAll("groups");
  if (groups.length > 0) {
    filters.groups = groups.filter(Boolean);
  }

  const concernLabels = searchParams.getAll("concernLabels");
  if (concernLabels.length > 0) {
    filters.concernLabels = concernLabels.filter(Boolean);
  }

  const concernCategories = searchParams.getAll("concernCategories");
  if (concernCategories.length > 0) {
    filters.concernCategories = concernCategories.filter(Boolean);
  }

  const applications = searchParams.getAll("applications");
  if (applications.length > 0) {
    filters.applications = applications.filter(Boolean);
  }

  const vmApplication = searchParams.get("vmApplication");
  if (vmApplication && !filters.applications?.length) {
    filters.applications = [vmApplication];
  }

  const products = searchParams.getAll("products");
  if (products.length > 0) {
    filters.products = products.filter(Boolean);
  }

  const reportInclusion = searchParams.get("reportInclusion");
  if (reportInclusion) {
    filters.reportInclusion = reportInclusion.split(",").filter(Boolean);
  }

  return filters;
}

/**
 * Checks if any filters are applied
 */
export function hasActiveFilters(filters: VMFilters): boolean {
  return !!(
    filters.hasIssues !== undefined ||
    filters.noIssues !== undefined ||
    (filters.diskRange !== undefined && filters.diskRange !== null) ||
    (filters.memoryRange !== undefined && filters.memoryRange !== null) ||
    (filters.cpuUsageRange !== undefined && filters.cpuUsageRange !== null) ||
    (filters.ramUsageRange !== undefined && filters.ramUsageRange !== null) ||
    (filters.diskUsageRange !== undefined && filters.diskUsageRange !== null) ||
    (filters.statuses && filters.statuses.length > 0) ||
    (filters.clusters && filters.clusters.length > 0) ||
    (filters.datacenters && filters.datacenters.length > 0) ||
    (filters.networks && filters.networks.length > 0) ||
    (filters.migrationReadiness && filters.migrationReadiness.length > 0) ||
    (filters.vmLabels && filters.vmLabels.length > 0) ||
    (filters.vsphereTags && filters.vsphereTags.length > 0) ||
    (filters.vsphereAnnotation && filters.vsphereAnnotation.length > 0) ||
    (filters.groups && filters.groups.length > 0) ||
    (filters.concernLabels && filters.concernLabels.length > 0) ||
    (filters.concernCategories && filters.concernCategories.length > 0) ||
    (filters.applications && filters.applications.length > 0) ||
    (filters.products && filters.products.length > 0) ||
    (filters.reportInclusion && filters.reportInclusion.length > 0) ||
    filters.search ||
    (filters.guestOs && filters.guestOs.length > 0)
  );
}
