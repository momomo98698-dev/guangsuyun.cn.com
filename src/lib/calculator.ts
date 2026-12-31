import {
  roundGB,
  validateCalculatorInput,
  type BillingPreference,
  type InputBasis,
  type PlanRecord,
  type RawCalculatorInput,
  type ValidationResult,
} from './validation';
import { matchPlans, type PlanMatchResult } from './plan-matcher';

export interface CalculatorResult {
  validation: ValidationResult;
  rawDemandGB: number | null;
  billedTrafficGB: number | null;
  appliedMultiplier: number | null;
  inputBasis: InputBasis;
  billingPreference: BillingPreference;
  multiplierIsAssumed: boolean;
  formulaText: string;
  assumptionNote: string | null;
  match: PlanMatchResult;
}

export const DEFAULT_CALCULATOR_INPUT: Required<
  Pick<RawCalculatorInput, 'dailyGB' | 'days' | 'multiplier' | 'inputBasis' | 'billingPreference'>
> = {
  dailyGB: 5,
  days: 30,
  multiplier: 1,
  inputBasis: 'actual_transfer',
  billingPreference: 'monthly',
};

export function formatGB(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = roundGB(value);
  if (Number.isInteger(rounded)) return String(rounded);
  return String(rounded);
}

/**
 * Pure traffic calculation & plan screening engine.
 * - actual_transfer: billed = dailyGB * days * multiplier (or directTotalGB * multiplier)
 * - already_billed:  billed = dailyGB * days (or directTotalGB) — NEVER multiplies by multiplier again!
 */
export function calculateTrafficAndMatch(
  input: RawCalculatorInput,
  plans: PlanRecord[]
): CalculatorResult {
  const validation = validateCalculatorInput(input);

  if (!validation.ok || !validation.value) {
    const match = matchPlans(plans, -1, input.billingPreference ?? 'monthly');
    return {
      validation,
      rawDemandGB: null,
      billedTrafficGB: null,
      appliedMultiplier: null,
      inputBasis: input.inputBasis === 'already_billed' ? 'already_billed' : 'actual_transfer',
      billingPreference:
        input.billingPreference === 'annual_ok' || input.billingPreference === 'one_time_check'
          ? input.billingPreference
          : 'monthly',
      multiplierIsAssumed: false,
      formulaText: validation.errors[0] ?? '输入有误，请修正后再试。',
      assumptionNote: null,
      match,
    };
  }

  const v = validation.value;
  const rawDemandGB = v.usedDirectTotal
    ? roundGB(v.directTotalGB ?? 0)
    : roundGB(v.dailyGB * v.days);

  const isAlreadyBilled = v.inputBasis === 'already_billed';
  const appliedMultiplier = isAlreadyBilled ? 1 : v.multiplier;
  const billedTrafficGB = isAlreadyBilled ? rawDemandGB : roundGB(rawDemandGB * v.multiplier);

  let formulaText: string;
  if (v.usedDirectTotal) {
    formulaText = isAlreadyBilled
      ? `已计费总量 ${formatGB(rawDemandGB)} GB（不重复乘倍率）`
      : `${formatGB(rawDemandGB)} GB × ${formatGB(v.multiplier)} 倍 = ${formatGB(billedTrafficGB)} GB`;
  } else {
    formulaText = isAlreadyBilled
      ? `${formatGB(v.dailyGB)} GB/天 × ${v.days} 天 = ${formatGB(billedTrafficGB)} GB（已计费口径，不重复乘倍率）`
      : `${formatGB(v.dailyGB)} GB/天 × ${v.days} 天 × ${formatGB(v.multiplier)} 倍 = ${formatGB(billedTrafficGB)} GB`;
  }

  const assumptionNote = isAlreadyBilled
    ? '当前按“已是计费流量”口径估算，已跳过倍率相乘，避免重复计算。'
    : v.multiplierIsAssumed
      ? '当前流量倍率未单独指定，按假设倍率 1× 估算（源资料标注前六款全节点 1 倍计费，实际请以节点规则为准）。'
      : `当前按已知倍率 ${formatGB(v.multiplier)}× 计算预计计费流量。`;

  const match = matchPlans(plans, billedTrafficGB, v.billingPreference);

  return {
    validation,
    rawDemandGB,
    billedTrafficGB,
    appliedMultiplier,
    inputBasis: v.inputBasis,
    billingPreference: v.billingPreference,
    multiplierIsAssumed: v.multiplierIsAssumed,
    formulaText,
    assumptionNote,
    match,
  };
}

