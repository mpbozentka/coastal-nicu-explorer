export interface LpnHiringAndNicuPathway {
  nicuLevel: string;
  inpatientLpnHiring: boolean;
  transferPathway: string;
}

export interface TuitionAndBridgeSupport {
  tuitionAssistance: string;
  waitingPeriod: string;
  workCommitment: string;
  closestBridgeProgram: string;
}

export interface PayVsRentMath {
  startingLpnHourly: string;
  startingLpnMonthlyGross: string;
  newGradRnHourly: string;
  newGradRnMonthlyGross: string;
  avgRent1To2Br: string;
  affordabilityTake: string;
}

export interface RealNurseCulture {
  overallVibe: string;
  watchOuts: string;
}

export interface CoastalLifestyle {
  nearestBeach: string;
  beachDriveMinutes: number;
  twentiesCoupleVibe: string;
  localBankingNote: string;
}

export interface Hospital {
  rank: number;
  hospitalSystem: string;
  city: string;
  state: string;
  regionCategory: string;
  lpnHiringAndNicuPathway: LpnHiringAndNicuPathway;
  tuitionAndBridgeSupport: TuitionAndBridgeSupport;
  payVsRentMath: PayVsRentMath;
  realNurseCulture: RealNurseCulture;
  coastalLifestyle: CoastalLifestyle;
}

export type PayStage = 'lpn' | 'rn';

export type FilterKey =
  | 'all'
  | 'carolinas'
  | 'under20Beach'
  | 'inpatientLpn'
  | 'highLevelNicu'
  | 'saved';

export type SortKey = 'rank' | 'leftoverCash' | 'closestBeach' | 'highestRnPay';
