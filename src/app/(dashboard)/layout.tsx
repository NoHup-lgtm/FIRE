import { Sidebar } from "@/components/layout/sidebar";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { SessionProvider } from "next-auth/react";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <SessionProvider session={session}>
      <div className="flex min-h-screen" style={{ background: "#0f0f13" }}>
        <Sidebar />
        <main className="ml-60 flex-1 p-8 min-h-screen">
          {children}
        </main>
      </div>
    </SessionProvider>
  );
}
