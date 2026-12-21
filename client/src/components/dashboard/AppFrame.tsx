import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Check, X } from "lucide-react";
import { buildPlanNotifications, buildProfileSummary } from "../../lib/planView";
import type { SetupProfile } from "../../lib/workspace";
import type { Recommendation } from "../../pages/RecommendationPage";
import Sidebar, { type ActiveNav, type NavKey } from "./Sidebar";
import TopBar from "./TopBar";

interface AppFrameProps {
  activeNav: ActiveNav | null;
  hasPlan: boolean;
  plan?: Recommendation | null;
  profile?: SetupProfile | null;
  breadcrumbs: { parent: string; current: string };
  onNavigate: (key: NavKey) => void;
  onOpenSetup: () => void;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  initialToast?: string | null;
  onInitialToastShown?: () => void;
  children: (showToast: (message: string) => void) => ReactNode;
}

/**
 * Shared app shell for every view (workspace and Setup Profile):
 * responsive sidebar + sticky top bar + toast region.
 */
export default function AppFrame({
  activeNav,
  hasPlan,
  plan,
  profile,
  breadcrumbs,
  onNavigate,
  onOpenSetup,
  searchQuery,
  onSearchChange,
  initialToast,
  onInitialToastShown,
  children,
}: AppFrameProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const initialToastShown = useRef(false);
  const notifications = plan ? buildPlanNotifications(plan) : [];
  const profileSummary = buildProfileSummary(profile);

  const showToast = useCallback((message: string) => {
    setToast({ id: Date.now(), message });
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  useEffect(() => {
    if (!initialToast || initialToastShown.current) return;
    initialToastShown.current = true;
    showToast(initialToast);
    onInitialToastShown?.();
  }, [initialToast, onInitialToastShown, showToast]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!sidebarOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [sidebarOpen]);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const handleChange = () => {
      if (desktopQuery.matches) setSidebarOpen(false);
    };

    desktopQuery.addEventListener("change", handleChange);
    return () => desktopQuery.removeEventListener("change", handleChange);
  }, []);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <Sidebar
        isOpen={sidebarOpen}
        activeNav={activeNav}
        hasPlan={hasPlan}
        onClose={() => setSidebarOpen(false)}
        onNavigate={(key) => {
          setSidebarOpen(false);
          onNavigate(key);
        }}
        onOpenSetup={onOpenSetup}
        onUpgrade={() => showToast("Bodiva Pro is coming soon. Stay tuned!")}
      />

      <div className="app-main">
        <TopBar
          onMenuClick={() => setSidebarOpen(true)}
          breadcrumbs={breadcrumbs}
          notifications={notifications}
          profileSummary={profileSummary}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
        />

        <div className="app-content" id="main-content">
          {children(showToast)}
        </div>
      </div>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span className="toast__icon" aria-hidden="true">
            <Check size={15} strokeWidth={3} />
          </span>
          <span className="toast__message">{toast.message}</span>
          <button
            type="button"
            className="toast__close"
            onClick={dismissToast}
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
