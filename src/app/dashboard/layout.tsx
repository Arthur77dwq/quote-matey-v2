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
    <section className="relative flex flex-col md:flex-row h-screen w-screen overflow-hidden">
      <aside className="min-w-fit shrink-0">
        {sidebar?.active && <SideBar {...sidebar} />}
      </aside>
      <PageProvider>
        <main className="w-full h-screen z-0 flex flex-col">
          <Navbar />
          <div className="h-full w-full flex overflow-hidden">{children}</div>
        </main>
      </PageProvider>
    </section>
  );
}
