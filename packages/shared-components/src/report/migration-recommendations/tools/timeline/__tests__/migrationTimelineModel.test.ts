import { describe, expect, it } from "vitest";
import { calculateMigrationTimelineData } from "../migrationTimelineModel.js";

const START_DATE = new Date("2028-04-15T12:00:00.000Z");

describe("calculateMigrationTimelineData", () => {
  it.each([
    {
      vmCount: 150,
      expected: {
        months: 3,
        data: [
          {
            month: "May 2028",
            vmsMigratedCumulated: 26,
            vmsMigrated: 26,
          },
          {
            month: "Jun 2028",
            vmsMigratedCumulated: 71,
            vmsMigrated: 45,
          },
          {
            month: "Jul 2028",
            vmsMigratedCumulated: 150,
            vmsMigrated: 79,
          },
        ],
        monthLabels: new Map([
          [0, "Apr 2028"],
          [1, "May 2028"],
          [2, "Jun 2028"],
          [3, "Jul 2028"],
        ]),
        chartData: [
          { x: 0, y: 0 },
          { x: 1, y: 26 },
          { x: 2, y: 71 },
          { x: 3, y: 150 },
        ],
        maxVmCount: 150,
        monthTicks: [0, 1, 2, 3],
      },
    },
    {
      vmCount: 2594,
      expected: {
        months: 8,
        data: [
          { month: "May 2028", vmsMigratedCumulated: 139, vmsMigrated: 139 },
          { month: "Jun 2028", vmsMigratedCumulated: 310, vmsMigrated: 171 },
          { month: "Jul 2028", vmsMigratedCumulated: 521, vmsMigrated: 211 },
          { month: "Aug 2028", vmsMigratedCumulated: 782, vmsMigrated: 261 },
          { month: "Sep 2028", vmsMigratedCumulated: 1104, vmsMigrated: 322 },
          { month: "Oct 2028", vmsMigratedCumulated: 1501, vmsMigrated: 397 },
          { month: "Nov 2028", vmsMigratedCumulated: 1990, vmsMigrated: 489 },
          { month: "Dec 2028", vmsMigratedCumulated: 2594, vmsMigrated: 604 },
        ],
        monthLabels: new Map([
          [0, "Apr 2028"],
          [1, "May 2028"],
          [2, "Jun 2028"],
          [3, "Jul 2028"],
          [4, "Aug 2028"],
          [5, "Sep 2028"],
          [6, "Oct 2028"],
          [7, "Nov 2028"],
          [8, "Dec 2028"],
        ]),
        chartData: [
          { x: 0, y: 0 },
          { x: 1, y: 139 },
          { x: 2, y: 310 },
          { x: 3, y: 521 },
          { x: 4, y: 782 },
          { x: 5, y: 1104 },
          { x: 6, y: 1501 },
          { x: 7, y: 1990 },
          { x: 8, y: 2594 },
        ],
        maxVmCount: 2594,
        monthTicks: [0, 1, 2, 3, 4, 5, 6, 7, 8],
      },
    },
  ])(
    "returns the exact monthly schedule for $vmCount VMs",
    ({ vmCount, expected }) => {
      expect(calculateMigrationTimelineData(vmCount, START_DATE)).toEqual(
        expected,
      );
    },
  );

  it("does not mutate the supplied start date", () => {
    const startDate = new Date(START_DATE);

    calculateMigrationTimelineData(2594, startDate);

    expect(startDate).toEqual(START_DATE);
  });
});
