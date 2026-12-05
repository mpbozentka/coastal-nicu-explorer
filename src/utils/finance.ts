import type { Hospital, PayStage } from '../data/types';

export interface ParsedRange {
  low: number;
  high: number;
  midpoint: number;
}

export interface FinancialSnapshot {
  hourlyRangeLabel: string;
  hourlyMidpoint: number;
  monthlyGrossRangeLabel: string;
  monthlyGrossMidpoint: number;
  takeHomeRate: number;
  isNoIncomeTaxState: boolean;
  estMonthlyTakeHome: number;
  fullMidpointRent: number;
  effectiveRent: number;
  isSplitRent: boolean;
  rentRange: ParsedRange;
  leftoverCash: number;
  rentSharePercent: number;
  leftoverSharePercent: number;
}

export interface NicuLevelInfo {
  /** 4 = Level IV, 3 = Level III, 2 = Level II, 0 = None / Women's & Children's */
  tier: number;
  badgeLabel: string;
  isHighAcuity: boolean;
}

export interface WaitingPeriodInfo {
  /** Estimated wait in days (lower is better; 0 = Day 1 / incoming hire) */
  estimatedDays: number;
  shortLabel: string;
}

export interface SplitHospitalName {
  primary: string;
  subtitle: string | null;
}

/**
 * Safely extracts a numeric currency range (or single value) from messy human-readable
 * strings such as:
 * - "$26–$30/hr"
 * - "$4,050–$4,680/mo (36 hr/wk)"
 * - "$1,452 (1BR) / $1,716 (2BR)"
 * - "$1,492 (1BR) / $1,695 (2BR) in Beaufort; $1,450 avg in nearby Port Royal"
 * - "$1,500–$1,690/mo (Savannah avg $1,690; Pooler $1,802)"
 *
 * Guarantees finite numbers and never returns NaN.
 */
export function parseCurrencyRange(raw: string | undefined | null): ParsedRange {
  if (!raw || typeof raw !== 'string') {
    return { low: 0, high: 0, midpoint: 0 };
  }

  // Focus on the primary clause before any semicolon commentary
  const primaryClause = raw.split(';')[0] ?? raw;

  // 1. Prefer an explicit dash/en-dash currency range like "$1,500–$1,690" or "$26-$30"
  const dashRangeMatch = primaryClause.match(
    /\$\s*([\d,]+(?:\.\d+)?)\s*[–—-]\s*\$?\s*([\d,]+(?:\.\d+)?)/,
  );
  if (dashRangeMatch) {
    const a = toSafeNumber(dashRangeMatch[1]);
    const b = toSafeNumber(dashRangeMatch[2]);
    if (a > 0 && b > 0) {
      const low = Math.min(a, b);
      const high = Math.max(a, b);
      return { low, high, midpoint: (low + high) / 2 };
    }
  }

  // 2. Otherwise strip parenthetical commentary that isn't a bedroom label like "(1BR)"/"(2BR)"
  //    and extract the first one or two "$..." currency amounts.
  const withoutNotes = primaryClause.replace(/\((?!\s*\d\s*BR\s*\))[^)]*\)/gi, ' ');
  const dollarMatches = Array.from(withoutNotes.matchAll(/\$\s*([\d,]+(?:\.\d+)?)/g))
    .map((m) => toSafeNumber(m[1]))
    .filter((n) => n > 0);

  if (dollarMatches.length >= 2) {
    const first = dollarMatches[0];
    const second = dollarMatches[1];
    const low = Math.min(first, second);
    const high = Math.max(first, second);
    return { low, high, midpoint: (low + high) / 2 };
  }

  if (dollarMatches.length === 1) {
    const val = dollarMatches[0];
    return { low: val, high: val, midpoint: val };
  }

  // 3. Final fallback: any bare number in the primary clause
  const anyNumberMatch = primaryClause.match(/([\d,]+(?:\.\d+)?)/);
  if (anyNumberMatch) {
    const val = toSafeNumber(anyNumberMatch[1]);
    return { low: val, high: val, midpoint: val };
  }

  return { low: 0, high: 0, midpoint: 0 };
}