export interface AnnualStrategyComparison {
  activeMonths: number;
  monthlyBilledGB: number;
  annualTotalDemandGB: number;
  annualPlan: { eligible: boolean; planName: string; annualCost: number | null; note: string };
  monthlyOnDemand: { planName: string | null; monthlyPrice: number | null; annualCost: number | null; note: string };
  oneTimePool: { packsNeeded: number; annualCost: number; totalPoolGB: number; note: string } | null;
}

/**
 * Pure 12-month cost comparison helper across annual (轻量B版), on-demand monthly,
 * and one-time total traffic pool (一次性套餐). Strictly uses plans.json data.
 */
export function compareAnnualBillingStrategies(
  monthlyBilledGB: number,
  activeMonthsRaw: number,
  plans: PlanRecord[]
): AnnualStrategyComparison {
  const activeMonths = Math.min(12, Math.max(1, Math.round(Number.isFinite(activeMonthsRaw) ? activeMonthsRaw : 12)));
  const monthlyGB = Math.max(0, roundGB(Number.isFinite(monthlyBilledGB) ? monthlyBilledGB : 0));
  const annualTotalDemandGB = roundGB(monthlyGB * activeMonths);

  const lightB = plans.find((p) => p.billingType === 'annual' && p.isActive);
  const oneTime = plans.find((p) => p.billingType === 'one_time' && p.isActive);
  const monthlyMatch = matchPlans(plans, monthlyGB, 'monthly');

  const annualCap = lightB?.monthlyTrafficGB ?? 69;
  const annualEligible = Boolean(lightB && monthlyGB <= annualCap);
  const annualPlan = {
    eligible: annualEligible,
    planName: lightB?.displayName ?? '轻量B版',
    annualCost: annualEligible && lightB ? lightB.price : null,
    note: !lightB
      ? '暂无在售年付方案'
      : monthlyGB === 0
        ? '当前无需求，不建议购入年付锁定资金'
        : annualEligible
          ? `年付一次付清 ¥${lightB.price}（每月 ${annualCap} GB），折算月均 ¥${lightB.monthlyEquivalent} 并非单月价`
          : `单月 ${formatGB(monthlyGB)} GB 超出 ${lightB.displayName} ${annualCap} GB/月上限`,
  };

  const mp = monthlyMatch.matchedPlan;
  const monthlyOnDemand = {
    planName: mp?.displayName ?? null,
    monthlyPrice: mp?.price ?? null,
    annualCost: mp ? mp.price * activeMonths : null,
    note:
      monthlyGB === 0
        ? '当前无流量需求'
        : mp
          ? `仅在活跃的 ${activeMonths} 个月续费 ${mp.displayName}（¥${mp.price}/月），闲置 ${12 - activeMonths} 个月零支出`
          : '超出常规月付 938 GB/月上限，需联系站长人工评估',
  };

  const oneTimeCap = oneTime?.totalTrafficGB ?? 247;
  const packsNeeded = annualTotalDemandGB === 0 ? 0 : Math.ceil(annualTotalDemandGB / oneTimeCap);
  const oneTimePool = oneTime
    ? {
        packsNeeded,
        annualCost: packsNeeded * oneTime.price,
        totalPoolGB: packsNeeded * oneTimeCap,
        note:
          annualTotalDemandGB === 0
            ? '当前无流量需求'
            : `按总计 ${formatGB(annualTotalDemandGB)} GB ÷ ${oneTimeCap} GB 向上取整需 ${packsNeeded} 份（总量池非每月刷新）`,
      }
    : null;

  return {
    activeMonths,
    monthlyBilledGB: monthlyGB,
    annualTotalDemandGB,
    annualPlan,
    monthlyOnDemand,
    oneTimePool,
  };
}
