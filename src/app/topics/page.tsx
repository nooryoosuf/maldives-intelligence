"use client";

import React, { useState } from "react";
import { Languages, Plus, Radar, Trash2 } from "lucide-react";
import { useIntelligence } from "@/context/IntelligenceContext";

export default function TopicsMonitoringPage() {
  const { topics, refreshAll } = useIntelligence();

  const [scopeTab, setScopeTab] = useState<"all" | "national" | "international">("all");
  const [newName, setNewName] = useState("");
  const [newScope, setNewScope] = useState<"national" | "international">("national");
  const [newDesc, setNewDesc] = useState("");
  const [newEnKeywords, setNewEnKeywords] = useState("");
  const [newDvKeywords, setNewDvKeywords] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Per-topic quick keyword addition
  const [activeTopicKwId, setActiveTopicKwId] = useState<string | null>(null);
  const [kwTerm, setKwTerm] = useState("");
  const [kwLang, setKwLang] = useState<"en" | "dv">("en");
  const [kwAliases, setKwAliases] = useState("");

  const visibleTopics = topics.filter((t) =>
    scopeTab === "all" ? true : t.scope === scopeTab
  );

  const handleCreateTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setSubmitting(true);
    try {
      const keywords: Array<{ term: string; language: "en" | "dv"; aliases: string[] }> =
        [];
      for (const term of newEnKeywords.split(",").map((s) => s.trim()).filter(Boolean)) {
        keywords.push({ term, language: "en", aliases: [] });
      }
      for (const term of newDvKeywords.split(",").map((s) => s.trim()).filter(Boolean)) {
        keywords.push({ term, language: "dv", aliases: [] });
      }
      await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          scope: newScope,
          description: newDesc.trim(),
          keywords,
        }),
      });
      setNewName("");
      setNewDesc("");
      setNewEnKeywords("");
      setNewDvKeywords("");
      await refreshAll();
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddKeyword = async (topicId: string) => {
    if (!kwTerm.trim()) return;
    await fetch("/api/topics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_keyword",
        topicId,
        term: kwTerm.trim(),
        language: kwLang,
        aliases: kwAliases
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
      }),
    });
    setKwTerm("");
    setKwAliases("");
    setActiveTopicKwId(null);
    await refreshAll();
  };

  const handleToggleTopic = async (id: string, enabled: boolean) => {
    await fetch("/api/topics", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, enabled }),
    });
    await refreshAll();
  };

  const handleDeleteTopic = async (id: string) => {
    await fetch(`/api/topics?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await refreshAll();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#1c273d] pb-3 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-cyan-400">
            Bilingual Watchlists (English & Dhivehi Thaana)
          </div>
          <h1 className="mt-0.5 text-xl font-semibold text-slate-100">
            Topics & Keyword Monitoring
          </h1>
        </div>

        <div className="inline-flex rounded border border-[#22304d] bg-[#0d1320] p-0.5 text-xs">
          {(
            [
              ["all", `All (${topics.length})`],
              [
                "national",
                `National (${topics.filter((t) => t.scope === "national").length})`,
              ],
              [
                "international",
                `International (${
                  topics.filter((t) => t.scope === "international").length
                })`,
              ],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setScopeTab(val)}
              className={`rounded px-3 py-1 font-medium transition ${
                scopeTab === val
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Create Custom Monitoring Topic Form */}
      <form
        onSubmit={(e) => void handleCreateTopic(e)}
        className="rounded border border-[#1c273d] bg-[#0d1320] p-4 space-y-3"
      >
        <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
          <Plus className="h-3.5 w-3.5 text-blue-400" />
          Create Custom Monitoring Topic
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Topic title (e.g. Southern Seaplane Hubs)"
            className="rounded border border-[#22304d] bg-[#080c14] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            required
          />
          <select
            value={newScope}
            onChange={(e) => setNewScope(e.target.value as "national" | "international")}
            className="rounded border border-[#22304d] bg-[#080c14] px-3 py-1.5 text-xs text-slate-200"
          >
            <option value="national">Scope: National (Maldives)</option>
            <option value="international">Scope: International</option>
          </select>
          <input
            type="text"
            value={newEnKeywords}
            onChange={(e) => setNewEnKeywords(e.target.value)}
            placeholder="English keywords / island spellings (comma-separated)"
            className="rounded border border-[#22304d] bg-[#080c14] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />
          <input
            type="text"
            dir="rtl"
            value={newDvKeywords}
            onChange={(e) => setNewDvKeywords(e.target.value)}
            placeholder="ދިވެހި ކީވޯޑްތައް (comma-separated)"
            className="rounded border border-[#22304d] bg-[#080c14] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Brief editorial scope note..."
            className="flex-1 rounded border border-[#22304d] bg-[#080c14] px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded bg-blue-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {submitting ? "Adding..." : "Add Monitoring Topic"}
          </button>
        </div>
      </form>

      {/* Topics Grid */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {visibleTopics.map((topic) => (
          <div
            key={topic.id}
            className={`flex flex-col justify-between rounded border bg-[#0d1320] p-4 ${
              topic.enabled ? "border-[#1c273d]" : "border-[#161e2e] opacity-60"
            }`}
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Radar className="h-3.5 w-3.5 text-cyan-400" />
                    <h2 className="text-sm font-semibold text-slate-100">
                      {topic.name}
                    </h2>
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    {topic.scope} • {topic.matched_story_count} matched stories
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => void handleToggleTopic(topic.id, !topic.enabled)}
                    className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase border ${
                      topic.enabled
                        ? "border-emerald-700/60 bg-emerald-950/40 text-emerald-300"
                        : "border-slate-700 bg-slate-900 text-slate-400"
                    }`}
                  >
                    {topic.enabled ? "Active" : "Paused"}
                  </button>
                  <button
                    onClick={() => void handleDeleteTopic(topic.id)}
                    className="rounded p-1 text-slate-500 hover:text-rose-400"
                    title="Delete topic"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-400">
                {topic.description}
              </p>

              {/* Keywords */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {topic.keywords.map((kw) => (
                  <span
                    key={kw.id}
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] ${
                      kw.language === "dv"
                        ? "border-cyan-800/60 bg-cyan-950/30 text-cyan-200"
                        : "border-[#22304d] bg-[#101829] text-slate-300"
                    }`}
                    title={
                      kw.aliases.length > 0
                        ? `Alternate spellings: ${kw.aliases.join(", ")}`
                        : undefined
                    }
                  >
                    {kw.language === "dv" && <Languages className="h-2.5 w-2.5" />}
                    <span>{kw.term}</span>
                    {kw.aliases.length > 0 && (
                      <span className="font-mono text-[9px] text-slate-500">
                        +{kw.aliases.length}
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>

            {/* Inline Add Keyword Drawer */}
            <div className="mt-3 border-t border-[#162033] pt-2.5">
              {activeTopicKwId === topic.id ? (
                <div className="space-y-2">
                  <div className="flex gap-1.5">
                    <select
                      value={kwLang}
                      onChange={(e) => setKwLang(e.target.value as "en" | "dv")}
                      className="rounded border border-[#22304d] bg-[#080c14] px-2 py-1 text-[11px] text-slate-200"
                    >
                      <option value="en">EN</option>
                      <option value="dv">DV</option>
                    </select>
                    <input
                      type="text"
                      dir={kwLang === "dv" ? "rtl" : "ltr"}
                      value={kwTerm}
                      onChange={(e) => setKwTerm(e.target.value)}
                      placeholder={kwLang === "dv" ? "ދިވެހި ލަފުޒު" : "Keyword / Island"}
                      className="flex-1 rounded border border-[#22304d] bg-[#080c14] px-2 py-1 text-xs text-slate-100"
                    />
                  </div>
                  <input
                    type="text"
                    value={kwAliases}
                    onChange={(e) => setKwAliases(e.target.value)}
                    placeholder="Alternate spellings (comma-separated)"
                    className="w-full rounded border border-[#22304d] bg-[#080c14] px-2 py-1 text-[11px] text-slate-200"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveTopicKwId(null)}
                      className="rounded px-2 py-1 text-[11px] text-slate-400"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleAddKeyword(topic.id)}
                      className="rounded bg-blue-600 px-2.5 py-1 text-[11px] font-medium text-white"
                    >
                      Save Keyword
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTopicKwId(topic.id)}
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-blue-400 hover:underline"
                >
                  <Plus className="h-3 w-3" /> Add Keyword / Dhivehi Term
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
