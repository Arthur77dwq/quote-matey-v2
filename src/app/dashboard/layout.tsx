'use client';
import { Navbar } from '@/components/chat-navbar';
import SideBar from '@/components/dashboard/sidebar';
import { DASHBOARD_DATA } from '@/constant/data/dashboard';
import { PageProvider } from '@/context/PageContext';

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { sidebar } = DASHBOARD_DATA;

  return (
    <section className="relative flex h-screen w-full overflow-hidden">
      <aside className="shrink-0">
        {sidebar?.active && <SideBar {...sidebar} />}
      </aside>

      <PageProvider>
        <main className="z-0 flex flex-1 min-w-0 min-h-0 flex-col overflow-hidden">
          <Navbar />

          <div className="flex-1 min-w-0 min-h-0 w-full overflow-hidden">
            {children}
          </div>
        </main>
      </PageProvider>
    </section>
  );
}
