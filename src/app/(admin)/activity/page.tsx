"use client";
import { useEffect, useState } from "react";
import { adminApi } from "@/lib/api";
import toast from "react-hot-toast";
import { Activity, LogIn, ArrowUpDown, Zap } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";

interface ActivityEvent {
  id: string; event_type: string; entity_id: string | null; metadata: Record<string, unknown> | null;
  created_at: string; tenant: { name: string; slug: string } | null;
}

interface RecentLogin {
  email: string; name: string; last_login_at: string;
  tenant: { name: string; plan: string };
}

const EVENT_ICONS: Record<string, { icon: typeof Activity; color: string; label: string }> = {
  PLAN_CHANGED: { icon: ArrowUpDown, color: "text-blue-400", label: "Plan changed" },
  LEAD_CREATED: { icon: Zap, color: "text-green-400", label: "Lead created" },
  BROADCAST_COMPLETED: { icon: Activity, color: "text-amber-400", label: "Broadcast completed" },
};

export default function ActivityPage() {
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [logins, setLogins] = useState<RecentLogin[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"events" | "logins">("logins");

  useEffect(() => {
    adminApi.get<{ data: { events: ActivityEvent[]; recent_logins: RecentLogin[] } }>("/api/admin/activity")
      .then(r => { setEvents(r.data.events); setLogins(r.data.recent_logins); })
      .catch(() => toast.error("Failed to load activity"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-6 h-6 border-2 border-red-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold">Activity</h1>
        <p className="text-sm text-muted-foreground">Recent logins and system events</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 bg-muted rounded-lg p-1 w-fit">
        <button onClick={() => setTab("logins")}
          className={`px-4 py-1.5 rounded-md text-xs font-medium transition-colors ${tab === "logins" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
          Recent logins ({logins.length})
        </button>
        <button onClick={() => setTab("events")}
          className={`px-4 py-1.5 rounded-md text-xs font-medium transition-colors ${tab === "events" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
          System events ({events.length})
        </button>
      </div>

      {/* Recent Logins */}
      {tab === "logins" && (
        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground uppercase tracking-wider">
                <th className="text-left px-4 py-3">User</th>
                <th className="text-left px-4 py-3">Company</th>
                <th className="text-left px-4 py-3">Plan</th>
                <th className="text-left px-4 py-3">Last login</th>
              </tr>
            </thead>
            <tbody>
              {logins.map((l, i) => (
                <tr key={i} className="border-b border-border/50 hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <p className="font-medium text-sm">{l.name}</p>
                    <p className="text-xs text-muted-foreground">{l.email}</p>
                  </td>
                  <td className="px-4 py-3 text-sm">{l.tenant.name}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 text-[10px] font-semibold rounded border bg-blue-500/10 text-blue-400 border-blue-500/20">{l.tenant.plan}</span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-xs">{format(new Date(l.last_login_at), "dd MMM yyyy, HH:mm")}</p>
                    <p className="text-[10px] text-muted-foreground">{formatDistanceToNow(new Date(l.last_login_at), { addSuffix: true })}</p>
                  </td>
                </tr>
              ))}
              {logins.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">No login activity yet</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {/* System Events */}
      {tab === "events" && (
        <div className="space-y-2">
          {events.map(e => {
            const config = EVENT_ICONS[e.event_type] ?? { icon: Activity, color: "text-muted-foreground", label: e.event_type };
            const Icon = config.icon;
            return (
              <div key={e.id} className="bg-card border border-border rounded-lg px-4 py-3 flex items-center gap-4">
                <Icon size={16} className={config.color} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm"><span className="font-medium">{config.label}</span> — <span className="text-muted-foreground">{e.tenant?.name ?? "System"}</span></p>
                  {e.metadata && <p className="text-xs text-muted-foreground truncate">{JSON.stringify(e.metadata)}</p>}
                </div>
                <span className="text-[10px] text-muted-foreground whitespace-nowrap">{formatDistanceToNow(new Date(e.created_at), { addSuffix: true })}</span>
              </div>
            );
          })}
          {events.length === 0 && <div className="bg-card border border-border rounded-lg px-4 py-8 text-center text-muted-foreground">No events yet</div>}
        </div>
      )}
    </div>
  );
}
