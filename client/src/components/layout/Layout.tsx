import { useState, type ReactNode } from "react";
import Sidebar, { type LayoutNavKey } from "./Sidebar";
import TopBar from "./TopBar";

interface LayoutProps {
  children: ReactNode;
  onNavigate?: (key: LayoutNavKey) => void;
}

/**
 * App shell: responsive drawer sidebar on mobile/tablet, fixed sidebar on desktop,
 * top bar, and main content area.
 */
export default function Layout({ children, onNavigate }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50/50">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNavigate={onNavigate}
      />
      <TopBar onMenuClick={() => setSidebarOpen(true)} />

      {/* Main content – offset for sidebar on lg+ (w-56 = 14rem) and top bar (h-16 = 4rem) */}
      <main className="pt-16 lg:ml-56">
        {children}
      </main>
    </div>
  );
}
