export const SYSTEM_PARAMETERS = {
  monthHours: 720,
  monthDays: 30,
  amortizationMonths: 36,
  iaas: {
    small: { cpu: 2, ramGB: 4, costPerHour: 4, capacityRps: 100 },
    medium: { cpu: 4, ramGB: 8, costPerHour: 8, capacityRps: 200 },
    large: { cpu: 8, ramGB: 16, costPerHour: 16, capacityRps: 400 },
  },
  reservedDiscount: 0.4,
  paas: { costPerHour: 6, capacityRps: 150 },
  saasCostPerUserMonth: 150,
  onPrem: {
    purchase: 240000,
    monthlyPowerAndUpkeep: 3000,
  },
  storageCostPerGBMonth: 2,
  transferCostPerGB: 5,
  elasticity: {
    targetUtilization: 0.7,
    minimumInstances: 1,
    scaleUpDelayHours: 1,
  },
} as const;
