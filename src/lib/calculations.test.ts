import { describe, expect, it } from "vitest";
import { calculateCosts, calculateElasticity, validateWorkload, WorkloadValidationError } from "./calculations";
import { recommendWorkload } from "./recommendations";
import type { WorkloadInput } from "./types";

function workload(overrides: Partial<WorkloadInput> = {}): WorkloadInput {
  return {
    name: "Test workload",
    users: 2,
    traffic: Array(24).fill(0),
    storageGB: 10,
    transferGB: 2,
    osControl: false,
    campusOnly: false,
    trafficTemplate: "Uniform Traffic",
    ...overrides,
  };
}

describe("validateWorkload", () => {
  it("rejects missing, empty, whitespace-only, invalid, negative, and malformed values", () => {
    const valid = workload();
    const invalidWorkloads: unknown[] = [
      null,
      [],
      { ...valid, users: "" },
      { ...valid, users: " " },
      { ...valid, users: "invalid" },
      { ...valid, users: 1.5 },
      { ...valid, storageGB: "" },
      { ...valid, transferGB: "   " },
      { ...valid, transferGB: -1 },
      { ...valid, traffic: Array(23).fill(1) },
      { ...valid, traffic: Array(24).fill(" ") },
      { ...valid, traffic: [Number.NaN, ...Array(23).fill(0)] },
      { ...valid, traffic: [-1, ...Array(23).fill(0)] },
      { ...valid, osControl: "false" },
      { ...valid, name: 123 },
      { ...valid, trafficTemplate: "Unknown" },
    ];

    for (const input of invalidWorkloads) {
      expect(() => validateWorkload(input)).toThrow(WorkloadValidationError);
    }
  });

  it("accepts zero and decimal traffic, storage, and transfer values", () => {
    const validated = validateWorkload({
      ...workload(),
      traffic: [0.25, ...Array(23).fill(0)],
      storageGB: 0.5,
      transferGB: 0,
    });

    expect(validated.traffic[0]).toBe(0.25);
    expect(validated.storageGB).toBe(0.5);
    expect(validated.transferGB).toBe(0);
  });
});

describe("calculateCosts", () => {
  it("returns all five costs with separate compute, storage, and transfer totals", () => {
    const { costs } = calculateCosts(workload({ traffic: Array(24).fill(100) }));
    expect(costs.map(({ option }) => option)).toEqual([
      "On-demand IaaS",
      "Reserved IaaS",
      "PaaS",
      "SaaS",
      "On-premise",
    ]);
    expect(costs.map(({ compute }) => compute)).toEqual([2880, 1728, 4320, 300, 9666.67]);
    for (const cost of costs) {
      expect(cost.storage).toBe(20);
      expect(cost.transfer).toBe(10);
      expect(cost.total).toBe(cost.compute + cost.storage + cost.transfer);
    }
  });

  it.each([
    [100, "Small", 1],
    [100.01, "Medium", 1],
    [200, "Medium", 1],
    [200.01, "Large", 1],
    [400, "Large", 1],
    [400.01, "Large", 2],
  ])("selects the correct IaaS tier for %s peak RPS", (peakRps, expectedSize, expectedInstances) => {
    const { costs } = calculateCosts(workload({ traffic: Array(24).fill(peakRps) }));
    expect(costs[0].assumption).toContain(expectedSize);
    expect(costs[0].formula).toContain(`${expectedInstances} ×`);
  });
});

describe("recommendWorkload", () => {
  it.each([
    [49, false, "SaaS"],
    [50, false, "PaaS"],
    [1, true, "IaaS"],
  ] as const)("chooses the documented service model at %i users with OS control %s", (users, osControl, serviceModel) => {
    expect(recommendWorkload(workload({ users, osControl })).serviceModel).toBe(serviceModel);
  });

  it.each([
    ["Private Cloud", 199, 999, true],
    ["Hybrid Cloud", 200, 0, true],
    ["Hybrid Cloud", 1, 1000, true],
    ["Public Cloud", 1, 999, false],
  ] as const)("chooses %s for %i users and %i GB monthly transfer", (deploymentModel, users, transferGB, campusOnly) => {
    const result = recommendWorkload(workload({ campusOnly, users, transferGB }));
    expect(result.deploymentModel).toBe(deploymentModel);
    expect(result.reasons).toHaveLength(2);
  });
});

describe("calculateElasticity", () => {
  it("keeps one instance at minimum demand and provisions fixed peak for all hours", () => {
    const result = calculateElasticity(Array(24).fill(0));
    expect(result.hourly).toHaveLength(24);
    expect(result.hourly.every((hour) => hour.needed === 1 && hour.available === 1 && !hour.breached)).toBe(true);
    expect(result.fixedInstances).toBe(1);
    expect(result.fixedCost24h).toBe(144);
    expect(result.autoscalingCost24h).toBe(144);
    expect(result.moneySaved).toBe(0);
    expect(result.wastePercentage).toBe(100);
  });

  it("uses 70% utilization and makes scale-up capacity available only after the configured delay", () => {
    const traffic = Array(24).fill(0);
    traffic[0] = 525;
    traffic[1] = 525;
    const result = calculateElasticity(traffic);

    expect(result.hourly[0]).toMatchObject({ needed: 5, available: 1, breached: true });
    expect(result.hourly[1]).toMatchObject({ needed: 5, available: 5, breached: false });
    expect(result.slaBreachHours).toEqual([0]);
  });

  it("does not duplicate pending scale-ups during a sustained sudden spike", () => {
    const traffic = Array(24).fill(0);
    traffic[1] = 630;
    traffic[2] = 630;
    const result = calculateElasticity(traffic);

    expect(result.hourly[1]).toMatchObject({ needed: 6, available: 1, breached: true });
    expect(result.hourly[2]).toMatchObject({ needed: 6, available: 6, breached: false });
    expect(result.slaBreachHours).toEqual([1]);
  });

  it("scales down after demand falls, never drops below minimum, and compares fixed and elastic costs", () => {
    const traffic = Array(24).fill(0);
    traffic[0] = 630;
    const result = calculateElasticity(traffic);

    expect(result.fixedInstances).toBe(6);
    expect(result.fixedCost24h).toBe(864);
    expect(result.autoscalingCost24h).toBeLessThan(result.fixedCost24h);
    expect(result.moneySaved).toBe(result.fixedCost24h - result.autoscalingCost24h);
    expect(result.hourly.every((hour) => hour.available >= 1)).toBe(true);
    expect(result.wastePercentage).toBeGreaterThanOrEqual(0);
    expect(result.wastePercentage).toBeLessThanOrEqual(100);
  });
});
