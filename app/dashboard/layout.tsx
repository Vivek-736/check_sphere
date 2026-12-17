import { Suspense, type ReactNode } from "react";
import { DashboardSidebarShell } from "@/components/dashboard/dashboard-sidebar-shell";
import { cookies } from "next/headers";

async function SidebarLayoutContent({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const defaultCollapsed = cookieStore.get("checksphere_sidebar_collapsed")?.value === "true";

  return (
    <DashboardSidebarShell defaultCollapsed={defaultCollapsed}>
      {children}
    </DashboardSidebarShell>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <SidebarLayoutContent>{children}</SidebarLayoutContent>
    </Suspense>
  );
}