import { useEffect, useRef, useState } from "react";
import {
  Bell,
  ChevronRight,
  Droplets,
  Dumbbell,
  Menu,
  Search,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import type {
  NotificationKind,
  PlanNotification,
  ProfileSummary,
} from "../../lib/planView";
import ThemeToggle from "./ThemeToggle";

interface Breadcrumbs {
  parent: string;
  current: string;
}

interface TopBarProps {
  onMenuClick: () => void;
  breadcrumbs?: Breadcrumbs;
  notifications?: PlanNotification[];
  profileSummary?: ProfileSummary;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
}

const DEFAULT_BREADCRUMBS: Breadcrumbs = {
  parent: "Dashboard",
  current: "Overview",
};

const DEFAULT_PROFILE_SUMMARY: ProfileSummary = {
  name: "New member",
  meta: "Complete Setup Profile",
  initials: "AI",
  title: "Complete Setup Profile to personalize your workspace",
};

const NOTIFICATION_STYLES: Record<
  NotificationKind,
  { icon: LucideIcon; tone: "mint" | "lime" | "blue" }
> = {
  workout: { icon: Dumbbell, tone: "mint" },
  progress: { icon: TrendingUp, tone: "lime" },
  hydration: { icon: Droplets, tone: "blue" },
};

export default function TopBar({
  onMenuClick,
  breadcrumbs = DEFAULT_BREADCRUMBS,
  notifications = [],
  profileSummary = DEFAULT_PROFILE_SUMMARY,
  searchQuery = "",
  onSearchChange,
}: TopBarProps) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [readIds, setReadIds] = useState<Set<number>>(() => new Set());
  const searchRef = useRef<HTMLInputElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const hasSearch = typeof onSearchChange === "function";
  const unreadCount = notifications.filter(
    (notification) => !readIds.has(notification.id),
  ).length;

  useEffect(() => {
    if (!hasSearch) return;

    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [hasSearch]);

  useEffect(() => {
    if (!notificationsOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target as Node)
      ) {
        setNotificationsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNotificationsOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [notificationsOpen]);

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          type="button"
          className="icon-btn topbar__menu"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>

        <div className="topbar__brand" aria-hidden="true">
          <span className="topbar__brand-mark">
            <Dumbbell size={14} strokeWidth={2.5} />
          </span>
          <span>Bodiva</span>
        </div>

        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <span>{breadcrumbs.parent}</span>
          <ChevronRight size={12} aria-hidden="true" />
          <strong>{breadcrumbs.current}</strong>
        </nav>
      </div>

      <div className="topbar__actions">
        {hasSearch && (
          <label className="search">
            <Search size={16} aria-hidden="true" />
            <input
              ref={searchRef}
              type="text"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search activity..."
              aria-label="Search recent activity"
              autoComplete="off"
            />
            <kbd>Ctrl K</kbd>
          </label>
        )}

        <ThemeToggle />

        <div className="notifications" ref={notificationsRef}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setNotificationsOpen((open) => !open)}
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
            aria-expanded={notificationsOpen}
            aria-haspopup="dialog"
          >
            <Bell size={19} />
            {unreadCount > 0 && <span className="notifications__dot" aria-hidden="true" />}
          </button>

          {notificationsOpen && (
            <div className="notif-panel" role="dialog" aria-label="Notifications">
              <div className="notif-panel__head">
                <div>
                  <h2>Notifications</h2>
                  <p>{unreadCount > 0 ? `${unreadCount} unread updates` : "You're all caught up"}</p>
                </div>
                <button
                  type="button"
                  className="notif-panel__mark"
                  onClick={() =>
                    setReadIds(new Set(notifications.map((notification) => notification.id)))
                  }
                  disabled={unreadCount === 0}
                >
                  Mark all read
                </button>
              </div>

              {notifications.length > 0 ? (
                <ul className="notif-list">
                  {notifications.map((notification) => {
                    const { icon: Icon, tone } = NOTIFICATION_STYLES[notification.kind];

                    return (
                      <li key={notification.id}>
                        <button
                          type="button"
                          className="notif-item"
                          onClick={() => setNotificationsOpen(false)}
                        >
                          <span className={`notif-item__icon tone-${tone}`} aria-hidden="true">
                            <Icon size={16} />
                          </span>
                          <span className="notif-item__copy">
                            <strong>{notification.title}</strong>
                            <span>{notification.body}</span>
                            <time>{notification.time}</time>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="notif-empty">
                  Create your AI plan to see personalized reminders here.
                </p>
              )}
            </div>
          )}
        </div>

        <span className="topbar__divider" aria-hidden="true" />

        <div className="profile" title={profileSummary.title}>
          <span className="avatar" aria-hidden="true">{profileSummary.initials}</span>
          <div className="profile__meta">
            <strong>{profileSummary.name}</strong>
            <span>{profileSummary.meta}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
