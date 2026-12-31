import type { BillingPreference, PlanRecord } from './validation';
import { roundGB } from './validation';

export type MatchStatus = 'matched' | 'zero' | 'exceeds_standard' | 'invalid';

export interface AnnualOption {
  plan: PlanRecord;
  eligible: boolean;
  remainingGB: number;
  note: string;
}

export interface OneTimeOption {
  plan: PlanRecord;
  coversTotalDemand: boolean;
  remainingGB: number | null;
  shortfallGB: number | null;
  note: string;
}

export interface PlanMatchResult {
  status: MatchStatus;
  demandGB: number;
  matchedPlan: PlanRecord | null;
  remainingGB: number | null;
  shortfallGB: number | null;
  summaryTitle: string;
  summaryBadge: string;
  summaryDetail: string;
  annualOption: AnnualOption | null;
  oneTimeOption: OneTimeOption | null;
  customExcludedNote: string;
  disclaimer: string;
}

export const MATCHER_DISCLAIMER =
  '仅按已知额度和付款条件初筛；实际消耗可能因节点计费规则及倍率发生变化。';

export const CUSTOM_EXCLUDED_NOTE =
  '定制套餐属于独立询价档（展示价 ¥680/月，500 GB/月参考额度），不参与标准月付自动初筛。';

