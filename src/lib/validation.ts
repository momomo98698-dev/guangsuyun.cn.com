export type BillingType = 'annual' | 'monthly' | 'one_time' | 'custom';
export type InputBasis = 'actual_transfer' | 'already_billed';
export type BillingPreference = 'monthly' | 'annual_ok' | 'one_time_check';

export interface PlanRecord {
  planId: string;
  brandId: string;
  name: string;
  displayName: string;
  tableOrder: number;
  currency: string;
  price: number;
  priceDisplay: string;
  billingType: BillingType;
  billingPeriod: string;
  billingLabel: string;
  monthlyTrafficGB: number | null;
  totalTrafficGB: number | null;
  trafficDisplay: string;
  firstPayment: number | null;
  monthlyEquivalent: number | null;
  trafficMultiplier: number | null;
  resetPolicy: string | null;
  rollover: string | null;
  deviceLimit: string | null;
  validity: string | null;
  renewal: string | null;
  lineNote: string | null;
  regionNote: string | null;
  usageNote: string | null;
  custom: boolean;
  isActive: boolean;
  verificationStatus: string;
  verificationSource: string;
  sourceVersion: string;
  confirmedOn: string;
  reviewDue: string | null;
  publicPermission: boolean;
}

export interface RawCalculatorInput {
  dailyGB: number | string;
  days: number | string;
  multiplier?: number | string;
  inputBasis?: InputBasis;
  billingPreference?: BillingPreference;
  multiplierIsAssumed?: boolean;
  directTotalGB?: number | string | null;
}

export interface ValidatedCalculatorInput {
  dailyGB: number;
  days: number;
  multiplier: number;
  inputBasis: InputBasis;
  billingPreference: BillingPreference;
  multiplierIsAssumed: boolean;
  usedDirectTotal: boolean;
  directTotalGB: number | null;
}

export interface ValidationResult {
  ok: boolean;
  value: ValidatedCalculatorInput | null;
  errors: string[];
  fieldErrors: Partial<Record<'dailyGB' | 'days' | 'multiplier' | 'directTotalGB', string>>;
}

export const MAX_DAILY_GB = 100000;
export const MAX_DIRECT_TOTAL_GB = 1000000;
export const MAX_MULTIPLIER = 100;
export const MIN_DAYS = 1;
export const MAX_DAYS = 31;

/**
 * Round to 4 decimal places to eliminate IEEE-754 boundary artifacts
 * (e.g. 168.01 * 1 === 168.01 instead of 168.00999999999999).
 */
export function roundGB(value: number): number {
  return Math.round((value + Number.EPSILON) * 10000) / 10000;
}

function parseStrictFiniteNumber(raw: number | string | undefined | null): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function validateCalculatorInput(input: RawCalculatorInput): ValidationResult {
  const errors: string[] = [];
  const fieldErrors: ValidationResult['fieldErrors'] = {};

  const inputBasis: InputBasis =
    input.inputBasis === 'already_billed' ? 'already_billed' : 'actual_transfer';
  const billingPreference: BillingPreference =
    input.billingPreference === 'annual_ok' || input.billingPreference === 'one_time_check'
      ? input.billingPreference
      : 'monthly';

  const hasDirectTotal =
    input.directTotalGB !== null &&
    input.directTotalGB !== undefined &&
    String(input.directTotalGB).trim() !== '';

  let dailyGB = 0;
  let days = 30;
  let directTotalGB: number | null = null;

  if (hasDirectTotal) {
    const parsedDirect = parseStrictFiniteNumber(input.directTotalGB);
    if (parsedDirect === null) {
      const msg = '请输入有效的预计总流量数字（不支持空白、字母或无穷大）。';
      errors.push(msg);
      fieldErrors.directTotalGB = msg;
    } else if (parsedDirect < 0) {
      const msg = '预计总流量不能为负数。';
      errors.push(msg);
      fieldErrors.directTotalGB = msg;
    } else if (parsedDirect > MAX_DIRECT_TOTAL_GB) {
      const msg = `单次估算流量不能超过 ${MAX_DIRECT_TOTAL_GB.toLocaleString('en-US')} GB。`;
      errors.push(msg);
      fieldErrors.directTotalGB = msg;
    } else {
      directTotalGB = roundGB(parsedDirect);
    }
  } else {
    const parsedDaily = parseStrictFiniteNumber(input.dailyGB);
    if (parsedDaily === null) {
      const msg = '请输入有效的每日用量数字（支持小数，不支持空白或非数字）。';
      errors.push(msg);
      fieldErrors.dailyGB = msg;
    } else if (parsedDaily < 0) {
      const msg = '每日用量不能为负数。';
      errors.push(msg);
      fieldErrors.dailyGB = msg;
    } else if (parsedDaily > MAX_DAILY_GB) {
      const msg = `每日用量超出合理范围（上限 ${MAX_DAILY_GB.toLocaleString('en-US')} GB/天）。`;
      errors.push(msg);
      fieldErrors.dailyGB = msg;
    } else {
      dailyGB = roundGB(parsedDaily);
    }

    const parsedDays = parseStrictFiniteNumber(input.days);
    if (parsedDays === null) {
      const msg = '请输入有效的使用天数（1 至 31 天的整数）。';
      errors.push(msg);
      fieldErrors.days = msg;
    } else if (parsedDays < MIN_DAYS || parsedDays > MAX_DAYS || !Number.isInteger(parsedDays)) {
      const msg = `使用天数需为 ${MIN_DAYS} 至 ${MAX_DAYS} 之间的整数。`;
      errors.push(msg);
      fieldErrors.days = msg;
    } else {
      days = parsedDays;
    }
  }

  let multiplier = 1;
  let multiplierIsAssumed = input.multiplierIsAssumed ?? false;

  if (
    input.multiplier === undefined ||
    input.multiplier === null ||
    String(input.multiplier).trim() === ''
  ) {
    multiplier = 1;
    multiplierIsAssumed = true;
  } else {
    const parsedMult = parseStrictFiniteNumber(input.multiplier);
    if (parsedMult === null) {
      const msg = '流量倍率须为大于 0 的有效数字。';
      errors.push(msg);
      fieldErrors.multiplier = msg;
    } else if (parsedMult <= 0) {
      const msg = '流量倍率必须大于 0。';
      errors.push(msg);
      fieldErrors.multiplier = msg;
    } else if (parsedMult > MAX_MULTIPLIER) {
      const msg = `流量倍率超出合理范围（上限 ${MAX_MULTIPLIER} 倍）。`;
      errors.push(msg);
      fieldErrors.multiplier = msg;
    } else {
      multiplier = roundGB(parsedMult);
    }
  }

  if (errors.length > 0) {
    return { ok: false, value: null, errors, fieldErrors };
  }

  return {
    ok: true,
    value: {
      dailyGB,
      days,
      multiplier,
      inputBasis,
      billingPreference,
      multiplierIsAssumed,
      usedDirectTotal: hasDirectTotal,
      directTotalGB,
    },
    errors: [],
    fieldErrors: {},
  };
}
