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
      <div className="flex flex-col justify-between gap-3 border-b border-line pb-3 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs text-cyan-700 dark:text-cyan-300">
            Bilingual Watchlists (English & Dhivehi Thaana)
          </div>
          <h1 className="mt-0.5 text-xl font-medium text-ink">
            Topics & Keyword Monitoring
          </h1>
        </div>

        <div className="inline-flex rounded-lg border border-line bg-surface p-0.5 text-[13px]">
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
              className={`rounded-lg px-3 py-1 font-medium transition ${
                scopeTab === val
                  ? "bg-blue-600 text-white"
                  : "text-ink-2 hover:text-ink"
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
        className="rounded-lg border border-line bg-surface p-4 space-y-3"
      >
        <div className="flex items-center gap-2 text-[13px] font-medium text-ink">
          <Plus className="h-3.5 w-3.5 text-blue-700 dark:text-blue-300" />
          Create Custom Monitoring Topic
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Topic title (e.g. Southern Seaplane Hubs)"
            className="rounded-lg border border-line bg-sunken px-3 py-1.5 text-[13px] text-ink placeholder:text-ink-3 focus:border-blue-200 dark:border-blue-500 focus:outline-none"
            required
          />
          <select
            value={newScope}
            onChange={(e) => setNewScope(e.target.value as "national" | "international")}
            className="rounded-lg border border-line bg-sunken px-3 py-1.5 text-[13px] text-ink"
          >
            <option value="national">Scope: National (Maldives)</option>
            <option value="international">Scope: International</option>
          </select>
          <input
            type="text"
            value={newEnKeywords}
            onChange={(e) => setNewEnKeywords(e.target.value)}
            placeholder="English keywords / island spellings (comma-separated)"
            className="rounded-lg border border-line bg-sunken px-3 py-1.5 text-[13px] text-ink placeholder:text-ink-3 focus:border-blue-200 dark:border-blue-500 focus:outline-none"
          />
          <input
            type="text"
            dir="rtl"
            value={newDvKeywords}
            onChange={(e) => setNewDvKeywords(e.target.value)}
            placeholder="ދިވެހި ކީވޯޑްތައް (comma-separated)"
            className="rounded-lg border border-line bg-sunken px-3 py-1.5 text-[13px] text-ink placeholder:text-ink-3 focus:border-blue-200 dark:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Brief editorial scope note..."
            className="flex-1 rounded-lg border border-line bg-sunken px-3 py-1.5 text-[13px] text-ink placeholder:text-ink-3 focus:border-blue-200 dark:border-blue-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-blue-600 px-4 py-1.5 text-[13px] font-medium text-white hover:bg-blue-500 disabled:opacity-50"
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
            className={`flex flex-col justify-between rounded-lg border bg-surface p-4 ${
              topic.enabled ? "border-line" : "border-line opacity-60"
            }`}
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Radar className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-300" />
                    <h2 className="text-[15px] font-medium text-ink">
                      {topic.name}
                    </h2>
                  </div>
                  <span className="text-xs text-ink-3">
                    {topic.scope} • {topic.matched_story_count} matched stories
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => void handleToggleTopic(topic.id, !topic.enabled)}
                    className={`rounded-lg px-2 py-0.5 text-xs border ${
                      topic.enabled
                        ? "border-emerald-200 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                        : "border-line bg-raised text-ink-2"
                    }`}
                  >
                    {topic.enabled ? "Active" : "Paused"}
                  </button>
                  <button
                    onClick={() => void handleDeleteTopic(topic.id)}
                    className="rounded-lg p-1 text-ink-3 hover:text-rose-700 dark:hover:text-rose-300"
                    title="Delete topic"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-[13px] leading-relaxed text-ink-2">
                {topic.description}
              </p>

              {/* Keywords */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {topic.keywords.map((kw) => (
                  <span
                    key={kw.id}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs ${
                      kw.language === "dv"
                        ? "border-cyan-200 dark:border-cyan-800/60 bg-cyan-50 dark:bg-cyan-950/30 text-cyan-700 dark:text-cyan-300"
                        : "border-line bg-raised text-ink-2"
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
                      <span className="text-xs text-ink-3">
                        +{kw.aliases.length}
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>

            {/* Inline Add Keyword Drawer */}
            <div className="mt-3 border-t border-line pt-2.5">
              {activeTopicKwId === topic.id ? (
                <div className="space-y-2">
                  <div className="flex gap-1.5">
                    <select
                      value={kwLang}
                      onChange={(e) => setKwLang(e.target.value as "en" | "dv")}
                      className="rounded-lg border border-line bg-sunken px-2 py-1 text-xs text-ink"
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
                      className="flex-1 rounded-lg border border-line bg-sunken px-2 py-1 text-[13px] text-ink"
                    />
                  </div>
                  <input
                    type="text"
                    value={kwAliases}
                    onChange={(e) => setKwAliases(e.target.value)}
                    placeholder="Alternate spellings (comma-separated)"
                    className="w-full rounded-lg border border-line bg-sunken px-2 py-1 text-xs text-ink"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveTopicKwId(null)}
                      className="rounded-lg px-2 py-1 text-xs text-ink-2"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleAddKeyword(topic.id)}
                      className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-medium text-white"
                    >
                      Save Keyword
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTopicKwId(topic.id)}
                  className="inline-flex items-center gap-1 text-xs text-blue-700 dark:text-blue-300 hover:underline"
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