function toSafeNumber(numStr: string | undefined): number {
  if (!numStr) return 0;
  const parsed = Number.parseFloat(numStr.replace(/,/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function getTakeHomeRate(state: string): number {
  return state.trim().toUpperCase() === 'FL' ? 0.82 : 0.78;
}

export function getFinancialSnapshot(
  hospital: Hospital,
  stage: PayStage,
  splitRent = true,
): FinancialSnapshot {
  const { payVsRentMath, state } = hospital;
  const hourlyRaw =
    stage === 'lpn' ? payVsRentMath.startingLpnHourly : payVsRentMath.newGradRnHourly;
  const monthlyGrossRaw =
    stage === 'lpn'
      ? payVsRentMath.startingLpnMonthlyGross
      : payVsRentMath.newGradRnMonthlyGross;

  const hourlyParsed = parseCurrencyRange(hourlyRaw);
  const grossParsed = parseCurrencyRange(monthlyGrossRaw);
  const rentParsed = parseCurrencyRange(payVsRentMath.avgRent1To2Br);

  const takeHomeRate = getTakeHomeRate(state);
  const isNoIncomeTaxState = state.trim().toUpperCase() === 'FL';

  // Fallback to hourly * 36 * 52 / 12 if monthly gross string were ever empty
  const monthlyGrossMidpoint =
    grossParsed.midpoint > 0
      ? grossParsed.midpoint
      : Math.round((hourlyParsed.midpoint * 36 * 52) / 12);

  const estMonthlyTakeHome = Math.round(monthlyGrossMidpoint * takeHomeRate);
  const fullMidpointRent = Math.round(rentParsed.midpoint);
  const effectiveRent = splitRent
    ? Math.round(rentParsed.midpoint / 2)
    : fullMidpointRent;
  const leftoverCash = estMonthlyTakeHome - effectiveRent;

  let rentSharePercent = 0;
  let leftoverSharePercent = 0;
  if (estMonthlyTakeHome > 0) {
    const rawRentPct = Math.round((effectiveRent / estMonthlyTakeHome) * 100);
    rentSharePercent = Math.max(0, Math.min(100, rawRentPct));
    leftoverSharePercent = Math.max(0, 100 - rentSharePercent);
  }

  return {
    hourlyRangeLabel: hourlyRaw || '$0/hr',
    hourlyMidpoint: hourlyParsed.midpoint,
    monthlyGrossRangeLabel: monthlyGrossRaw || '$0/mo',
    monthlyGrossMidpoint,
    takeHomeRate,
    isNoIncomeTaxState,
    estMonthlyTakeHome,
    fullMidpointRent,
    effectiveRent,
    isSplitRent: splitRent,
    rentRange: rentParsed,
    leftoverCash,
    rentSharePercent,
    leftoverSharePercent,
  };
}

export function formatCurrency(amount: number, options?: { signed?: boolean }): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const absFormatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Math.abs(safe));

  if (safe < 0) {
    return `-${absFormatted}`;
  }
  if (options?.signed && safe > 0) {
    return `+${absFormatted}`;
  }
  return absFormatted;
}

/**
 * Extracts condensed NICU level while defending against negations like
 * "no Level II/III NICU on site".
 */
export function parseNicuLevel(nicuLevelRaw: string): NicuLevelInfo {
  const normalized = nicuLevelRaw || '';

  // Remove negated phrases like "no Level II/III NICU on site"
  const withoutNegated = normalized.replace(/\bno\s+level\s+[ivx/\-\s]+nicu[^)]*/gi, '');

  if (/\blevel\s*(?:iv|4)\b/i.test(withoutNegated)) {
    return { tier: 4, badgeLabel: 'Level IV NICU', isHighAcuity: true };
  }
  if (/\blevel\s*(?:iii|3)\b/i.test(withoutNegated)) {
    return { tier: 3, badgeLabel: 'Level III NICU', isHighAcuity: true };
  }
  if (/\blevel\s*(?:ii|2)\b/i.test(withoutNegated)) {
    return { tier: 2, badgeLabel: 'Level II NICU', isHighAcuity: false };
  }
  return { tier: 0, badgeLabel: "Women's & Children's", isHighAcuity: false };
}

