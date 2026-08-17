import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { VistaInbox } from "@/features/inbox/vista-inbox";
import { getInbox, getMisEmpresas, getUsuaria } from "@/lib/queries";

export const metadata: Metadata = { title: "Inbox · Hillary OS" };

export default async function InboxPage() {
  const [empresas, items, usuaria] = await Promise.all([
    getMisEmpresas(),
    getInbox(),
    getUsuaria(),
  ]);

  return (
    <AppShell workspaces={empresas} email={usuaria?.email} actual="/inbox">
      <VistaInbox items={items} />
    </AppShell>
  );
}
