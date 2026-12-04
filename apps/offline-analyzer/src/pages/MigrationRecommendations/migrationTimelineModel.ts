// Use the pessimistic end of the reference ranges as duration anchors.
const DURATION_ESTIMATES = [
  { vmCount: 1_000, months: 3 },
  { vmCount: 10_000, months: 15 },
  { vmCount: 50_000, months: 36 },
];

// Preserve the example's growth across a three-month schedule.
const THREE_MONTH_GROWTH_FACTOR = 1.75;

export interface MigrationTimelineMonthData {
  month: string;
  vmsMigratedCumulated: number;
  vmsMigrated: number;
}

export interface MigrationTimelineCalculation {
  data: MigrationTimelineMonthData[];
  months: number;
  monthLabels: Map<number, string>;
  chartData: { x: number; y: number }[];
  maxVmCount: number;
  monthTicks: number[];
}

const addMonths = (date: Date, monthOffset: number): Date => {
  const result = new Date(date);
  const dayOfMonth = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + monthOffset);
  const lastDayOfMonth = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0,
  ).getDate();
  result.setDate(Math.min(dayOfMonth, lastDayOfMonth));
  return result;
};

const formatMonth = (date: Date): string =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  }).format(date);

const getEstimatedDuration = (vmCount: number): number => {
  const firstEstimate = DURATION_ESTIMATES[0];
  if (vmCount <= firstEstimate.vmCount) {
    return firstEstimate.months;
  }

  for (let index = 1; index < DURATION_ESTIMATES.length; index += 1) {
    const lowerEstimate = DURATION_ESTIMATES[index - 1];
    const upperEstimate = DURATION_ESTIMATES[index];
    if (vmCount <= upperEstimate.vmCount) {
      const progress =
        Math.log(vmCount / lowerEstimate.vmCount) /
        Math.log(upperEstimate.vmCount / lowerEstimate.vmCount);

      return (
        lowerEstimate.months +
        progress * (upperEstimate.months - lowerEstimate.months)
      );
    }
  }

  const previousEstimate = DURATION_ESTIMATES[DURATION_ESTIMATES.length - 2];
  const lastEstimate = DURATION_ESTIMATES[DURATION_ESTIMATES.length - 1];
  const progress =
    Math.log(vmCount / lastEstimate.vmCount) /
    Math.log(lastEstimate.vmCount / previousEstimate.vmCount);

  return (
    lastEstimate.months +
    progress * (lastEstimate.months - previousEstimate.months)
  );
};

const getMonthlyGrowthFactor = (months: number): number =>
  THREE_MONTH_GROWTH_FACTOR ** (3 / months);

const allocateMonthlyMigrations = (
  vmCount: number,
  months: number,
): number[] => {
  if (months === 0) {
    return [];
  }

  const monthlyGrowthFactor = getMonthlyGrowthFactor(months);
  const weights = Array.from(
    { length: months },
    (_, monthIndex) => monthlyGrowthFactor ** monthIndex,
  );
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const exactMonthlyCounts = weights.map(
    (weight) => (vmCount * weight) / totalWeight,
  );
  const monthlyCounts = exactMonthlyCounts.map(Math.floor);
  let remainingVmCount =
    vmCount - monthlyCounts.reduce((sum, count) => sum + count, 0);

  const remainderOrder = exactMonthlyCounts
    .map((count, monthIndex) => ({
      monthIndex,
      remainder: count - monthlyCounts[monthIndex],
    }))
    .sort(
      (left, right) =>
        right.remainder - left.remainder || left.monthIndex - right.monthIndex,
    );

  for (const { monthIndex } of remainderOrder) {
    if (remainingVmCount === 0) {
      break;
    }
    monthlyCounts[monthIndex] += 1;
    remainingVmCount -= 1;
  }

  return monthlyCounts;
};

/**
 * Returns the estimated monthly VM migration schedule. The first monthly row
 * is one calendar month after `startDate`; its date is not mutated.
 */
export const calculateMigrationTimelineData = (
  totalVmCount: number,
  startDate: Date,
): MigrationTimelineCalculation => {
  const vmCount = Number.isFinite(totalVmCount)
    ? Math.max(0, Math.trunc(totalVmCount))
    : 0;
  const months = vmCount === 0 ? 0 : Math.ceil(getEstimatedDuration(vmCount));
  const monthlyCounts = allocateMonthlyMigrations(vmCount, months);
  let vmsMigratedCumulated = 0;

  const data = monthlyCounts.map((vmsMigrated, monthIndex) => {
    vmsMigratedCumulated += vmsMigrated;

    return {
      month: formatMonth(addMonths(startDate, monthIndex + 1)),
      vmsMigratedCumulated,
      vmsMigrated,
    };
  });

  const startMonth = formatMonth(startDate);
  const monthLabels = new Map<number, string>([
    [0, startMonth] as const,
    ...data.map(({ month }, index) => [index + 1, month] as const),
  ]);
  const chartData = [
    { x: 0, y: 0 },
    ...data.map(({ vmsMigratedCumulated }, index) => ({
      x: index + 1,
      y: vmsMigratedCumulated,
    })),
  ];
  const maxVmCount = data[data.length - 1]?.vmsMigratedCumulated ?? 0;
  const monthTicks = Array.from({ length: months + 1 }, (_, index) => index);

  return { data, months, monthLabels, chartData, maxVmCount, monthTicks };
};
