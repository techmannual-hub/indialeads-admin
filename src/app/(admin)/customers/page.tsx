"use client";
import { useEffect, useState, useCallback } from "react";
import { adminApi } from "@/lib/api";
import toast from "react-hot-toast";
import { Search, ChevronLeft, ChevronRight, Shield, ShieldOff, Trash2, ArrowUpDown, X, Check } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Customer {
  id: string; name: string; slug: string; plan: string; is_active: boolean; is_demo: boolean;
  wa_configured: boolean; onboarding_done: boolean;
  user: { id: string; email: string; name: string; last_login_at: string | null; created_at: string } | null;
  license: { id: string; plan: string; status: string; max_leads: number; max_messages: number; expires_at: string | null } | null;
  stats: { leads: number; messages: number; broadcasts: number };
  created_at: string;
}

interface Pagination { page: number; limit: number; total: number; total_pages: number; has_next: boolean; has_prev: boolean; }

const PLAN_COLORS: Record<string, string> = {
  FREE: "bg-gray-500/10 text-gray-400 border-gray-500/20",
  STARTER: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  GROWTH: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  ENTERPRISE: "bg-amber-500/10 text-amber-400 border-amber-500/20",
};

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "bg-green-500/10 text-green-400 border-green-500/20",
  TRIAL: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  EXPIRED: "bg-red-500/10 text-red-400 border-red-500/20",
  SUSPENDED: "bg-red-500/10 text-red-400 border-red-500/20",
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [changePlanModal, setChangePlanModal] = useState<Customer | null>(null);
  const [newPlan, setNewPlan] = useState("STARTER");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search) params.set("search", search);
      if (planFilter !== "ALL") params.set("plan", planFilter);
      const res = await adminApi.get<{ data: { customers: Customer[]; pagination: Pagination } }>(`/api/admin/customers?${params}`);
      setCustomers(res.data.customers);
      setPagination(res.data.pagination);
    } catch { toast.error("Failed to load customers"); }
    setLoading(false);
  }, [page, search, planFilter]);

  useEffect(() => { load(); }, [load]);

  const handleSuspend = async (c: Customer) => {
    if (!confirm(`Suspend ${c.name}? They won't be able to login.`)) return;
    try {
      await adminApi.post(`/api/admin/customers/${c.id}/suspend`);
      toast.success("Customer suspended");
      load();
    } catch { toast.error("Failed to suspend"); }
  };

  const handleReactivate = async (c: Customer) => {
    try {
      await adminApi.post(`/api/admin/customers/${c.id}/reactivate`);
      toast.success("Customer reactivated");
      load();
    } catch { toast.error("Failed to reactivate"); }
  };

  const handleDelete = async (c: Customer) => {
    if (!confirm(`DELETE ${c.name} permanently? This removes ALL their data — leads, messages, everything. This cannot be undone.`)) return;
    if (!confirm(`Are you absolutely sure? Type the company name to confirm: ${c.name}`)) return;
    try {
      await adminApi.delete(`/api/admin/customers/${c.id}`);
      toast.success("Customer deleted");
      load();
    } catch { toast.error("Failed to delete"); }
  };

  const handleChangePlan = async () => {
    if (!changePlanModal) return;
    try {
      await adminApi.post(`/api/admin/customers/${changePlanModal.id}/change-plan`, { plan: newPlan });
      toast.success(`Plan changed to ${newPlan}`);
      setChangePlanModal(null);
      load();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Failed"); }
  };

  return (
    <div className="p-6 max-w-6xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold">Customers</h1>
        <p className="text-sm text-muted-foreground">{pagination?.total ?? 0} total customers</p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-xs">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search name, email, slug..."
            className="w-full pl-9 pr-3 py-2 rounded-md bg-input border border-border text-sm focus:outline-none focus:ring-1 focus:ring-ring" />
        </div>
        <select value={planFilter} onChange={e => { setPlanFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 rounded-md bg-input border border-border text-sm focus:outline-none">
          <option value="ALL">All plans</option>
          <option value="FREE">Free</option>
          <option value="STARTER">Starter</option>
          <option value="GROWTH">Growth</option>
          <option value="ENTERPRISE">Enterprise</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground uppercase tracking-wider">
                <th className="text-left px-4 py-3">Company</th>
                <th className="text-left px-4 py-3">User</th>
                <th className="text-left px-4 py-3">Plan</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-right px-4 py-3">Leads</th>
                <th className="text-right px-4 py-3">Messages</th>
                <th className="text-left px-4 py-3">Joined</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr>
              ) : customers.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">No customers found</td></tr>
              ) : customers.map(c => (
                <tr key={c.id} className="border-b border-border/50 hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.slug}{c.is_demo ? " (demo)" : ""}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-xs">{c.user?.email ?? "—"}</p>
                    <p className="text-xs text-muted-foreground">{c.user?.last_login_at ? `Last login ${formatDistanceToNow(new Date(c.user.last_login_at), { addSuffix: true })}` : "Never logged in"}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${PLAN_COLORS[c.plan] ?? PLAN_COLORS.FREE}`}>{c.plan}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${c.is_active ? STATUS_COLORS.ACTIVE : STATUS_COLORS.SUSPENDED}`}>
                      {c.is_active ? (c.license?.status ?? "ACTIVE") : "SUSPENDED"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs">{c.stats.leads.toLocaleString()}<span className="text-muted-foreground">/{c.license?.max_leads?.toLocaleString() ?? "500"}</span></td>
                  <td className="px-4 py-3 text-right font-mono text-xs">{c.stats.messages.toLocaleString()}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => { setChangePlanModal(c); setNewPlan(c.plan); }} title="Change plan"
                        className="p-1.5 rounded hover:bg-accent text-muted-foreground hover:text-blue-400 transition-colors"><ArrowUpDown size={14} /></button>
                      {c.is_active ? (
                        <button onClick={() => handleSuspend(c)} title="Suspend"
                          className="p-1.5 rounded hover:bg-accent text-muted-foreground hover:text-amber-400 transition-colors"><ShieldOff size={14} /></button>
                      ) : (
                        <button onClick={() => handleReactivate(c)} title="Reactivate"
                          className="p-1.5 rounded hover:bg-accent text-muted-foreground hover:text-green-400 transition-colors"><Shield size={14} /></button>
                      )}
                      <button onClick={() => handleDelete(c)} title="Delete"
                        className="p-1.5 rounded hover:bg-accent text-muted-foreground hover:text-red-400 transition-colors"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Pagination */}
        {pagination && pagination.total_pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border text-xs text-muted-foreground">
            <span>Page {pagination.page} of {pagination.total_pages} ({pagination.total} total)</span>
            <div className="flex gap-1">
              <button disabled={!pagination.has_prev} onClick={() => setPage(p => p - 1)} className="p-1 rounded hover:bg-accent disabled:opacity-30"><ChevronLeft size={16} /></button>
              <button disabled={!pagination.has_next} onClick={() => setPage(p => p + 1)} className="p-1 rounded hover:bg-accent disabled:opacity-30"><ChevronRight size={16} /></button>
            </div>
          </div>
        )}
      </div>

      {/* Change Plan Modal */}
      {changePlanModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => setChangePlanModal(null)}>
          <div className="bg-card border border-border rounded-lg p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Change plan</h2>
              <button onClick={() => setChangePlanModal(null)} className="text-muted-foreground hover:text-foreground"><X size={18} /></button>
            </div>
            <p className="text-sm text-muted-foreground mb-4">Customer: <span className="text-foreground font-medium">{changePlanModal.name}</span> ({changePlanModal.user?.email})</p>
            <p className="text-sm text-muted-foreground mb-2">Current plan: <span className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${PLAN_COLORS[changePlanModal.plan]}`}>{changePlanModal.plan}</span></p>
            <div className="space-y-2 my-4">
              {["FREE", "STARTER", "GROWTH", "ENTERPRISE"].map(p => (
                <button key={p} onClick={() => setNewPlan(p)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-md border transition-colors ${newPlan === p ? "border-red-500 bg-red-500/10" : "border-border hover:bg-accent"}`}>
                  <span className="text-sm font-medium">{p}</span>
                  <span className="text-xs text-muted-foreground">
                    {p === "FREE" && "500 leads, 200 msg/day"}
                    {p === "STARTER" && "5K leads, 1K msg/day — ₹999/mo"}
                    {p === "GROWTH" && "25K leads, 5K msg/day — ₹2,499/mo"}
                    {p === "ENTERPRISE" && "Unlimited — Custom"}
                  </span>
                  {newPlan === p && <Check size={16} className="text-red-400" />}
                </button>
              ))}
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={() => setChangePlanModal(null)} className="flex-1 py-2 rounded-md border border-border text-sm hover:bg-accent transition-colors">Cancel</button>
              <button onClick={handleChangePlan} disabled={newPlan === changePlanModal.plan}
                className="flex-1 py-2 rounded-md bg-red-600 hover:bg-red-700 text-white text-sm font-medium transition-colors disabled:opacity-30">
                Change to {newPlan}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
