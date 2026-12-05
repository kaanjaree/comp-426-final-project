// Frame for every signed-in page. "(app)" is a route group: it is not part of the URL.

import HouseholdLabel from "@/components/HouseholdLabel";
import ProfileMenu from "@/components/ProfileMenu";
import Sidebar from "@/components/Sidebar";

type AppLayoutProps = { children: React.ReactNode };

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <main className="min-h-screen bg-cream-50 text-ink">
      <Sidebar />

      <div className="md:ml-64">
        <header className="flex items-center justify-end border-b border-cream-500 bg-white px-6 py-5 md:px-10">
          <div className="flex items-center gap-3">
            <HouseholdLabel />
            <ProfileMenu />
          </div>
        </header>

        <div className="mx-auto max-w-7xl px-6 py-10 md:px-10">{children}</div>
      </div>
    </main>
  );
}
