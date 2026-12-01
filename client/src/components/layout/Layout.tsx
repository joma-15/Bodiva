import type { ReactNode } from "react";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";

interface LayoutProps {
  children: ReactNode;
}

/**
 * App shell: fixed sidebar on the left, top bar, and
 * scrollable main content area.
 */
export default function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen bg-gray-50/50">
      <Sidebar />
      <TopBar />

      {/* Main content – offset for sidebar (w-56 = 14rem) and top bar (h-16 = 4rem) */}
      <main className="ml-56 pt-16">
        {children}
      </main>
    </div>
  );
}