/**
 * Estimates tuition assistance waiting period in days for accurate comparison ranking.
 * Distinguishes Day 1 direct funding / incoming-hire eligibility from Day 1 coaching-only.
 */
export function parseWaitingPeriod(waitingPeriodRaw: string): WaitingPeriodInfo {
  const text = (waitingPeriodRaw || '').trim();
  const lower = text.toLowerCase();

  // Incoming hires / Day 1 pre-paid funding portal
  if (lower.includes('incoming new hires')) {
    return { estimatedDays: 0, shortLabel: 'Day 1 / New Hires' };
  }
  if (lower.includes('day 1') && !lower.includes('day 1 coaching')) {
    return { estimatedDays: 0, shortLabel: 'Day 1 (Pre-paid)' };
  }

  // Check for "90 days–6 months" or similar mixed ranges
  if (/90\s*days?\s*[–—-]\s*6\s*months?/i.test(text)) {
    return { estimatedDays: 135, shortLabel: '90 days–6 mos' };
  }

  // Check for "6 months to 2 years"
  if (/6\s*months?\s*(?:to|[–—-])\s*2\s*years?/i.test(text)) {
    return { estimatedDays: 455, shortLabel: '6 mos–2 yrs' };
  }

  // Check for "6–12 months"
  const monthRange = text.match(/(\d+)\s*[–—-]\s*(\d+)\s*months?/i);
  if (monthRange) {
    const low = toSafeNumber(monthRange[1]);
    const high = toSafeNumber(monthRange[2]);
    return {
      estimatedDays: Math.round(((low + high) / 2) * 30),
      shortLabel: `${low}–${high} months`,
    };
  }

  // Single days match (e.g. "90 days")
  const singleDays = text.match(/(\d+)\s*days?/i);
  if (singleDays) {
    const days = toSafeNumber(singleDays[1]);
    return { estimatedDays: days, shortLabel: `${days} days` };
  }

  // Single months match (e.g. "6 months")
  const singleMonths = text.match(/(\d+)\s*months?/i);
  if (singleMonths) {
    const months = toSafeNumber(singleMonths[1]);
    return {
      estimatedDays: months * 30,
      shortLabel: months === 1 ? '1 month' : `${months} months`,
    };
  }

  // Single years match
  const singleYears = text.match(/(\d+)\s*years?/i);
  if (singleYears) {
    const years = toSafeNumber(singleYears[1]);
    return {
      estimatedDays: years * 365,
      shortLabel: years === 1 ? '1 year' : `${years} years`,
    };
  }

  return { estimatedDays: 365, shortLabel: 'Verify w/ HR' };
}

/**
 * Splits a trailing parenthetical facility/system note onto a cleaner subtitle line
 * while preserving the complete hospital name visibly on screen.
 */
export function splitHospitalName(hospitalSystem: string): SplitHospitalName {
  const match = hospitalSystem.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (!match) {
    return { primary: hospitalSystem, subtitle: null };
  }
  return {
    primary: match[1].trim(),
    subtitle: match[2].trim(),
  };
}

export function getRegionShortLabel(regionCategory: string): string {
  if (regionCategory === 'Priority Coastal NC/SC') {
    return 'Priority Coastal';
  }
  if (regionCategory.toLowerCase().includes('benchmark')) {
    return 'Nearby Benchmark';
  }
  return regionCategory;
}
