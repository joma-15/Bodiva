import { useEffect, useRef, useState } from "react";
import {
  Bell,
  ChevronRight,
  Dumbbell,
  Droplets,
  Menu,
  Search,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

interface Breadcrumbs {
  parent: string;
  current: string;
}

interface TopBarProps {
  onMenuClick: () => void;
  breadcrumbs?: Breadcrumbs;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
}

interface NotificationItem {
  id: number;
  icon: LucideIcon;
  tone: "mint" | "lime" | "blue";
  title: string;
  body: string;
  time: string;
}

const NOTIFICATIONS: NotificationItem[] = [
  {
    id: 1,
    icon: Dumbbell,
    tone: "mint",
    title: "Time to train",
    body: "Upper body strength starts in 30 minutes.",
    time: "Just now",
  },
  {
    id: 2,
    icon: TrendingUp,
    tone: "lime",
    title: "Weekly report is ready",
    body: "You burned 11.3% more calories this week.",
    time: "1 hour ago",
  },
  {
    id: 3,
    icon: Droplets,
    tone: "blue",
    title: "Hydration check",
    body: "600 ml left to hit today's water goal.",
    time: "2 hours ago",
  },
];

const DEFAULT_BREADCRUMBS: Breadcrumbs = {
  parent: "Dashboard",
  current: "Overview",
};

export default function TopBar({
  onMenuClick,
  breadcrumbs = DEFAULT_BREADCRUMBS,
  searchQuery = "",
  onSearchChange,
}: TopBarProps) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(3);
  const searchRef = useRef<HTMLInputElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const hasSearch = typeof onSearchChange === "function";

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
                  onClick={() => setUnreadCount(0)}
                  disabled={unreadCount === 0}
                >
                  Mark all read
                </button>
              </div>

              <ul className="notif-list">
                {NOTIFICATIONS.map(({ id, icon: Icon, tone, title, body, time }) => (
                  <li key={id}>
                    <button
                      type="button"
                      className="notif-item"
                      onClick={() => setNotificationsOpen(false)}
                    >
                      <span className={`notif-item__icon tone-${tone}`} aria-hidden="true">
                        <Icon size={16} />
                      </span>
                      <span className="notif-item__copy">
                        <strong>{title}</strong>
                        <span>{body}</span>
                        <time>{time}</time>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <span className="topbar__divider" aria-hidden="true" />

        <div className="profile" title="Jordan Miles">
          <span className="avatar" aria-hidden="true">JM</span>
          <div className="profile__meta">
            <strong>Jordan Miles</strong>
            <span>Premium member</span>
          </div>
        </div>
      </div>
    </header>
  );
}
