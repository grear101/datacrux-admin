"use client";

import { useEffect, useState } from "react";
import { PlatformStaffMember, getPlatformStaff, createPlatformStaff, updatePlatformStaff, ApiError } from "@/lib/api";
import { NodeLoader } from "@/components/NodeLoader";

const inputClass =
  "w-full rounded-lg bg-surface-50 border border-card-border px-4 py-2.5 text-ink-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition";
const labelClass = "block text-sm text-ink-500 mb-1.5";

const PERMISSION_LABELS: Record<string, string> = {
  suspendBusiness: "Suspend / reactivate a business",
  changePlan: "Change a business's plan",
  resetPassword: "Reset a business admin's password",
  extendTrial: "Extend a trial",
};

export default function PlatformStaffPage() {
  const [staff, setStaff] = useState<PlatformStaffMember[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [perms, setPerms] = useState<Record<string, boolean>>({
    suspendBusiness: false,
    changePlan: false,
    resetPassword: false,
    extendTrial: false,
  });
  const [adding, setAdding] = useState(false);

  function load() {
    getPlatformStaff()
      .then(setStaff)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Couldn't load your team."));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    setError(null);
    try {
      await createPlatformStaff({ email, password, ...perms });
      setEmail("");
      setPassword("");
      setPerms({ suspendBusiness: false, changePlan: false, resetPassword: false, extendTrial: false });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't add this staff account.");
    } finally {
      setAdding(false);
    }
  }

  async function handleToggleActive(member: PlatformStaffMember) {
    try {
      await updatePlatformStaff(member.id, { active: !member.active });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't update this account.");
    }
  }

  async function handleTogglePermission(member: PlatformStaffMember, key: string) {
    try {
      await updatePlatformStaff(member.id, { [key]: !member.permissions[key as keyof typeof member.permissions] });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't update this permission.");
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-ink-900">Datacrux Team</h1>
      <p className="text-ink-500 text-sm mt-1 mb-6">
        Staff can onboard a business right away, but it always starts needing your one-click approval
        before the widget goes live. Every other sensitive action is off by default - check a box below
        to allow it without your approval.
      </p>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-6">{error}</p>
      )}

      <div className="rounded-xl border border-card-border bg-card shadow-sm p-5 mb-6">
        <h2 className="font-display text-sm font-semibold text-ink-500 mb-4">Add a staff account</h2>
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Password</label>
              <input
                type="text"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
                placeholder="At least 8 characters"
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Allow without your approval</label>
            <div className="space-y-2">
              {Object.entries(PERMISSION_LABELS).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-sm text-ink-900">
                  <input
                    type="checkbox"
                    checked={perms[key]}
                    onChange={(e) => setPerms({ ...perms, [key]: e.target.checked })}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={adding}
            className="rounded-lg bg-blue-500 hover:bg-blue-400 disabled:opacity-60 text-white font-medium px-5 py-2.5 transition"
          >
            {adding ? "Adding…" : "Add staff account"}
          </button>
        </form>
      </div>

      {staff === null && !error && <NodeLoader label="Loading your team…" />}

      <div className="space-y-3">
        {staff?.map((member) => (
          <div key={member.id} className="rounded-xl border border-card-border bg-card shadow-sm p-4">
            <div className="flex items-center justify-between gap-4 mb-3">
              <div className="flex items-center gap-2">
                <span className="diamond-bullet" />
                <p className="font-medium text-ink-900">{member.email}</p>
                {!member.active && (
                  <span className="text-[11px] uppercase tracking-wide text-red-600 border border-red-200 bg-red-50 rounded px-1.5 py-0.5">
                    Disabled
                  </span>
                )}
              </div>
              <button
                onClick={() => handleToggleActive(member)}
                className="text-sm text-blue-600 hover:text-blue-700 px-3 py-1.5 rounded-lg hover:bg-surface-50 transition shrink-0"
              >
                {member.active ? "Disable" : "Re-enable"}
              </button>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1.5">
              {Object.entries(PERMISSION_LABELS).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-sm text-ink-500">
                  <input
                    type="checkbox"
                    checked={!!member.permissions[key as keyof typeof member.permissions]}
                    onChange={() => handleTogglePermission(member, key)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
