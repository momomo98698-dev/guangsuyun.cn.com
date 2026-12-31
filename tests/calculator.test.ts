import { describe, expect, it } from 'vitest';
import plansJson from '../src/data/plans.json';
import type { PlanRecord } from '../src/lib/validation';
import { calculateTrafficAndMatch, compareAnnualBillingStrategies } from '../src/lib/calculator';

const plans = plansJson as PlanRecord[];

describe('Traffic calculator core & validation (cases 01-15)', () => {
  it('Case 01: 5 GB/day * 30 days = 150 GB -> 极速A版, remaining 18 GB', () => {
    const res = calculateTrafficAndMatch({ dailyGB: 5, days: 30 }, plans);
    expect(res.validation.ok).toBe(true);
    expect(res.billedTrafficGB).toBe(150);
    expect(res.match.matchedPlan?.displayName).toBe('极速A版');
    expect(res.match.remainingGB).toBe(18);
    expect(res.multiplierIsAssumed).toBe(true);
  });

  it('Case 02: 10 GB/day * 30 days = 300 GB -> 量子B版, remaining 268 GB', () => {
    const res = calculateTrafficAndMatch({ dailyGB: 10, days: 30 }, plans);
    expect(res.billedTrafficGB).toBe(300);
    expect(res.match.matchedPlan?.displayName).toBe('量子B版');
    expect(res.match.remainingGB).toBe(268);
  });

  it('Case 11: 0 GB input -> zero state, no forced recommendation', () => {
    const res = calculateTrafficAndMatch({ dailyGB: 0, days: 30 }, plans);
    expect(res.validation.ok).toBe(true);
    expect(res.billedTrafficGB).toBe(0);
    expect(res.match.status).toBe('zero');
    expect(res.match.matchedPlan).toBeNull();
  });

  it('Case 12: negative, blank, non-numeric, Infinity, extreme values rejected cleanly', () => {
    const badInputs = [
      { dailyGB: -1, days: 30 },
      { dailyGB: '', days: 30 },
      { dailyGB: 'abc', days: 30 },
      { dailyGB: Number.POSITIVE_INFINITY, days: 30 },
      { dailyGB: Number.NaN, days: 30 },
      { dailyGB: 9999999, days: 30 },
      { dailyGB: 5, days: 0 },
      { dailyGB: 5, days: 32 },
      { dailyGB: 5, days: 10.5 },
      { dailyGB: 5, days: 30, multiplier: 0 },
      { dailyGB: 5, days: 30, multiplier: -2 },
      { dailyGB: 5, days: 30, multiplier: 'NaN' },
    ];

    for (const inp of badInputs) {
      const res = calculateTrafficAndMatch(inp, plans);
      expect(res.validation.ok).toBe(false);
      expect(res.billedTrafficGB).toBeNull();
      expect(Number.isNaN(res.billedTrafficGB)).toBe(false);
      expect(res.formulaText).not.toContain('NaN');
      expect(res.formulaText).not.toContain('Infinity');
    }
  });

  it('Case 15: actual transfer 10 GB x multiplier 2 = 20 GB; already_billed 20 GB stays 20 GB', () => {
    const actual = calculateTrafficAndMatch(
      { dailyGB: 10, days: 1, multiplier: 2, inputBasis: 'actual_transfer' },
      plans
    );
    expect(actual.billedTrafficGB).toBe(20);
    expect(actual.appliedMultiplier).toBe(2);

    const already = calculateTrafficAndMatch(
      { dailyGB: 20, days: 1, multiplier: 2, inputBasis: 'already_billed' },
      plans
    );
    expect(already.billedTrafficGB).toBe(20);
    expect(already.appliedMultiplier).toBe(1);
    expect(already.formulaText).toContain('不重复乘倍率');
  });

  it('Handles directTotalGB decimal inputs accurately without float drift', () => {
    const res = calculateTrafficAndMatch(
      { dailyGB: 5, days: 30, directTotalGB: '168.01', inputBasis: 'actual_transfer', multiplier: 1 },
      plans
    );
    expect(res.validation.ok).toBe(true);
    expect(res.billedTrafficGB).toBe(168.01);
    expect(res.match.matchedPlan?.displayName).toBe('流光C版');
  });

  it('Compares 12-month annual vs on-demand monthly vs one-time pool accurately', () => {
    const lightSteady = compareAnnualBillingStrategies(50, 12, plans);
    expect(lightSteady.annualPlan.eligible).toBe(true);
    expect(lightSteady.annualPlan.annualCost).toBe(99);
    expect(lightSteady.monthlyOnDemand.annualCost).toBe(300);
    expect(lightSteady.oneTimePool?.packsNeeded).toBe(3);

    const seasonal = compareAnnualBillingStrategies(40, 4, plans);
    expect(seasonal.annualTotalDemandGB).toBe(160);
    expect(seasonal.monthlyOnDemand.annualCost).toBe(100);
    expect(seasonal.oneTimePool?.packsNeeded).toBe(1);
    expect(seasonal.oneTimePool?.annualCost).toBe(147);

    const overCap = compareAnnualBillingStrategies(1000, 12, plans);
    expect(overCap.annualPlan.eligible).toBe(false);
    expect(overCap.monthlyOnDemand.annualCost).toBeNull();
  });
});
