"use client";

import { useEffect, useState } from "react";
import { TeamMember, getTeam, addTeamMember, setTeamMemberActive, removeTeamMember, ApiError } from "@/lib/api";
import { NodeLoader } from "@/components/NodeLoader";

const inputClass =
  "w-full rounded-lg bg-surface-50 border border-card-border px-4 py-2.5 text-ink-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition";
const labelClass = "block text-sm text-ink-500 mb-1.5";

const ROLE_LABELS: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  staff: "Staff",
};

export default function TeamPage() {
  const [members, setMembers] = useState<TeamMember[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "staff">("staff");
  const [adding, setAdding] = useState(false);

  function load() {
    getTeam()
      .then(setMembers)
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
      await addTeamMember({ email, password, role });
      setEmail("");
      setPassword("");
      setRole("staff");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't add this team member.");
    } finally {
      setAdding(false);
    }
  }

  async function handleToggleActive(member: TeamMember) {
    try {
      await setTeamMemberActive(member.id, !member.active);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't update this team member.");
    }
  }

  async function handleRemove(member: TeamMember) {
    if (!confirm(`Remove ${member.email} from your team? This can't be undone.`)) return;
    try {
      await removeTeamMember(member.id);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't remove this team member.");
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-ink-900">Team</h1>
      <p className="text-ink-500 text-sm mt-1 mb-6">
        Admins can do everything except manage your team. Staff can view Orders, Handovers, and
        Products, but can&apos;t touch pricing, AMARA&apos;s persona, or your storefront settings.
      </p>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-6">{error}</p>
      )}

      <div className="rounded-xl border border-card-border bg-card shadow-sm p-5 mb-6">
        <h2 className="font-display text-sm font-semibold text-ink-500 mb-4">Add a team member</h2>
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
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
            <label className={labelClass}>Role</label>
            <select value={role} onChange={(e) => setRole(e.target.value as "admin" | "staff")} className={inputClass}>
              <option value="staff">Staff - view only (Orders, Handovers, Products)</option>
              <option value="admin">Admin - full access except team management</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={adding}
            className="rounded-lg bg-blue-500 hover:bg-blue-400 disabled:opacity-60 text-white font-medium px-5 py-2.5 transition"
          >
            {adding ? "Adding…" : "Add to team"}
          </button>
        </form>
      </div>

      {members === null && !error && <NodeLoader label="Loading your team…" />}

      <div className="space-y-3">
        {members?.map((member) => (
          <div
            key={member.id}
            className="rounded-xl border border-card-border bg-card shadow-sm p-4 flex items-center justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="diamond-bullet" />
                <p className="font-medium text-ink-900">{member.email}</p>
                <span className="text-[11px] uppercase tracking-wide text-ink-500 border border-card-border rounded px-1.5 py-0.5">
                  {ROLE_LABELS[member.role] || member.role}
                </span>
                {!member.active && (
                  <span className="text-[11px] uppercase tracking-wide text-red-600 border border-red-200 bg-red-50 rounded px-1.5 py-0.5">
                    Disabled
                  </span>
                )}
              </div>
              {member.lastLoginAt && (
                <p className="text-xs text-ink-400 mt-1">Last login {new Date(member.lastLoginAt).toLocaleDateString()}</p>
              )}
            </div>
            {member.role !== "owner" && (
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => handleToggleActive(member)}
                  className="text-sm text-blue-600 hover:text-blue-700 px-3 py-1.5 rounded-lg hover:bg-surface-50 transition"
                >
                  {member.active ? "Disable" : "Re-enable"}
                </button>
                <button
                  onClick={() => handleRemove(member)}
                  className="text-sm text-red-600/80 hover:text-red-600 px-3 py-1.5 rounded-lg hover:bg-surface-50 transition"
                >
                  Remove
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
