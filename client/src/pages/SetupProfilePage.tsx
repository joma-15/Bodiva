import HeroSection from "../components/hero/HeroSection";
import SetupProfileForm from "../components/setup-profile/SetupProfileForm";
import type { Recommendation } from "./RecommendationPage";

/**
 * Setup Profile page – responsive unified card:
 *   Mobile/Tablet: Hero banner stacked above the form
 *   Desktop (lg+): Two-panel split with Hero on the left and Form on the right
 */
interface SetupProfilePageProps {
  onRecommendationReady: (plan: Recommendation) => void;
}

export default function SetupProfilePage({ onRecommendationReady }: SetupProfilePageProps) {
  return (
    <div className="p-3 sm:p-5 min-h-[calc(100vh-4rem)]">
      <div className="flex flex-col gap-5 rounded-2xl border border-gray-100 bg-white p-3 shadow-[0_4px_24px_rgba(0,0,0,0.03)] sm:rounded-3xl sm:p-4 lg:flex-row lg:gap-6 lg:min-h-[calc(100vh-6.5rem)]">
        {/* ── Hero panel (top banner on mobile/tablet, left panel on desktop) ── */}
        <div className="w-full lg:w-2/5 xl:w-[39%]">
          <HeroSection />
        </div>

        {/* ── Form panel ── */}
        <div className="w-full px-1 py-1 sm:px-2 sm:py-2 lg:w-3/5 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto xl:w-[61%]">
          <SetupProfileForm onRecommendationReady={onRecommendationReady} />
        </div>
      </div>
    </div>
  );
}
