import mainBodyImg from "../../assets/main body .png";

/**
 * Hero panel for the Setup Profile page.
 * Adapts from a compact horizontal banner on mobile/tablet to a full-height
 * left panel on desktop, with diagonal accents and a bottom white fade.
 */
export default function HeroSection() {
  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-b from-[#f8f9fc] via-[#f1f3f8] to-[#f9fafc] p-5 sm:p-7 min-h-[280px] sm:min-h-[320px] lg:min-h-[calc(100vh-7.5rem)] h-full">
      {/* ── Subtle diagonal background stripes ── */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-70 bg-[repeating-linear-gradient(-45deg,transparent,transparent_70px,rgba(226,230,243,0.45)_70px,rgba(226,230,243,0.45)_116px)]"
      />

      {/* ── Soft top-left light gradient for headline contrast ── */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-white/85 via-white/30 to-transparent"
      />

      {/* ── Main body image ── */}
      <div className="pointer-events-none absolute right-0 bottom-0 z-10 flex h-[92%] w-[58%] items-end justify-end overflow-hidden sm:w-[48%] lg:inset-x-0 lg:h-[84%] lg:w-full">
        <img
          src={mainBodyImg}
          alt="Athletic physique"
          className="h-full w-full select-none object-contain object-bottom translate-x-2 sm:translate-x-3 lg:translate-x-4 lg:scale-[1.03]"
        />
      </div>

      {/* ── Bottom white fade gradient behind feature highlights ── */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-28 sm:h-32 lg:h-44 bg-gradient-to-t from-[#fafbfd] via-[#fafbfd]/85 via-45% to-transparent"
      />

      {/* ── Text content ── */}
      <div className="relative z-30 mt-1 sm:mt-3 lg:mt-6">
        <h1 className="text-[26px] font-bold leading-[1.12] tracking-tight text-[#11131a] sm:text-3xl lg:text-4xl xl:text-[42px]">
          Tell us about
          <br />
          yourself
        </h1>

        <p className="mt-2.5 max-w-[185px] text-xs leading-relaxed text-gray-500 sm:mt-3 sm:max-w-[230px] sm:text-sm">
          Help us understand your current body and goals.
        </p>

        {/* Decorative divider */}
        <div className="mt-4 h-[3px] w-9 rounded-full bg-[#11131a] sm:mt-5 sm:w-10" />
      </div>

      {/* ── Feature highlights ── */}
      <div className="relative z-30 mt-auto grid grid-cols-3 gap-2 pt-8 sm:pt-10 lg:pt-8">
        <FeatureItem
          icon={
            <svg width="20" height="20" className="sm:h-[22px] sm:w-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <rect x="6" y="6" width="12" height="12" rx="2" />
              <rect x="9.5" y="9.5" width="5" height="5" rx="0.5" />
              <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
            </svg>
          }
          label={"AI\nAnalysis"}
        />
        <FeatureItem
          icon={
            <svg width="20" height="20" className="sm:h-[22px] sm:w-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="5" />
              <circle cx="12" cy="12" r="1.5" fill="currentColor" />
              <path d="M19 5l-5.5 5.5" />
            </svg>
          }
          label={"Personalized\nPlan"}
        />
        <FeatureItem
          icon={
            <svg width="20" height="20" className="sm:h-[22px] sm:w-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 20v-5M9 20v-8M14 20v-6M19 20V9" />
              <path d="M4 11l5-4 4 3 6-6" />
              <polyline points="15 4 19 4 19 8" />
            </svg>
          }
          label={"Track\nProgress"}
        />
      </div>
    </div>
  );
}

/** A single feature highlight with icon + centered multi-line label. */
function FeatureItem({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 text-[#11131a] sm:gap-1.5">
      <div className="flex h-7 w-7 items-center justify-center sm:h-8 sm:w-8">{icon}</div>
      <span className="whitespace-pre-line text-center text-[10px] font-semibold leading-tight sm:text-[11px]">
        {label}
      </span>
    </div>
  );
}
