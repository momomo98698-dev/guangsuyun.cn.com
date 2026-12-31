import { describe, expect, it } from 'vitest';
import plansJson from '../src/data/plans.json';
import type { PlanRecord } from '../src/lib/validation';
import { matchPlans } from '../src/lib/plan-matcher';

const plans = plansJson as PlanRecord[];

describe('Plan matcher boundaries & product semantics (cases 03-10, 13, 14, 16, 17)', () => {
  const boundaryCases: Array<[number, string | null, string]> = [
    [168, '极速A版', 'matched'],
    [168.01, '流光C版', 'matched'],
    [268, '流光C版', 'matched'],
    [268.01, '量子B版', 'matched'],
    [568, '量子B版', 'matched'],
    [568.01, '无界A版', 'matched'],
    [938, '无界A版', 'matched'],
    [938.01, null, 'exceeds_standard'],
  ];

  it.each(boundaryCases)('Demand %s GB -> %s (%s)', (demand, expectedName, expectedStatus) => {
    const res = matchPlans(plans, demand, 'monthly');
    expect(res.status).toBe(expectedStatus);
    expect(res.matchedPlan?.displayName ?? null).toBe(expectedName);
  });

  it('Case 13: annual plan 轻量B版 is only shown when annual_ok AND <= 69 GB', () => {
    const notOk = matchPlans(plans, 60, 'monthly');
    expect(notOk.annualOption).toBeNull();

    const ok = matchPlans(plans, 60, 'annual_ok');
    expect(ok.annualOption?.eligible).toBe(true);
    expect(ok.annualOption?.plan.price).toBe(99);
    expect(ok.annualOption?.plan.firstPayment).toBe(99);
    expect(ok.annualOption?.plan.monthlyEquivalent).toBe(8.25);
    expect(ok.annualOption?.note).toContain('非月付价格');

    const over69 = matchPlans(plans, 70, 'annual_ok');
    expect(over69.annualOption).toBeNull();
  });

  it('Case 14: one-time plan reports total 247 GB and never monthly 247 GB', () => {
    const res = matchPlans(plans, 200, 'one_time_check');
    expect(res.oneTimeOption?.plan.price).toBe(147);
    expect(res.oneTimeOption?.plan.totalTrafficGB).toBe(247);
    expect(res.oneTimeOption?.plan.monthlyTrafficGB).toBeNull();
    expect(res.oneTimeOption?.coversTotalDemand).toBe(true);
    expect(res.oneTimeOption?.note).toContain('共 247 GB');
    expect(res.oneTimeOption?.note).not.toContain('247 GB/月');
  });

  it('Case 16 & 17: exactly 7 verified plans, custom plan excluded from auto matching', () => {
    expect(plans).toHaveLength(7);
    const custom = plans.find((p) => p.planId === 'JC-001-P07');
    expect(custom?.custom).toBe(true);
    expect(custom?.displayName).toBe('定制套餐');

    // Even at 500 GB (exact custom reference amount), matcher picks 量子B版 (568 GB), NEVER 定制套餐!
    const at500 = matchPlans(plans, 500, 'monthly');
    expect(at500.matchedPlan?.displayName).toBe('量子B版');
    expect(at500.matchedPlan?.custom).toBe(false);

    // At 1500 GB, does NOT pretend custom covers arbitrary traffic.
    const at1500 = matchPlans(plans, 1500, 'monthly');
    expect(at1500.status).toBe('exceeds_standard');
    expect(at1500.matchedPlan).toBeNull();
  });
});
