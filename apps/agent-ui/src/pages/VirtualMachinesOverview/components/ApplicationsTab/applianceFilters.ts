import { maxConfidenceToPercent } from "./applianceConfidence";
import type {
  ApplianceRule,
  ApplianceRuleOsvVerdict,
} from "./applianceRulesApi";
import {
  type ApplianceOverview,
  migrationReadinessToOsvVerdict,
} from "./appliancesApi";
import { matchesSearch } from "./applicationFilters";

export interface ApplianceFilterState {
  nameSearch: string;
  vmNameSearch: string;
  vmIds: string[];
  vendors: string[];
  versions: string[];
  categories: string[];
  readiness: ApplianceRuleOsvVerdict[];
  confidencePercents: number[];
}

export function filterAppliances(
  appliances: ApplianceOverview[],
  filters: ApplianceFilterState,
  ruleByName?: Map<string, ApplianceRule>,
): ApplianceOverview[] {
  const selectedVmIds = new Set(filters.vmIds);
  const nameSearch = filters.nameSearch.trim();
  const vmNameSearch = filters.vmNameSearch.trim().toLowerCase();
  const selectedVendors = new Set(filters.vendors);
  const selectedVersions = new Set(filters.versions);
  const selectedCategories = new Set(filters.categories);
  const selectedReadiness = new Set(filters.readiness);
  const selectedConfidence = new Set(filters.confidencePercents);

  return appliances
    .map((appliance) => {
      if (!vmNameSearch) {
        return appliance;
      }
      const matchingVms = appliance.vms.filter((vm) =>
        vm.name.toLowerCase().includes(vmNameSearch),
      );
      if (matchingVms.length === 0) {
        return null;
      }
      if (matchingVms.length === appliance.vms.length) {
        return appliance;
      }
      return {
        ...appliance,
        vms: matchingVms,
        vmCount: matchingVms.length,
      };
    })
    .filter((appliance): appliance is ApplianceOverview => appliance !== null)
    .filter((appliance) => {
      if (nameSearch && !matchesSearch(appliance.name, nameSearch)) {
        return false;
      }
      if (selectedVendors.size > 0) {
        const vendor = appliance.vendor?.trim() || "Unknown";
        if (!selectedVendors.has(vendor)) {
          return false;
        }
      }
      if (selectedVersions.size > 0) {
        const version = appliance.version?.trim() || "—";
        if (!selectedVersions.has(version)) {
          return false;
        }
      }
      if (selectedVmIds.size > 0) {
        return appliance.vms.some((vm) => selectedVmIds.has(vm.id));
      }

      const rule = ruleByName?.get(appliance.name);
      if (selectedCategories.size > 0) {
        const category =
          appliance.category?.trim() || rule?.category?.trim() || "—";
        if (!selectedCategories.has(category)) {
          return false;
        }
      }
      if (selectedReadiness.size > 0) {
        const verdict = appliance.migrationReadiness
          ? migrationReadinessToOsvVerdict(appliance.migrationReadiness)
          : (rule?.osv_verdict ?? "unknown");
        if (!selectedReadiness.has(verdict)) {
          return false;
        }
      }
      if (selectedConfidence.size > 0) {
        const percent =
          appliance.confidence ||
          (rule ? maxConfidenceToPercent(rule.max_confidence) : 0);
        if (!selectedConfidence.has(percent)) {
          return false;
        }
      }
      return true;
    });
}

export function getUniqueApplianceVendors(
  appliances: ApplianceOverview[],
): string[] {
  const vendors = new Set<string>();
  for (const appliance of appliances) {
    vendors.add(appliance.vendor?.trim() || "Unknown");
  }
  return [...vendors].sort((a, b) => a.localeCompare(b));
}

export function getUniqueApplianceCategories(rules: ApplianceRule[]): string[] {
  const categories = new Set<string>();
  for (const rule of rules) {
    const category = rule.category?.trim();
    if (category) {
      categories.add(category);
    }
  }
  return [...categories].sort((a, b) => a.localeCompare(b));
}

export function getUniqueApplianceVersions(
  appliances: ApplianceOverview[],
): string[] {
  const versions = new Set<string>();
  for (const appliance of appliances) {
    versions.add(appliance.version?.trim() || "—");
  }
  return [...versions].sort((a, b) => a.localeCompare(b));
}

export function getUniqueApplianceVms(
  appliances: ApplianceOverview[],
): ApplianceOverview["vms"] {
  const vmById = new Map<string, ApplianceOverview["vms"][number]>();
  for (const appliance of appliances) {
    for (const vm of appliance.vms) {
      vmById.set(vm.id, vm);
    }
  }
  return Array.from(vmById.values()).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
}
