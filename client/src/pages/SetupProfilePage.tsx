import { Sparkles } from "lucide-react";
import AppFrame from "../components/dashboard/AppFrame";
import type { NavKey } from "../components/dashboard/Sidebar";
import HeroSection from "../components/hero/HeroSection";
import SetupProfileForm from "../components/setup-profile/SetupProfileForm";
import type { SetupProfile } from "../lib/workspace";
import type { Recommendation } from "./RecommendationPage";

interface SetupProfilePageProps {
  onRecommendationReady: (plan: Recommendation, profile: SetupProfile) => void;
  onOpenSetup: () => void;
  hasPlan: boolean;
  plan?: Recommendation | null;
  profile?: SetupProfile | null;
  onNavigate: (key: NavKey) => void;
  initialProfile?: SetupProfile | null;
}

/**
 * Setup Profile page rendered inside the shared workspace shell:
 *   Mobile/Tablet: Hero banner stacked above the form
 *   Desktop: Two-panel split with Hero on the left and Form on the right
 */
export default function SetupProfilePage({
  onRecommendationReady,
  onOpenSetup,
  hasPlan,
  plan,
  profile,
  onNavigate,
  initialProfile,
}: SetupProfilePageProps) {
  return (
    <AppFrame
      activeNav="setup"
      hasPlan={hasPlan}
      plan={plan}
      profile={profile}
      breadcrumbs={{ parent: "Personalize", current: "Setup Profile" }}
      onNavigate={onNavigate}
      onOpenSetup={onOpenSetup}
    >
      {() => (
        <main className="dashboard-main setup-main" id="setup-profile">
          {hasPlan && (
            <div className="setup-banner">
              <Sparkles size={14} aria-hidden="true" />
              <span>
                You already have an AI plan in your workspace. Creating a new plan will
                replace it.
              </span>
            </div>
          )}

          <div className="setup-card">
            <div className="setup-card__hero">
              <HeroSection />
            </div>

            <div className="setup-card__form">
              <SetupProfileForm
                onRecommendationReady={onRecommendationReady}
                initialProfile={initialProfile}
              />
            </div>
          </div>
        </main>
      )}
    </AppFrame>
  );
}
