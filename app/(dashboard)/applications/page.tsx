"use client";

import { useEffect, useState } from "react";
import {
  ApplicationForm,
  ApplicationFormField,
  ApplicationSubmission,
  getApplicationForm,
  updateApplicationForm,
  getApplicationSubmissions,
  exportApplicationSubmissionsCsv,
  ApiError,
} from "@/lib/api";
import { NodeLoader } from "@/components/NodeLoader";

const inputClass =
  "w-full rounded-lg bg-surface-50 border border-card-border px-4 py-2.5 text-ink-900 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition";
const labelClass = "block text-sm text-ink-500 mb-1.5";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-card-border bg-card shadow-sm p-5 mb-6">
      <h2 className="font-display text-sm font-semibold text-ink-500 mb-4">{title}</h2>
      {children}
    </div>
  );
}

export default function ApplicationsPage() {
  const [form, setForm] = useState<ApplicationForm | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [fields, setFields] = useState<ApplicationFormField[]>([]);
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [submissions, setSubmissions] = useState<ApplicationSubmission[] | null>(null);
  const [exporting, setExporting] = useState(false);

  function load() {
    getApplicationForm()
      .then((f) => {
        setForm(f);
        setTitle(f.title || "");
        setDescription(f.description || "");
        setFields(f.fields);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Couldn't load your application form."));

    getApplicationSubmissions()
      .then(setSubmissions)
      .catch(() => {
        /* non-critical - the form settings above still work */
      });
  }

  useEffect(() => {
    load();
  }, []);

  function addField() {
    if (!newFieldLabel.trim()) return;
    setFields([...fields, { label: newFieldLabel.trim() }]);
    setNewFieldLabel("");
  }

  function removeField(index: number) {
    setFields(fields.filter((_, i) => i !== index));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveMessage(null);
    setError(null);
    try {
      const updated = await updateApplicationForm({ title: title || null, description: description || null, fields });
      setForm(updated);
      setFields(updated.fields);
      setSaveMessage("Saved.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save your application form.");
    } finally {
      setSaving(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      await exportApplicationSubmissionsCsv();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't export submissions.");
    } finally {
      setExporting(false);
    }
  }

  if (form === null && !error) return <NodeLoader label="Loading your application form…" />;

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-ink-900">Applications</h1>
      <p className="text-ink-500 text-sm mt-1 mb-6">
        If you run something like a hiring round, internship, or scholarship, AMARA can collect
        applications conversationally. Set your fields below - leave it empty and AMARA won&apos;t offer
        this at all.
      </p>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-6">{error}</p>
      )}

      <Section title="Form settings">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className={labelClass}>Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 2026 Internship Application"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Description (optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="A sentence or two AMARA can use to introduce the application"
              className={inputClass}
            />
          </div>

          <div>
            <label className={labelClass}>Fields to collect, in order</label>
            <div className="space-y-2 mb-3">
              {fields.map((field, i) => (
                <div key={field.id ?? i} className="flex items-center gap-2">
                  <input
                    value={field.label}
                    onChange={(e) => {
                      const next = [...fields];
                      next[i] = { ...next[i], label: e.target.value };
                      setFields(next);
                    }}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => removeField(i)}
                    className="text-red-600/80 hover:text-red-600 px-2"
                    aria-label="Remove field"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                value={newFieldLabel}
                onChange={(e) => setNewFieldLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addField();
                  }
                }}
                placeholder="e.g. Full Name, Email, Years of Experience"
                className={inputClass}
              />
              <button
                type="button"
                onClick={addField}
                className="rounded-lg border border-card-border hover:bg-surface-50 text-ink-900 text-sm font-medium px-4 py-2.5 transition whitespace-nowrap"
              >
                Add field
              </button>
            </div>
          </div>

          {saveMessage && <p className="text-sm text-green-600">{saveMessage}</p>}

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-500 hover:bg-blue-400 disabled:opacity-60 text-white font-medium px-5 py-2.5 transition"
          >
            {saving ? "Saving…" : "Save form"}
          </button>
        </form>
      </Section>

      <Section title="Submissions">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-ink-400">
            {submissions ? `${submissions.length} received` : "Loading…"}
          </p>
          {submissions && submissions.length > 0 && (
            <button
              onClick={handleExport}
              disabled={exporting}
              className="text-sm rounded-lg border border-card-border hover:bg-surface-50 text-ink-900 px-3 py-1.5 transition disabled:opacity-60"
            >
              {exporting ? "Exporting…" : "Export CSV"}
            </button>
          )}
        </div>

        {submissions?.length === 0 && (
          <p className="text-sm text-ink-400 text-center py-8">No applications submitted yet.</p>
        )}

        <div className="space-y-3">
          {submissions?.map((s) => (
            <div key={s.id} className="rounded-lg border border-card-border p-4">
              <p className="text-xs text-ink-400 mb-2">
                {new Date(s.createdAt).toLocaleString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })}
              </p>
              <div className="space-y-1">
                {s.answers.map((a) => (
                  <p key={a.label} className="text-sm text-ink-900">
                    <span className="text-ink-400">{a.label}:</span> {a.value}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
