"use client";
import { useEffect, useState } from "react";
import { adminApi } from "@/lib/api";
import toast from "react-hot-toast";
import { CreditCard, Save, RotateCcw } from "lucide-react";

interface PlanConfig {
  id: string; name: string; monthly_price: number; yearly_price: number;
  max_leads: number; max_messages: number; features: string[];
}

const PLAN_COLORS: Record<string, string> = {
  FREE: "border-l-gray-500",
  STARTER: "border-l-blue-500",
  GROWTH: "border-l-emerald-500",
  ENTERPRISE: "border-l-amber-500",
};

export default function PlansPage() {
  const [plans, setPlans] = useState<PlanConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [editState, setEditState] = useState<Record<string, PlanConfig>>({});

  useEffect(() => {
    adminApi.get<{ data: PlanConfig[] }>("/api/admin/plans")
      .then(r => {
        setPlans(r.data);
        const state: Record<string, PlanConfig> = {};
        r.data.forEach(p => { state[p.id] = { ...p }; });
        setEditState(state);
      })
      .catch(() => toast.error("Failed to load plans"))
      .finally(() => setLoading(false));
  }, []);

  const updateField = (planId: string, field: string, value: unknown) => {
    setEditState(prev => ({ ...prev, [planId]: { ...prev[planId], [field]: value } }));
  };

  const updateFeature = (planId: string, index: number, value: string) => {
    setEditState(prev => {
      const features = [...prev[planId].features];
      features[index] = value;
      return { ...prev, [planId]: { ...prev[planId], features } };
    });
  };

  const addFeature = (planId: string) => {
    setEditState(prev => ({
      ...prev, [planId]: { ...prev[planId], features: [...prev[planId].features, "New feature"] }
    }));
  };

  const removeFeature = (planId: string, index: number) => {
    setEditState(prev => ({
      ...prev, [planId]: { ...prev[planId], features: prev[planId].features.filter((_, i) => i !== index) }
    }));
  };

  const handleSave = async (planId: string) => {
    setSaving(planId);
    try {
      const plan = editState[planId];
      await adminApi.put(`/api/admin/plans/${planId}`, {
        name: plan.name,
        monthly_price: plan.monthly_price,
        yearly_price: plan.yearly_price,
        max_leads: plan.max_leads,
        max_messages: plan.max_messages,
        features: plan.features,
      });
      toast.success(`${plan.name} plan updated`);
      setPlans(prev => prev.map(p => p.id === planId ? { ...editState[planId] } : p));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    }
    setSaving(null);
  };

  const handleReset = (planId: string) => {
    const original = plans.find(p => p.id === planId);
    if (original) setEditState(prev => ({ ...prev, [planId]: { ...original } }));
  };

  const hasChanges = (planId: string) => JSON.stringify(editState[planId]) !== JSON.stringify(plans.find(p => p.id === planId));

  if (loading) return <div className="flex items-center justify-center h-full"><div className="w-6 h-6 border-2 border-red-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold">Plans</h1>
        <p className="text-sm text-muted-foreground">Configure pricing and limits for each plan</p>
      </div>

      <div className="space-y-4">
        {plans.map(plan => {
          const edit = editState[plan.id];
          if (!edit) return null;
          const changed = hasChanges(plan.id);

          return (
            <div key={plan.id} className={`bg-card border border-border rounded-lg overflow-hidden border-l-4 ${PLAN_COLORS[plan.id] ?? "border-l-gray-500"}`}>
              <div className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <CreditCard size={16} className="text-muted-foreground" />
                    <input value={edit.name} onChange={e => updateField(plan.id, "name", e.target.value)}
                      className="text-lg font-bold bg-transparent border-none focus:outline-none" />
                    <span className="text-[10px] font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded">{plan.id}</span>
                  </div>
                  <div className="flex gap-2">
                    {changed && (
                      <>
                        <button onClick={() => handleReset(plan.id)} className="flex items-center gap-1 px-3 py-1.5 text-xs rounded border border-border hover:bg-accent transition-colors">
                          <RotateCcw size={12} /> Reset
                        </button>
                        <button onClick={() => handleSave(plan.id)} disabled={saving === plan.id}
                          className="flex items-center gap-1 px-3 py-1.5 text-xs rounded bg-red-600 hover:bg-red-700 text-white font-medium transition-colors disabled:opacity-50">
                          <Save size={12} /> {saving === plan.id ? "Saving..." : "Save"}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                  <div>
                    <label className="text-[10px] text-muted-foreground uppercase tracking-wider">Monthly price (₹)</label>
                    <input type="number" value={edit.monthly_price} onChange={e => updateField(plan.id, "monthly_price", Number(e.target.value))}
                      className="w-full mt-1 px-3 py-2 rounded-md bg-input border border-border text-sm focus:outline-none focus:ring-1 focus:ring-ring" />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground uppercase tracking-wider">Yearly price (₹/mo)</label>
                    <input type="number" value={edit.yearly_price} onChange={e => updateField(plan.id, "yearly_price", Number(e.target.value))}
                      className="w-full mt-1 px-3 py-2 rounded-md bg-input border border-border text-sm focus:outline-none focus:ring-1 focus:ring-ring" />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground uppercase tracking-wider">Max leads</label>
                    <input type="number" value={edit.max_leads} onChange={e => updateField(plan.id, "max_leads", Number(e.target.value))}
                      className="w-full mt-1 px-3 py-2 rounded-md bg-input border border-border text-sm focus:outline-none focus:ring-1 focus:ring-ring" />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground uppercase tracking-wider">Max messages/day</label>
                    <input type="number" value={edit.max_messages} onChange={e => updateField(plan.id, "max_messages", Number(e.target.value))}
                      className="w-full mt-1 px-3 py-2 rounded-md bg-input border border-border text-sm focus:outline-none focus:ring-1 focus:ring-ring" />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] text-muted-foreground uppercase tracking-wider">Features</label>
                  <div className="mt-2 space-y-1.5">
                    {edit.features.map((f, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="text-green-500 text-xs">✓</span>
                        <input value={f} onChange={e => updateFeature(plan.id, i, e.target.value)}
                          className="flex-1 px-2 py-1 rounded bg-input border border-border text-xs focus:outline-none focus:ring-1 focus:ring-ring" />
                        <button onClick={() => removeFeature(plan.id, i)} className="text-muted-foreground hover:text-red-400 text-xs px-1">×</button>
                      </div>
                    ))}
                    <button onClick={() => addFeature(plan.id)} className="text-xs text-muted-foreground hover:text-foreground transition-colors">+ Add feature</button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 p-4 bg-card border border-border rounded-lg">
        <p className="text-xs text-muted-foreground">Plan changes here update the pricing display and defaults. To actually change a customer's plan, go to Customers → click the upgrade/downgrade icon next to their name. Plan config is stored in memory and resets on server restart — for permanent storage, we'll add a database table later.</p>
      </div>
    </div>
  );
}
