import { useEffect } from 'react';
import {
  Check,
  Heart,
  MapPin,
  Trophy,
  Waves,
  X,
} from 'lucide-react';
import type { Hospital, PayStage } from '../data/types';
import {
  formatCurrency,
  getFinancialSnapshot,
  parseNicuLevel,
  parseWaitingPeriod,
  splitHospitalName,
} from '../utils/finance';
import { getHospitalPhoto } from '../utils/images';
import { PaycheckToggle } from './PaycheckToggle';

interface CompareModalProps {
  isOpen: boolean;
  hospitals: Hospital[];
  payStage: PayStage;
  splitRent: boolean;
  onPayStageChange: (stage: PayStage) => void;
  onRemoveSaved: (rank: number) => void;
  onOpenRoadmap: (hospital: Hospital) => void;
  onClose: () => void;
}

export function CompareModal({
  isOpen,
  hospitals,
  payStage,
  splitRent,
  onPayStageChange,
  onRemoveSaved,
  onOpenRoadmap,
  onClose,
}: CompareModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || hospitals.length < 2) return null;

  const enriched = hospitals.map((hospital) => ({
    hospital,
    name: splitHospitalName(hospital.hospitalSystem),
    photo: getHospitalPhoto(hospital.rank),
    finance: getFinancialSnapshot(hospital, payStage, splitRent),
    nicu: parseNicuLevel(hospital.lpnHiringAndNicuPathway.nicuLevel),
    waiting: parseWaitingPeriod(hospital.tuitionAndBridgeSupport.waitingPeriod),
  }));

  const maxLeftover = Math.max(...enriched.map((e) => e.finance.leftoverCash));
  const minBeachMins = Math.min(
    ...enriched.map((e) => e.hospital.coastalLifestyle.beachDriveMinutes),
  );
  const maxNicuTier = Math.max(...enriched.map((e) => e.nicu.tier));
  const minWaitDays = Math.min(...enriched.map((e) => e.waiting.estimatedDays));
  const maxHourly = Math.max(...enriched.map((e) => e.finance.hourlyMidpoint));

  const hasMixedInpatient =
    enriched.some((e) => e.hospital.lpnHiringAndNicuPathway.inpatientLpnHiring) &&
    enriched.some((e) => !e.hospital.lpnHiringAndNicuPathway.inpatientLpnHiring);

  const allSameLeftover = enriched.every((e) => e.finance.leftoverCash === maxLeftover);
  const allSameBeach = enriched.every(
    (e) => e.hospital.coastalLifestyle.beachDriveMinutes === minBeachMins,
  );
  const allSameNicu = enriched.every((e) => e.nicu.tier === maxNicuTier);
  const allSameWait = enriched.every((e) => e.waiting.estimatedDays === minWaitDays);

  const stickyColClass =
    'sticky left-0 z-10 bg-white min-w-[126px] w-[126px] sm:min-w-[172px] sm:w-[172px] px-4 sm:px-5 py-4 font-semibold text-[#1E2A2E] border-r border-[#1E2A2E]/10 shadow-[4px_0_10px_-6px_rgba(30,42,46,0.14)] align-top';

  return (
    <div
      id="compare-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      className="fixed inset-0 z-50 bg-[#1E2A2E]/50 backdrop-blur-[3px] flex items-end sm:items-center justify-center sm:p-6 animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-5xl max-h-[92dvh] bg-white rounded-t-[32px] sm:rounded-[32px] shadow-2xl flex flex-col overflow-hidden animate-sheet-up">
        {/* Header */}
        <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-[#1E2A2E]/8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#FAF6F0]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="compare-modal-title"
                className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#1E2A2E]"
              >
                Compare {hospitals.length} Favorites
              </h2>
              <p className="text-xs text-[#66787E] mt-0.5">
                Category winners highlighted in sage green
              </p>
            </div>

            <button
              id="compare-modal-close-mobile"
              type="button"
              aria-label="Close comparison modal"
              onClick={onClose}
              className="sm:hidden h-9 w-9 rounded-full inline-flex items-center justify-center bg-white border border-[#1E2A2E]/10 text-[#42555B]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
            <div className="w-full sm:w-auto">
              <PaycheckToggle
                stage={payStage}
                onChange={onPayStageChange}
                idPrefix="compare"
                compact
              />
            </div>

            <button
              id="compare-modal-close"
              type="button"
              aria-label="Close comparison modal"
              onClick={onClose}
              className="hidden sm:inline-flex h-10 w-10 rounded-full items-center justify-center bg-white hover:bg-[#F3ECE2] border border-[#1E2A2E]/10 text-[#42555B] transition-colors duration-150 shrink-0"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Comparison Table */}
        <div className="overflow-auto flex-1">
          <div className="sm:hidden px-5 pt-3 pb-1 text-xs text-[#66787E] flex items-center justify-between">
            <span>Swipe horizontally to compare all saved spots</span>
            <span aria-hidden="true">→</span>
          </div>

          <table
            id="compare-table"
            className="w-full border-collapse text-left"
            style={{ minWidth: `${132 + hospitals.length * 224}px` }}
          >
            <thead>
              <tr className="border-b border-[#1E2A2E]/10">
                <th
                  scope="col"
                  className={`${stickyColClass} z-20 text-xs text-[#66787E] align-bottom`}
                >
                  Category
                </th>
                {enriched.map(({ hospital, name, photo }) => (
                  <th
                    key={hospital.rank}
                    scope="col"
                    className="px-4 sm:px-5 py-4 align-top bg-white min-w-[220px] border-r last:border-r-0 border-[#1E2A2E]/6"
                  >
                    <div className="space-y-2.5">
                      <div className="relative h-24 w-full rounded-2xl overflow-hidden bg-[#EFE6DA]">
                        <img
                          src={photo.src}
                          alt={photo.alt}
                          className="h-full w-full object-cover"
                        />
                        <span className="glass-pill absolute top-2 left-2 px-2 py-0.5 rounded-full text-[11px] font-semibold text-[#1E2A2E] tabular-nums">
                          #{hospital.rank} Overall
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove ${name.primary} from comparison`}
                          onClick={() => onRemoveSaved(hospital.rank)}
                          className="glass-pill absolute top-2 right-2 h-7 w-7 rounded-full inline-flex items-center justify-center text-[#E57359]"
                        >
                          <Heart className="h-3.5 w-3.5 fill-[#E57359]" />
                        </button>
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-[#C95C43] inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {hospital.city}, {hospital.state}
                        </p>
                        <p className="font-display text-sm sm:text-base font-bold text-[#1E2A2E] leading-snug">
                          {name.primary}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenRoadmap(hospital);
                          }}
                          className="text-xs font-semibold text-[#125B67] hover:text-[#0D4650] underline underline-offset-2 pt-0.5"
                        >
                          View 2-Year Roadmap
                        </button>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-[#1E2A2E]/8 text-sm">
              {/* Row 1: Leftover Cash After Rent */}
              <tr>
                <th scope="row" className={stickyColClass}>
                  <div>Leftover Cash</div>
                  <div className="text-xs font-normal text-[#66787E] mt-0.5">
                    {payStage === 'lpn' ? 'Year 1 LPN' : 'Post-Bridge RN'}
                    {splitRent ? ' · ½ rent' : ''}
                  </div>
                </th>
                {enriched.map(({ hospital, finance }) => {
                  const isWinner =
                    !allSameLeftover && finance.leftoverCash === maxLeftover;
                  return (
                    <td
                      key={hospital.rank}
                      className={`px-4 sm:px-5 py-4 align-top border-r last:border-r-0 border-[#1E2A2E]/6 ${
                        isWinner ? 'bg-[#EDF7F3]' : 'bg-white'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-base font-bold text-[#1E2A2E] tabular-nums">
                            {formatCurrency(finance.leftoverCash, { signed: true })}
                            <span className="text-xs font-medium text-[#66787E]">/mo</span>
                          </span>
                          {isWinner && <WinnerBadge label="Winner" />}
                        </div>
                        <p className="text-xs text-[#4E6167] tabular-nums">
                          Est. net {formatCurrency(finance.estMonthlyTakeHome)} −{' '}
                          {splitRent ? '½ rent' : 'rent'}{' '}
                          {formatCurrency(finance.effectiveRent)}
                        </p>
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* Row 2: Beach Drive Time */}
              <tr>
                <th scope="row" className={stickyColClass}>
                  Beach Drive Time
                </th>
                {enriched.map(({ hospital }) => {
                  const isWinner =
                    !allSameBeach &&
                    hospital.coastalLifestyle.beachDriveMinutes === minBeachMins;
                  return (
                    <td
                      key={hospital.rank}
                      className={`px-4 sm:px-5 py-4 align-top border-r last:border-r-0 border-[#1E2A2E]/6 ${
                        isWinner ? 'bg-[#EDF7F3]' : 'bg-white'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#1E2A2E] tabular-nums inline-flex items-center gap-1.5">
                            <Waves className="h-4 w-4 text-[#125B67]" />
                            {hospital.coastalLifestyle.beachDriveMinutes} min
                          </span>
                          {isWinner && <WinnerBadge label="Closest" />}
                        </div>
                        <p className="text-xs text-[#4E6167]">
                          {hospital.coastalLifestyle.nearestBeach}
                        </p>
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* Row 3: NICU Level */}
              <tr>
                <th scope="row" className={stickyColClass}>
                  NICU Level
                </th>
                {enriched.map(({ hospital, nicu }) => {
                  const isWinner =
                    !allSameNicu && nicu.tier === maxNicuTier && nicu.tier > 0;
                  return (
                    <td
                      key={hospital.rank}
                      className={`px-4 sm:px-5 py-4 align-top border-r last:border-r-0 border-[#1E2A2E]/6 ${
                        isWinner ? 'bg-[#EDF7F3]' : 'bg-white'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#1E2A2E]">
                            {nicu.badgeLabel}
                          </span>
                          {isWinner && <WinnerBadge label="Top Tier" />}
                        </div>
                        <p className="text-xs text-[#4E6167] leading-relaxed">
                          {hospital.lpnHiringAndNicuPathway.nicuLevel}
                        </p>
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* Row 4: Inpatient LPN Hiring */}
              <tr>
                <th scope="row" className={stickyColClass}>
                  Inpatient LPN Hiring
                </th>
                {enriched.map(({ hospital }) => {
                  const hiresInpatient =
                    hospital.lpnHiringAndNicuPathway.inpatientLpnHiring;
                  const isWinner = hasMixedInpatient && hiresInpatient;
                  return (
                    <td
                      key={hospital.rank}
                      className={`px-4 sm:px-5 py-4 align-top border-r last:border-r-0 border-[#1E2A2E]/6 ${
                        isWinner ? 'bg-[#EDF7F3]' : 'bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${
                            hiresInpatient ? 'text-[#1E785B]' : 'text-[#A55E0B]'
                          }`}
                        >
                          {hiresInpatient && <Check className="h-4 w-4 shrink-0" />}
                          {hiresInpatient ? 'Inpatient LPN' : 'Clinic LPN Entry'}
                        </span>
                        {isWinner && <WinnerBadge label="Winner" />}
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* Row 5: Waiting Period */}
              <tr>
                <th scope="row" className={stickyColClass}>
                  Tuition Wait Period
                </th>
                {enriched.map(({ hospital, waiting }) => {
                  const isWinner =
                    !allSameWait && waiting.estimatedDays === minWaitDays;
                  return (
                    <td
                      key={hospital.rank}
                      className={`px-4 sm:px-5 py-4 align-top border-r last:border-r-0 border-[#1E2A2E]/6 ${
                        isWinner ? 'bg-[#EDF7F3]' : 'bg-white'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#1E2A2E]">
                            {waiting.shortLabel}
                          </span>
                          {isWinner && <WinnerBadge label="Fastest" />}
                        </div>
                        <p className="text-xs text-[#4E6167] leading-relaxed">
                          {hospital.tuitionAndBridgeSupport.waitingPeriod}
                        </p>
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* Row 6: Hourly Pay Range */}
              <tr>
                <th scope="row" className={stickyColClass}>
                  <div>Hourly Pay</div>
                  <div className="text-xs font-normal text-[#66787E] mt-0.5">
                    {payStage === 'lpn' ? 'Starting LPN' : 'New Grad RN'}
                  </div>
                </th>
                {enriched.map(({ hospital, finance }) => {
                  const allSamePay = enriched.every(
                    (e) => e.finance.hourlyMidpoint === maxHourly,
                  );
                  const isWinner =
                    !allSamePay && finance.hourlyMidpoint === maxHourly;
                  return (
                    <td
                      key={hospital.rank}
                      className={`px-4 sm:px-5 py-4 align-top border-r last:border-r-0 border-[#1E2A2E]/6 ${
                        isWinner ? 'bg-[#EDF7F3]' : 'bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#1E2A2E] tabular-nums">
                          {finance.hourlyRangeLabel}
                        </span>
                        {isWinner && <WinnerBadge label="Highest" />}
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* Row 7: Closest Bridge Program */}
              <tr>
                <th scope="row" className={stickyColClass}>
                  Bridge Program
                </th>
                {enriched.map(({ hospital }) => (
                  <td
                    key={hospital.rank}
                    className="px-4 sm:px-5 py-4 align-top border-r last:border-r-0 border-[#1E2A2E]/6 bg-white"
                  >
                    <p className="text-xs text-[#42555B] leading-relaxed">
                      {hospital.tuitionAndBridgeSupport.closestBridgeProgram}
                    </p>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function WinnerBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#1E785B] text-white shrink-0">
      <Trophy className="h-3 w-3" />
      {label}
    </span>
  );
}
