import type { ReactNode } from "react";
import { DashboardSidebarShell } from "@/components/dashboard/dashboard-sidebar-shell";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <DashboardSidebarShell>{children}</DashboardSidebarShell>;
}