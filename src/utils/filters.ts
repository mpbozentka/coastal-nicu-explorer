import type { FilterKey, Hospital, PayStage, SortKey } from '../data/types';
import { getFinancialSnapshot, parseNicuLevel } from './finance';

export interface FilterOption {
  key: FilterKey;
  label: string;
}

export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'rank', label: 'Overall Rank' },
  { key: 'leftoverCash', label: 'Most Leftover Cash' },
  { key: 'closestBeach', label: 'Closest to Beach' },
  { key: 'highestRnPay', label: 'Highest RN Pay' },
];

export function matchesFilter(
  hospital: Hospital,
  filter: FilterKey,
  savedRanks: number[],
): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'carolinas':
      return hospital.regionCategory === 'Priority Coastal NC/SC';
    case 'under20Beach':
      return hospital.coastalLifestyle.beachDriveMinutes < 20;
    case 'inpatientLpn':
      return hospital.lpnHiringAndNicuPathway.inpatientLpnHiring === true;
    case 'highLevelNicu':
      return parseNicuLevel(hospital.lpnHiringAndNicuPathway.nicuLevel).isHighAcuity;
    case 'saved':
      return savedRanks.includes(hospital.rank);
    default:
      return true;
  }
}

export function sortHospitals(
  hospitals: Hospital[],
  sortBy: SortKey,
  payStage: PayStage,
  splitRent = true,
): Hospital[] {
  const copy = [...hospitals];

  copy.sort((a, b) => {
    switch (sortBy) {
      case 'leftoverCash': {
        const diff =
          getFinancialSnapshot(b, payStage, splitRent).leftoverCash -
          getFinancialSnapshot(a, payStage, splitRent).leftoverCash;
        return diff !== 0 ? diff : a.rank - b.rank;
      }
      case 'closestBeach': {
        const diff =
          a.coastalLifestyle.beachDriveMinutes - b.coastalLifestyle.beachDriveMinutes;
        return diff !== 0 ? diff : a.rank - b.rank;
      }
      case 'highestRnPay': {
        const diff =
          getFinancialSnapshot(b, 'rn').hourlyMidpoint -
          getFinancialSnapshot(a, 'rn').hourlyMidpoint;
        return diff !== 0 ? diff : a.rank - b.rank;
      }
      case 'rank':
      default:
        return a.rank - b.rank;
    }
  });

  return copy;
}
