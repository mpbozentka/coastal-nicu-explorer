import { useEffect } from 'react';
import {
  Baby,
  Clock,
  GraduationCap,
  Heart,
  Landmark,
  MapPin,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Sun,
  Waves,
  X,
} from 'lucide-react';
import type { Hospital } from '../data/types';
import {
  formatCurrency,
  getFinancialSnapshot,
  getRegionShortLabel,
  parseNicuLevel,
  splitHospitalName,
} from '../utils/finance';
import { getHospitalPhoto } from '../utils/images';

interface RoadmapDrawerProps {
  hospital: Hospital | null;
  splitRent: boolean;
  isSaved: boolean;
  onToggleSave: (rank: number) => void;
  onClose: () => void;
}

export function RoadmapDrawer({
  hospital,
  splitRent,
  isSaved,
  onToggleSave,
  onClose,
}: RoadmapDrawerProps) {
  useEffect(() => {
    if (!hospital) return;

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
  }, [hospital, onClose]);

  if (!hospital) return null;

  const lpnFinance = getFinancialSnapshot(hospital, 'lpn', splitRent);
  const rnFinance = getFinancialSnapshot(hospital, 'rn', splitRent);
  const monthlyJump = rnFinance.leftoverCash - lpnFinance.leftoverCash;
  const nicu = parseNicuLevel(hospital.lpnHiringAndNicuPathway.nicuLevel);
  const nameParts = splitHospitalName(hospital.hospitalSystem);
  const photo = getHospitalPhoto(hospital.rank);
  const inpatientLpn = hospital.lpnHiringAndNicuPathway.inpatientLpnHiring;

  return (
    <div
      id="roadmap-drawer-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="roadmap-drawer-title"
      className="fixed inset-0 z-50 bg-[#1E2A2E]/45 backdrop-blur-[3px] flex items-end sm:items-stretch sm:justify-end animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full sm:max-w-xl max-h-[93dvh] sm:max-h-none sm:h-full bg-white rounded-t-[32px] sm:rounded-none sm:rounded-l-[32px] shadow-2xl flex flex-col overflow-hidden animate-sheet-up sm:animate-drawer-right">
        {/* Scrollable Content with Photo Banner */}
        <div className="overflow-y-auto flex-1">
          {/* Coastal Photo Hero Banner */}
          <div className="relative h-48 sm:h-56 w-full bg-[#EFE6DA] overflow-hidden">
            <img
              src={photo.src}
              alt={photo.alt}
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#162328]/78 via-[#162328]/18 to-[#162328]/12"
            />

            {/* Floating Top Actions */}
            <div className="absolute top-4 inset-x-4 sm:inset-x-6 flex items-center justify-between gap-2">
              <span className="glass-pill inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-[#1E2A2E] tabular-nums">
                #{hospital.rank} Overall • {getRegionShortLabel(hospital.regionCategory)}
              </span>

              <div className="flex items-center gap-2">
                <button
                  id="roadmap-drawer-save"
                  type="button"
                  aria-label={isSaved ? 'Remove from saved' : 'Save hospital'}
                  aria-pressed={isSaved}
                  onClick={() => onToggleSave(hospital.rank)}
                  className={`glass-pill h-10 w-10 rounded-full inline-flex items-center justify-center transition-transform duration-150 hover:scale-105 ${
                    isSaved ? 'text-[#E57359]' : 'text-[#42555B] hover:text-[#E57359]'
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${isSaved ? 'fill-[#E57359] text-[#E57359]' : ''}`}
                  />
                </button>
                <button
                  id="roadmap-drawer-close"
                  type="button"
                  aria-label="Close 2-Year Roadmap"
                  onClick={onClose}
                  className="glass-pill h-10 w-10 rounded-full inline-flex items-center justify-center text-[#1E2A2E] hover:bg-white transition-colors duration-150"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Bottom Title Overlay */}
            <div className="absolute bottom-4 inset-x-5 sm:inset-x-7 text-white space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FCDFD5]">
                <MapPin className="h-3.5 w-3.5" />
                <span>
                  {hospital.city}, {hospital.state}
                </span>
              </div>
              <h2
                id="roadmap-drawer-title"
                className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] leading-snug drop-shadow-xs"
              >
                {nameParts.primary}
              </h2>
              {nameParts.subtitle && (
                <p className="text-xs text-white/85 font-medium">
                  {nameParts.subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="px-5 sm:px-7 py-6 space-y-7">
            {/* Pay Progression Overview Strip */}
            <div className="rounded-2xl bg-[#FAF6F0] border border-[#EFE6DA] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#125B67]">
                  2-Year Leftover Cash ({splitRent ? '50/50 Split Rent' : 'Solo Rent'})
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EDF7F3] text-[#1E785B] tabular-nums">
                  <Sparkles className="h-3 w-3" />
                  {formatCurrency(monthlyJump, { signed: true })}/mo after bridging
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white px-3.5 py-3 border border-[#1E2A2E]/7">
                  <p className="text-xs text-[#66787E]">Year 1 (LPN) Leftover</p>
                  <p className="text-lg font-bold text-[#1E2A2E] tabular-nums mt-0.5">
                    {formatCurrency(lpnFinance.leftoverCash, { signed: true })}
                    <span className="text-xs font-medium text-[#66787E]">/mo</span>
                  </p>
                  <p className="text-xs text-[#66787E] tabular-nums mt-0.5">
                    {hospital.payVsRentMath.startingLpnHourly}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#125B67] px-3.5 py-3 text-white shadow-sm">
                  <p className="text-xs text-[#D1EAEF]">Post-Bridge (RN) Leftover</p>
                  <p className="text-lg font-bold tabular-nums mt-0.5">
                    {formatCurrency(rnFinance.leftoverCash, { signed: true })}
                    <span className="text-xs font-medium text-[#D1EAEF]">/mo</span>
                  </p>
                  <p className="text-xs text-[#D1EAEF] tabular-nums mt-0.5">
                    {hospital.payVsRentMath.newGradRnHourly}
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#4E6167] leading-relaxed">
                <strong className="font-semibold text-[#1E2A2E]">Avg local rent: </strong>
                {hospital.payVsRentMath.avgRent1To2Br}
                {splitRent
                  ? ` (your ½ ~${formatCurrency(lpnFinance.effectiveRent)}/mo)`
                  : ''}
                {lpnFinance.isNoIncomeTaxState
                  ? ' • Est. net assumes 82% take-home (no FL income tax).'
                  : ' • Est. net assumes 78% take-home.'}
              </p>
            </div>

            {/* Visual 3-Step Timeline */}
            <section aria-label="2-Year Career Roadmap Timeline" className="space-y-4">
              <h3 className="font-display text-lg font-semibold text-[#1E2A2E]">
                Your 2-Year Roadmap
              </h3>

              <ol className="relative space-y-7">
                {/* Step 1: Start as an LPN */}
                <li className="relative pl-11">
                  <span
                    aria-hidden="true"
                    className="absolute left-[15px] top-9 -bottom-7 w-0.5 bg-[#D1EAEF]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-0.5 h-8 w-8 rounded-full bg-[#125B67] text-white text-xs font-bold flex items-center justify-center ring-4 ring-white shadow-sm"
                  >
                    1
                  </span>
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-base font-bold text-[#1E2A2E] inline-flex items-center gap-1.5">
                        <Stethoscope className="h-4 w-4 text-[#125B67]" />
                        Step 1: Start as an LPN
                      </h4>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EBF6F8] text-[#125B67] tabular-nums">
                        {hospital.payVsRentMath.startingLpnHourly}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#66787E] tabular-nums">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-semibold ${
                          inpatientLpn
                            ? 'bg-[#EDF7F3] text-[#1E785B]'
                            : 'bg-[#FFF7E8] text-[#A55E0B]'
                        }`}
                      >
                        {inpatientLpn ? 'Inpatient LPN Hiring' : 'Clinic LPN Entry'}
                      </span>
                      <span>{hospital.payVsRentMath.startingLpnMonthlyGross}</span>
                    </div>

                    <p className="text-sm text-[#42555B] leading-relaxed">
                      {hospital.lpnHiringAndNicuPathway.transferPathway}
                    </p>
                  </div>
                </li>

                {/* Step 2: Bridge to RN */}
                <li className="relative pl-11">
                  <span
                    aria-hidden="true"
                    className="absolute left-[15px] top-9 -bottom-7 w-0.5 bg-[#D1EAEF]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-0.5 h-8 w-8 rounded-full bg-[#E57359] text-white text-xs font-bold flex items-center justify-center ring-4 ring-white shadow-sm"
                  >
                    2
                  </span>
                  <div className="space-y-3">
                    <h4 className="text-base font-bold text-[#1E2A2E] inline-flex items-center gap-1.5">
                      <GraduationCap className="h-4 w-4 text-[#E57359]" />
                      Step 2: Bridge to RN
                    </h4>

                    <div className="rounded-2xl bg-[#FFF2ED]/80 border border-[#FCDFD5] px-4 py-3">
                      <p className="text-xs font-semibold text-[#C95C43] mb-1">
                        Closest Bridge Program
                      </p>
                      <p className="text-sm text-[#1E2A2E] leading-relaxed">
                        {hospital.tuitionAndBridgeSupport.closestBridgeProgram}
                      </p>
                    </div>

                    <dl className="divide-y divide-[#1E2A2E]/8 text-sm">
                      <div className="py-2.5 space-y-1">
                        <dt className="text-xs font-semibold text-[#66787E] inline-flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 text-[#125B67]" />
                          Tuition Assistance
                        </dt>
                        <dd className="text-[#42555B] leading-relaxed">
                          {hospital.tuitionAndBridgeSupport.tuitionAssistance}
                        </dd>
                      </div>
                      <div className="py-2.5 space-y-1">
                        <dt className="text-xs font-semibold text-[#66787E] inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-[#125B67]" />
                          Waiting Period
                        </dt>
                        <dd className="text-[#42555B] leading-relaxed">
                          {hospital.tuitionAndBridgeSupport.waitingPeriod}
                        </dd>
                      </div>
                      <div className="py-2.5 space-y-1">
                        <dt className="text-xs font-semibold text-[#66787E] inline-flex items-center gap-1.5">
                          <ShieldCheck className="h-3.5 w-3.5 text-[#125B67]" />
                          Work Commitment
                        </dt>
                        <dd className="text-[#42555B] leading-relaxed">
                          {hospital.tuitionAndBridgeSupport.workCommitment}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </li>

                {/* Step 3: Move into NICU */}
                <li className="relative pl-11">
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-0.5 h-8 w-8 rounded-full bg-[#1E785B] text-white text-xs font-bold flex items-center justify-center ring-4 ring-white shadow-sm"
                  >
                    3
                  </span>
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-base font-bold text-[#1E2A2E] inline-flex items-center gap-1.5">
                        <Baby className="h-4 w-4 text-[#1E785B]" />
                        Step 3: Move into NICU
                      </h4>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#EDF7F3] text-[#1E785B] tabular-nums">
                        {hospital.payVsRentMath.newGradRnHourly}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#66787E] tabular-nums">
                      <span className="px-2.5 py-0.5 rounded-full font-semibold bg-[#EBF6F8] text-[#125B67]">
                        {nicu.badgeLabel}
                      </span>
                      <span>{hospital.payVsRentMath.newGradRnMonthlyGross}</span>
                    </div>

                    <p className="text-sm text-[#42555B] leading-relaxed">
                      {hospital.lpnHiringAndNicuPathway.nicuLevel}
                    </p>
                  </div>
                </li>
              </ol>
            </section>

            {/* Coastal Lifestyle Block */}
            <section
              aria-label="Coastal lifestyle details"
              className="rounded-2xl bg-[#FAF6F0] border border-[#EFE6DA] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-[#1E2A2E] inline-flex items-center gap-2">
                  <Sun className="h-4 w-4 text-[#E57359]" />
                  Coastal Lifestyle
                </h3>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white border border-[#1E2A2E]/8 text-[#125B67] tabular-nums">
                  <Waves className="h-3.5 w-3.5" />
                  {hospital.coastalLifestyle.nearestBeach} •{' '}
                  {hospital.coastalLifestyle.beachDriveMinutes} min
                </span>
              </div>

              <p className="text-sm text-[#42555B] leading-relaxed">
                {hospital.coastalLifestyle.twentiesCoupleVibe}
              </p>

              <div className="pt-3 border-t border-[#1E2A2E]/8 flex items-start gap-2 text-xs text-[#66787E] leading-relaxed">
                <Landmark className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#66787E]" />
                <p>{hospital.coastalLifestyle.localBankingNote}</p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
