import { useEffect, useState } from "react";
import Layout from "./components/layout/Layout";
import DashboardPage from "./pages/DashboardPage";
import RecommendationPage, { type Recommendation } from "./pages/RecommendationPage";
import SetupProfilePage from "./pages/SetupProfilePage";

type View = "dashboard" | "setup" | "result";

const PAGE_TITLES: Record<View, string> = {
  dashboard: "Bodiva — Dashboard",
  setup: "Bodiva — Setup Profile",
  result: "Bodiva — Your Personalized Plan",
};

export default function App() {
  const [view, setView] = useState<View>("dashboard");
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);

  useEffect(() => {
    document.title = PAGE_TITLES[view];
  }, [view]);

  function scrollToTop() {
    window.scrollTo({ top: 0, left: 0 });
  }

  function openSetup() {
    setRecommendation(null);
    setView("setup");
    scrollToTop();
  }

  if (view === "dashboard") {
    return (
      <DashboardPage
        onOpenSetup={openSetup}
        hasPlan={recommendation !== null}
        onViewPlan={
          recommendation
            ? () => {
                setView("result");
                scrollToTop();
              }
            : undefined
        }
      />
    );
  }

  return (
    <Layout
      onNavigate={(key) => {
        if (key === "dashboard") {
          setView("dashboard");
          scrollToTop();
          return;
        }
        openSetup();
      }}
    >
      {view === "result" && recommendation ? (
        <RecommendationPage plan={recommendation} onStartOver={openSetup} />
      ) : (
        <SetupProfilePage
          onRecommendationReady={(plan) => {
            setRecommendation(plan);
            setView("result");
            scrollToTop();
          }}
        />
      )}
    </Layout>
  );
}
