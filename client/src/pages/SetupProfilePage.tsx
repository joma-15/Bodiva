import HeroSection from "../components/hero/HeroSection";
import SetupProfileForm from "../components/setup-profile/SetupProfileForm";

/**
 * Setup Profile page – two-panel layout:
 *   Left:  Hero section (image + motivational text)
 *   Right: Profile form
 */
export default function SetupProfilePage() {
  return (
    <div className="flex gap-6 p-6 min-h-[calc(100vh-4rem)]">
      {/* ── Left panel: Hero ── */}
      <div className="hidden lg:block lg:w-2/5 xl:w-[38%]">
        <HeroSection />
      </div>

      {/* ── Right panel: Form ── */}
      <div className="w-full lg:w-3/5 xl:w-[62%] overflow-y-auto max-h-[calc(100vh-5rem)] pr-2">
        <SetupProfileForm />
      </div>
    </div>
  );
}
