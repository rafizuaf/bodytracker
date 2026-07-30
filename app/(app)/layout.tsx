import { AppShell } from "@/components/layout/app-shell";
import { requireSession } from "@/lib/db/dal";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireSession();
  return <AppShell>{children}</AppShell>;
}
