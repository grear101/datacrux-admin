"use client";

import { useEffect, useState } from "react";
import { PromoCode, getPromoCodes, createPromoCode, updatePromoCode, deletePromoCode, ApiError } from "@/lib/api";
import { NodeLoader } from "@/components/NodeLoader";

const inputClass =
  "w-full rounded-lg bg-surface-50 border border-card-border px-4 py-2.5 text-ink-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition";
const labelClass = "block text-sm text-ink-500 mb-1.5";

export default function PromoCodesPage() {
  const [codes, setCodes] = useState<PromoCode[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "amount">("percent");
  const [discountValue, setDiscountValue] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [creating, setCreating] = useState(false);

  function load() {
    getPromoCodes()
      .then(setCodes)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Couldn't load your promo codes."));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      await createPromoCode({
        code,
        ...(discountType === "percent" ? { discountPercent: Number(discountValue) } : { discountAmount: Number(discountValue) }),
        maxUses: maxUses ? Number(maxUses) : undefined,
        expiresAt: expiresAt || undefined,
      });
      setCode("");
      setDiscountValue("");
      setMaxUses("");
      setExpiresAt("");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't create this promo code.");
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleActive(promo: PromoCode) {
    try {
      await updatePromoCode(promo.id, { active: !promo.active });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't update this promo code.");
    }
  }

  async function handleDelete(promo: PromoCode) {
    if (!confirm(`Delete promo code "${promo.code}"? This can't be undone.`)) return;
    try {
      await deletePromoCode(promo.id);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't delete this promo code.");
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-ink-900">Promo Codes</h1>
      <p className="text-ink-500 text-sm mt-1 mb-6">
        Create a code and share it yourself - on flyers, social posts, or WhatsApp status. When a
        customer mentions it to AMARA, she applies the discount automatically - your real price floor
        is still always enforced regardless of any code.
      </p>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-6">{error}</p>
      )}

      <div className="rounded-xl border border-card-border bg-card shadow-sm p-5 mb-6">
        <h2 className="font-display text-sm font-semibold text-ink-500 mb-4">Create a code</h2>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className={labelClass}>Code</label>
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. NOVEMBER10"
              className={`${inputClass} font-mono`}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Discount type</label>
              <select value={discountType} onChange={(e) => setDiscountType(e.target.value as "percent" | "amount")} className={inputClass}>
                <option value="percent">Percentage off</option>
                <option value="amount">Fixed ₦ amount off</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>{discountType === "percent" ? "Percent" : "Amount (₦)"}</label>
              <input
                required
                type="number"
                min={0}
                step={discountType === "percent" ? 1 : 0.01}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Max uses (optional)</label>
              <input
                type="number"
                min={1}
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                placeholder="Unlimited"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>Expires (optional)</label>
              <input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className={inputClass} />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="rounded-lg bg-blue-500 hover:bg-blue-400 disabled:opacity-60 text-white font-medium px-5 py-2.5 transition"
          >
            {creating ? "Creating…" : "Create code"}
          </button>
        </form>
      </div>

      {codes === null && !error && <NodeLoader label="Loading your promo codes…" />}

      <div className="space-y-3">
        {codes?.map((promo) => (
          <div
            key={promo.id}
            className="rounded-xl border border-card-border bg-card shadow-sm p-4 flex items-center justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="diamond-bullet" />
                <p className="font-mono font-medium text-ink-900">{promo.code}</p>
                {!promo.active && (
                  <span className="text-[11px] uppercase tracking-wide text-red-600 border border-red-200 bg-red-50 rounded px-1.5 py-0.5">
                    Disabled
                  </span>
                )}
              </div>
              <p className="text-sm text-ink-500 mt-1">
                {promo.discountPercent ? `${Number(promo.discountPercent)}% off` : `₦${Number(promo.discountAmount).toLocaleString()} off`}
                {promo.maxUses != null && ` · ${promo.usedCount} / ${promo.maxUses} used`}
                {promo.maxUses == null && ` · ${promo.usedCount} used`}
                {promo.expiresAt && ` · expires ${new Date(promo.expiresAt).toLocaleDateString()}`}
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                onClick={() => handleToggleActive(promo)}
                className="text-sm text-blue-600 hover:text-blue-700 px-3 py-1.5 rounded-lg hover:bg-surface-50 transition"
              >
                {promo.active ? "Disable" : "Re-enable"}
              </button>
              <button
                onClick={() => handleDelete(promo)}
                className="text-sm text-red-600/80 hover:text-red-600 px-3 py-1.5 rounded-lg hover:bg-surface-50 transition"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