export function matchPlans(
  plans: PlanRecord[],
  demandGB: number,
  billingPreference: BillingPreference = 'monthly'
): PlanMatchResult {
  const safeDemand = roundGB(demandGB);

  if (!Number.isFinite(safeDemand) || safeDemand < 0) {
    return {
      status: 'invalid',
      demandGB: 0,
      matchedPlan: null,
      remainingGB: null,
      shortfallGB: null,
      summaryTitle: '请输入有效流量数值',
      summaryBadge: '输入异常',
      summaryDetail: '当前输入无法计算，请检查每日用量、使用天数和流量倍率。',
      annualOption: null,
      oneTimeOption: null,
      customExcludedNote: CUSTOM_EXCLUDED_NOTE,
      disclaimer: MATCHER_DISCLAIMER,
    };
  }

  // Strictly only standard active monthly non-custom plans participate in default auto-matching.
  const monthlyPlans = plans
    .filter(
      (p) =>
        p.isActive &&
        !p.custom &&
        p.billingType === 'monthly' &&
        typeof p.monthlyTrafficGB === 'number' &&
        p.monthlyTrafficGB > 0
    )
    .sort((a, b) => (a.monthlyTrafficGB ?? 0) - (b.monthlyTrafficGB ?? 0));

  const annualPlan =
    plans.find(
      (p) =>
        p.isActive &&
        !p.custom &&
        p.billingType === 'annual' &&
        typeof p.monthlyTrafficGB === 'number'
    ) ?? null;

  const oneTimePlan =
    plans.find(
      (p) =>
        p.isActive &&
        !p.custom &&
        p.billingType === 'one_time' &&
        typeof p.totalTrafficGB === 'number'
    ) ?? null;

  // One-time evaluation (independent from monthly/annual ranking)
  let oneTimeOption: OneTimeOption | null = null;
  if (oneTimePlan && oneTimePlan.totalTrafficGB !== null) {
    const totalCap = oneTimePlan.totalTrafficGB;
    if (safeDemand === 0) {
      oneTimeOption = {
        plan: oneTimePlan,
        coversTotalDemand: true,
        remainingGB: totalCap,
        shortfallGB: null,
        note: `一次性套餐共 ${totalCap} GB（¥${oneTimePlan.price}/次），按总需求扣减，非每月发放；不参与月均排名。`,
      };
    } else if (safeDemand <= totalCap) {
      const rem = roundGB(totalCap - safeDemand);
      oneTimeOption = {
        plan: oneTimePlan,
        coversTotalDemand: true,
        remainingGB: rem,
        shortfallGB: null,
        note: `若 ${safeDemand} GB 为一次性总需求，一次性套餐（¥${oneTimePlan.price}/次，共 ${totalCap} GB）可覆盖，预计剩余 ${rem} GB；不与周期套餐做月均排名。`,
      };
    } else {
      const short = roundGB(safeDemand - totalCap);
      oneTimeOption = {
        plan: oneTimePlan,
        coversTotalDemand: false,
        remainingGB: null,
        shortfallGB: short,
        note: `若 ${safeDemand} GB 为一次性总需求，超出单份一次性套餐总量（共 ${totalCap} GB）约 ${short} GB；是否可叠加需以实际条款为准。`,
      };
    }
  }

  // Annual option evaluation (independent: only offered if user accepts annual AND demand <= 69 GB)
  let annualOption: AnnualOption | null = null;
  if (
    billingPreference === 'annual_ok' &&
    annualPlan &&
    annualPlan.monthlyTrafficGB !== null &&
    safeDemand > 0 &&
    safeDemand <= annualPlan.monthlyTrafficGB
  ) {
    const rem = roundGB(annualPlan.monthlyTrafficGB - safeDemand);
    annualOption = {
      plan: annualPlan,
      eligible: true,
      remainingGB: rem,
      note: `年付可选方案：轻量B版 ¥${annualPlan.price}/年（实际首付 ¥${annualPlan.firstPayment ?? annualPlan.price}，折算月均约 ¥${annualPlan.monthlyEquivalent?.toFixed(2) ?? '8.25'}，非月付价格），每月 ${annualPlan.monthlyTrafficGB} GB，预计剩余 ${rem} GB。`,
    };
  }

  if (safeDemand === 0) {
    return {
      status: 'zero',
      demandGB: 0,
      matchedPlan: null,
      remainingGB: null,
      shortfallGB: null,
      summaryTitle: '当前没有预计流量需求',
      summaryBadge: '无需求',
      summaryDetail: '预计用量为 0 GB，不强制推荐套餐。请调高每日用量或使用天数后再初筛。',
      annualOption: null,
      oneTimeOption,
      customExcludedNote: CUSTOM_EXCLUDED_NOTE,
      disclaimer: MATCHER_DISCLAIMER,
    };
  }

  const found = monthlyPlans.find((p) => (p.monthlyTrafficGB ?? 0) >= safeDemand) ?? null;

  if (!found) {
    const maxCap = monthlyPlans[monthlyPlans.length - 1]?.monthlyTrafficGB ?? 938;
    const shortfall = roundGB(safeDemand - maxCap);
    return {
      status: 'exceeds_standard',
      demandGB: safeDemand,
      matchedPlan: null,
      remainingGB: null,
      shortfallGB: shortfall,
      summaryTitle: '超出标准月付套餐额度',
      summaryBadge: '需联系站长',
      summaryDetail: `当前标准月付最高档为无界A版（${maxCap} GB/月，“无界”不代表无限流量），预计缺口 ${shortfall} GB。定制套餐不自动假定可覆盖任意流量，请联系站长 @XXFF555333 确认方案。`,
      annualOption: null,
      oneTimeOption,
      customExcludedNote: CUSTOM_EXCLUDED_NOTE,
      disclaimer: MATCHER_DISCLAIMER,
    };
  }

  const cap = found.monthlyTrafficGB ?? 0;
  const remaining = roundGB(cap - safeDemand);

  return {
    status: 'matched',
    demandGB: safeDemand,
    matchedPlan: found,
    remainingGB: remaining,
    shortfallGB: null,
    summaryTitle: found.displayName,
    summaryBadge: '按额度初筛',
    summaryDetail: `匹配标准月付 ${found.displayName}（${cap} GB/月，${found.priceDisplay}），预计剩余额度 ${remaining} GB。`,
    annualOption,
    oneTimeOption,
    customExcludedNote: CUSTOM_EXCLUDED_NOTE,
    disclaimer: MATCHER_DISCLAIMER,
  };
}
