"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { adminTokenStore } from "@/lib/api";
import { Shield, LayoutDashboard, Users, CreditCard, Activity, LogOut } from "lucide-react";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/plans", label: "Plans", icon: CreditCard },
  { href: "/activity", label: "Activity", icon: Activity },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!adminTokenStore.get()) { router.replace("/login"); return; }
    setReady(true);
  }, []);

  if (!ready) return <div className="flex h-screen items-center justify-center"><div className="w-6 h-6 border-2 border-red-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="w-56 border-r border-border bg-card flex flex-col">
        <div className="flex items-center gap-2 px-4 py-5 border-b border-border">
          <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center"><Shield size={15} className="text-white" /></div>
          <div><p className="text-sm font-bold leading-tight">IndiaLeads</p><p className="text-[10px] text-red-400 font-semibold tracking-wider">SUPER ADMIN</p></div>
        </div>
        <nav className="flex-1 py-3 px-2 space-y-0.5">
          {NAV.map(n => {
            const active = pathname === n.href || (n.href !== "/" && pathname.startsWith(n.href));
            return (
              <Link key={n.href} href={n.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${active ? "bg-red-600/10 text-red-400 font-medium" : "text-muted-foreground hover:text-foreground hover:bg-accent"}`}>
                <n.icon size={16} />{n.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-2 border-t border-border">
          <button onClick={() => { adminTokenStore.clear(); router.push("/login"); }}
            className="flex items-center gap-3 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-red-400 hover:bg-accent transition-colors w-full">
            <LogOut size={16} />Logout
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
