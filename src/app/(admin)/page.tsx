"use client";
import { useEffect, useState } from "react";
import { adminApi } from "@/lib/api";
import { Users, Database, MessageSquare, IndianRupee, TrendingUp, Zap } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Stats {
  total_tenants: number;
  active_tenants: number;
  total_leads: number;
  total_messages: number;
  monthly_revenue: number;
  plan_breakdown: { plan: string; count: number; revenue: number }[];
  recent_signups: { id: string; name: string; slug: string; plan: string; user_email: string; user_name: string; license_status: string; created_at: string }[];
}

const PLAN_COLORS: Record<string, string> = {
  FREE: "bg-gray-500/10 text-gray-400 border-gray-500/20",
  STARTER: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  GROWTH: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  ENTERPRISE: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  TRIAL: "bg-purple-500/10 text-purple-400 border-purple-500/20",
};

function StatCard({ icon: Icon, label, value, sub }: { icon: any; label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-card border border-border rounded-lg p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</span>
        <Icon size={16} className="text-muted-foreground" />
      </div>
      <p className="text-2xl font-bold">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.get<{ data: Stats }>("/api/admin/stats").then(r => setStats(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-6 h-6 border-2 border-red-500 border-t-transparent rounded-full animate-spin" /></div>;
  if (!stats) return <div className="p-8 text-muted-foreground">Failed to load stats</div>;

  return (
    <div className="p-6 max-w-6xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Business overview</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={IndianRupee} label="Monthly Revenue" value={`₹${stats.monthly_revenue.toLocaleString("en-IN")}`} sub="From active subscriptions" />
        <StatCard icon={Users} label="Total Customers" value={stats.total_tenants} sub={`${stats.active_tenants} active`} />
        <StatCard icon={Database} label="Total Leads" value={stats.total_leads.toLocaleString()} sub="Across all tenants" />
        <StatCard icon={MessageSquare} label="Total Messages" value={stats.total_messages.toLocaleString()} sub="WhatsApp messages sent" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {/* Plan breakdown */}
        <div className="bg-card border border-border rounded-lg p-5">
          <h2 className="text-sm font-semibold mb-4 flex items-center gap-2"><TrendingUp size={14} /> Revenue by plan</h2>
          <div className="space-y-3">
            {stats.plan_breakdown.map(p => (
              <div key={p.plan} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-0.5 text-xs font-semibold rounded border ${PLAN_COLORS[p.plan] ?? PLAN_COLORS.FREE}`}>{p.plan}</span>
                  <span className="text-sm text-muted-foreground">{p.count} customer{p.count !== 1 ? "s" : ""}</span>
                </div>
                <span className="text-sm font-semibold">₹{p.revenue.toLocaleString("en-IN")}/mo</span>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Total MRR</span>
            <span className="text-lg font-bold text-red-400">₹{stats.monthly_revenue.toLocaleString("en-IN")}</span>
          </div>
        </div>

        {/* Recent signups */}
        <div className="bg-card border border-border rounded-lg p-5">
          <h2 className="text-sm font-semibold mb-4 flex items-center gap-2"><Zap size={14} /> Recent signups</h2>
          <div className="space-y-3">
            {stats.recent_signups.map(s => (
              <div key={s.id} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{s.name}</p>
                  <p className="text-xs text-muted-foreground">{s.user_email}</p>
                </div>
                <div className="text-right">
                  <span className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${PLAN_COLORS[s.plan] ?? PLAN_COLORS.FREE}`}>{s.plan}</span>
                  <p className="text-[10px] text-muted-foreground mt-1">{formatDistanceToNow(new Date(s.created_at), { addSuffix: true })}</p>
                </div>
              </div>
            ))}
            {stats.recent_signups.length === 0 && <p className="text-sm text-muted-foreground">No signups yet</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
