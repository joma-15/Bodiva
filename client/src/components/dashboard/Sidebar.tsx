import {
  Activity,
  Apple,
  ArrowUpRight,
  Crown,
  Dumbbell,
  LayoutDashboard,
  Sparkles,
  TrendingUp,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";

export type NavKey = "overview" | "workouts" | "nutrition" | "progress" | "activity";
export type ActiveNav = NavKey | "setup" | "plan";

interface NavItem {
  key: NavKey;
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "workouts", label: "Workouts", icon: Dumbbell },
  { key: "nutrition", label: "Nutrition", icon: Apple },
  { key: "progress", label: "Progress", icon: TrendingUp },
  { key: "activity", label: "Activity", icon: Activity },
];

interface SidebarProps {
  isOpen: boolean;
  activeNav: ActiveNav | null;
  hasPlan: boolean;
  onClose: () => void;
  onNavigate: (key: NavKey) => void;
  onOpenSetup: () => void;
  onViewPlan?: () => void;
  onUpgrade: () => void;
}

export default function Sidebar({
  isOpen,
  activeNav,
  hasPlan,
  onClose,
  onNavigate,
  onOpenSetup,
  onViewPlan,
  onUpgrade,
}: SidebarProps) {
  const setupActive = activeNav === "setup";
  const planActive = activeNav === "plan";

  return (
    <>
      <div
        className={`sidebar-backdrop${isOpen ? " is-visible" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={`sidebar${isOpen ? " is-open" : ""}`}
        aria-label="Primary navigation"
      >
        <div className="sidebar__brand">
          <div className="brand-mark" aria-hidden="true">
            <Dumbbell size={20} strokeWidth={2.4} />
          </div>
          <div className="brand-copy">
            <span className="brand-name">Bodiva</span>
            <span className="brand-sub">Health &amp; fitness</span>
          </div>
          <button
            type="button"
            className="sidebar__close"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label="Dashboard sections">
          <p className="sidebar__label">Personalize</p>

          <button
            type="button"
            className={`nav-item nav-item--setup${setupActive ? " is-active" : ""}`}
            onClick={() => {
              onClose();
              onOpenSetup();
            }}
            aria-current={setupActive ? "page" : undefined}
          >
            <UserRound size={18} strokeWidth={setupActive ? 2.35 : 2} aria-hidden="true" />
            <span>Setup Profile</span>
          </button>

          {hasPlan && onViewPlan && (
            <button
              type="button"
              className={`nav-item nav-item--plan${planActive ? " is-active" : ""}`}
              onClick={() => {
                onClose();
                onViewPlan();
              }}
              aria-current={planActive ? "page" : undefined}
            >
              <Sparkles size={18} strokeWidth={planActive ? 2.35 : 2} aria-hidden="true" />
              <span>AI Plan</span>
            </button>
          )}

          <p className="sidebar__label sidebar__label--spaced">Workspace</p>

          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const isActive = activeNav === key;

            return (
              <button
                key={key}
                type="button"
                className={`nav-item${isActive ? " is-active" : ""}`}
                onClick={() => onNavigate(key)}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon size={18} strokeWidth={isActive ? 2.35 : 2} aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar__footer">
          <div className="pro-card">
            <div className="pro-card__top">
              <span className="pro-card__icon" aria-hidden="true">
                <Crown size={17} />
              </span>
              <span className="pro-card__tag">Bodiva Pro</span>
            </div>
            <h2>Unlock deeper insights</h2>
            <p>Advanced analytics, adaptive plans and priority coaching.</p>
            <button type="button" onClick={onUpgrade}>
              Upgrade plan
              <ArrowUpRight size={14} aria-hidden="true" />
            </button>
          </div>

          <div className="sidebar__meta">
            <span>v2.4.0</span>
            <span>Made for your goals</span>
          </div>
        </div>
      </aside>
    </>
  );
}
