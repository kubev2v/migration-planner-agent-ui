import {
  type ClusterRequirementsRequest,
  ClusterRequirementsRequestControlPlaneNodeCountEnum,
  CpuOverCommitRatio,
  MemoryOverCommitRatio,
} from "@openshift-migration-advisor/agent-sdk";
import {
  isControlPlaneOnlyClusterMode,
  type MemoryOvercommitRatio,
  type OvercommitRatio,
  type SizingFormValues,
  WORKER_NODE_PRESETS,
  type WorkerNodePreset,
} from "@openshift-migration-advisor/shared-components";

const CPU_RATIO: Record<OvercommitRatio, CpuOverCommitRatio> = {
  1: CpuOverCommitRatio.CpuOneToOne,
  2: CpuOverCommitRatio.CpuOneToTwo,
  4: CpuOverCommitRatio.CpuOneToFour,
  6: CpuOverCommitRatio.CpuOneToSix,
  8: CpuOverCommitRatio.CpuOneToEight,
};

const MEMORY_RATIO: Record<MemoryOvercommitRatio, MemoryOverCommitRatio> = {
  1: MemoryOverCommitRatio.MemoryOneToOne,
  2: MemoryOverCommitRatio.MemoryOneToTwo,
  4: MemoryOverCommitRatio.MemoryOneToFour,
};

function resolveWorkerNodeResources(values: SizingFormValues): {
  cpu: number;
  memoryGb: number;
} {
  if (values.workerNodePreset === "custom") {
    return { cpu: values.customCpu, memoryGb: values.customMemoryGb };
  }
  const preset =
    WORKER_NODE_PRESETS[
      values.workerNodePreset as Exclude<WorkerNodePreset, "custom">
    ];
  return { cpu: preset.cpu, memoryGb: preset.memoryGb };
}

export function sizingFormValuesToClusterRequirementsRequest(
  values: SizingFormValues,
  filterExpression?: string,
): ClusterRequirementsRequest {
  const { cpu, memoryGb } = resolveWorkerNodeResources(values);
  const isControlPlaneOnly = isControlPlaneOnlyClusterMode(values.clusterMode);
  const isHostedControlPlane = values.clusterMode === "hosted-control-plane";
  const isCompact = values.clusterMode === "compact";

  const request: ClusterRequirementsRequest = {
    filterExpression,
    cpuOverCommitRatio: CPU_RATIO[values.cpuOvercommitRatio],
    memoryOverCommitRatio: MEMORY_RATIO[values.memoryOvercommitRatio],
    workerNodeCPU: cpu,
    workerNodeMemory: memoryGb,
  };

  if (values.smtEnabled && !isControlPlaneOnly && !isHostedControlPlane) {
    request.workerNodeThreads = values.smtThreads;
  }

  if (isHostedControlPlane) {
    request.hostedControlPlane = true;
    return request;
  }

  request.controlPlaneSchedulable =
    values.scheduleOnControlPlane || isControlPlaneOnly;
  request.controlPlaneCPU = values.controlPlaneCpu;
  request.controlPlaneMemory = values.controlPlaneMemoryGb;
  request.controlPlaneNodeCount =
    values.clusterMode === "single-node"
      ? ClusterRequirementsRequestControlPlaneNodeCountEnum.NUMBER_1
      : ClusterRequirementsRequestControlPlaneNodeCountEnum.NUMBER_3;

  if (isCompact) {
    request.compactMode = true;
  }

  return request;
}
