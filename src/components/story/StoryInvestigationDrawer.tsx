"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Building2,
  Clock,
  ExternalLink,
  GitBranch,
  Languages,
  MapPin,
  NotebookPen,
  Send,
  X,
} from "lucide-react";
import type { Article, Story } from "@/types/intelligence";
import { useIntelligence } from "@/context/IntelligenceContext";
import {
  formatMvtDateTime,
  OriginBadge,
  PriorityBadge,
  SourceKindBadge,
  VerificationBadge,
} from "@/components/ui/Badges";

export function StoryInvestigationDrawer() {
  const {
    activeStoryId,
    closeStoryInvestigation,
    savedStories,
    toggleBookmark,
    refreshAll,
  } = useIntelligence();

  const [bundle, setBundle] = useState<{ story: Story; articles: Article[] } | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [tgFeedback, setTgFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!activeStoryId) {
      setBundle(null);
      setTgFeedback(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch(`/api/stories/${encodeURIComponent(activeStoryId)}`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) setBundle(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeStoryId]);

  if (!activeStoryId) return null;

  const savedEntry = savedStories.find((s) => s.story_id === activeStoryId);
  const isSaved = Boolean(savedEntry);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim() || !activeStoryId) return;
    setSavingNote(true);
    try {
      await fetch("/api/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "note",
          storyId: activeStoryId,
          content: noteInput.trim(),
        }),
      });
      setNoteInput("");
      await refreshAll();
    } finally {
      setSavingNote(false);
    }
  };

  const handleDispatchTelegram = async () => {
    if (!activeStoryId) return;
    setTgFeedback("Sending alert...");
    const res = await fetch(`/api/stories/${encodeURIComponent(activeStoryId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "notify_telegram" }),
    });
    const data = await res.json();
    if (data.result?.sentCount > 0) {
      setTgFeedback(`Delivered to ${data.result.sentCount} Telegram chat(s).`);
    } else {
      setTgFeedback(
        data.result?.skippedReason ||
          "Configure TELEGRAM_BOT_TOKEN & chat_id in Settings to deliver."
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-[2px]">
      <div
        className="fixed inset-0"
        onClick={closeStoryInvestigation}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[#283756] bg-[#0b101c] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1c273d] bg-[#0e1525] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-widest text-cyan-400">
              Story Investigation Dossier
            </span>
            {bundle?.story && <OriginBadge origin={bundle.story.origin} />}
          </div>
          <div className="flex items-center gap-2">
            {bundle?.story && (
              <>
                <button
                  onClick={() => void toggleBookmark(bundle.story.id)}
                  className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium transition ${
                    isSaved
                      ? "border-blue-500/60 bg-blue-600/20 text-blue-200"
                      : "border-[#283756] bg-[#121a2b] text-slate-300 hover:bg-[#172136]"
                  }`}
                >
                  {isSaved ? (
                    <BookmarkCheck className="h-3.5 w-3.5 text-blue-400" />
                  ) : (
                    <Bookmark className="h-3.5 w-3.5" />
                  )}
                  {isSaved ? "Saved" : "Save"}
                </button>
                <button
                  onClick={() => void handleDispatchTelegram()}
                  className="inline-flex items-center gap-1.5 rounded border border-cyan-700/60 bg-cyan-950/40 px-2.5 py-1 text-xs font-medium text-cyan-200 hover:bg-cyan-900/50"
                >
                  <Send className="h-3.5 w-3.5" />
                  Push to Telegram
                </button>
              </>
            )}
            <button
              onClick={closeStoryInvestigation}
              className="rounded p-1 text-slate-400 hover:bg-[#172136] hover:text-white"
              aria-label="Close investigation panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {tgFeedback && (
          <div className="border-b border-cyan-800/50 bg-cyan-950/40 px-5 py-2 text-xs text-cyan-200">
            {tgFeedback}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {loading || !bundle ? (
            <div className="space-y-3 py-12 text-center font-mono text-xs text-slate-400">
              Loading multi-source intelligence dossier...
            </div>
          ) : (
            <>
              {/* Story Headline & Epistemic Banner */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <PriorityBadge priority={bundle.story.priority} />
                  <VerificationBadge status={bundle.story.verification_status} />
                  <span className="rounded border border-[#22304d] bg-[#121a2b] px-2 py-0.5 text-[11px] text-slate-300">
                    {bundle.story.category}
                  </span>
                  <span className="rounded border border-[#22304d] bg-[#121a2b] px-2 py-0.5 font-mono text-[10px] uppercase text-slate-400">
                    {bundle.story.scope}
                  </span>
                </div>

                <h2 className="text-lg font-semibold leading-snug text-slate-100">
                  {bundle.story.headline}
                </h2>

                {bundle.story.verification_status === "unverified" && (
                  <div className="flex items-start gap-2.5 rounded border border-amber-700/60 bg-amber-950/30 p-3 text-xs text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <div>
                      <strong className="font-semibold">Editorial Caution — Unverified Social Report:</strong>{" "}
                      This item originates from social/community discussion without independent newsroom or official agency corroboration. Do not cite as established fact.
                    </div>
                  </div>
                )}

                <p className="text-sm leading-relaxed text-slate-300">
                  {bundle.story.summary}
                </p>

                {/* Metadata Grid */}
                <div className="grid grid-cols-2 gap-2.5 rounded border border-[#1c273d] bg-[#0e1422] p-3 text-xs sm:grid-cols-4">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Location
                    </div>
                    <div className="mt-0.5 flex items-center gap-1 font-medium text-slate-200">
                      <MapPin className="h-3 w-3 text-cyan-400" />
                      {bundle.story.location_name || "Maldives"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Independent Sources
                    </div>
                    <div className="mt-0.5 font-mono font-semibold text-slate-200">
                      {bundle.story.independent_source_count} / {bundle.story.source_count} total
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      First Discovered
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-300">
                      {formatMvtDateTime(bundle.story.first_reported_at)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Last Updated
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-cyan-300">
                      {formatMvtDateTime(bundle.story.last_updated_at)}
                    </div>
                  </div>
                </div>

                {bundle.story.organizations.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <Building2 className="h-3.5 w-3.5 text-slate-500" />
                    {bundle.story.organizations.map((org) => (
                      <span
                        key={org}
                        className="rounded border border-[#1e2b45] bg-[#101829] px-2 py-0.5 text-[11px] text-slate-300"
                      >
                        {org}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Chronological Evolution Timeline */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 border-b border-[#1c273d] pb-1.5">
                  <GitBranch className="h-3.5 w-3.5 text-cyan-400" />
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
                    Developing Story Timeline ({bundle.story.timeline.length} Events)
                  </h3>
                </div>
                <ol className="relative ml-2 border-l border-[#283756] space-y-3 pl-4">
                  {bundle.story.timeline.map((step, i) => (
                    <li key={`${step.timestamp}-${i}`} className="relative">
                      <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border border-cyan-400 bg-[#0b101c]" />
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-mono text-cyan-300">
                          {formatMvtDateTime(step.timestamp)}
                        </span>
                        <SourceKindBadge kind={step.source_kind} />
                        <span className="font-medium text-slate-300">
                          {step.source_name}
                        </span>
                        {step.verification_delta && (
                          <VerificationBadge status={step.verification_delta} compact />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-300">{step.label}</p>
                      <a
                        href={step.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-blue-400 hover:underline"
                      >
                        Open source <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Multi-Source Comparison Cards */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#1c273d] pb-1.5">
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-blue-400" />
                    <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
                      Source Comparison & Original Text ({bundle.articles.length})
                    </h3>
                  </div>
                </div>

                <div className="space-y-3">
                  {bundle.articles.map((art) => (
                    <div
                      key={art.id}
                      className="rounded border border-[#1c273d] bg-[#0e1422] p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <SourceKindBadge kind={art.source_kind} />
                          <span className="text-xs font-semibold text-slate-200">
                            {art.source_name}
                          </span>
                          <VerificationBadge status={art.verification_status} compact />
                        </div>
                        <span className="font-mono text-[11px] text-slate-400">
                          {formatMvtDateTime(art.published_at)}
                        </span>
                      </div>

                      <div className="text-xs font-medium text-slate-100">
                        {art.ai_headline}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-400">
                        {art.ai_summary}
                      </p>

                      {art.language === "dv" && (
                        <div className="rounded border border-[#22304d] bg-[#0a0f1a] p-2.5 space-y-1.5">
                          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-cyan-400">
                            <Languages className="h-3 w-3" />
                            Original Dhivehi (Thaana) Preserved
                          </div>
                          <p
                            dir="rtl"
                            className="text-xs leading-relaxed text-slate-200"
                          >
                            {art.original_title} — {art.original_content}
                          </p>
                          {art.translated_content && (
                            <p className="border-t border-[#1c273d] pt-1.5 text-[11px] text-slate-300">
                              <span className="text-slate-500">Translation: </span>
                              {art.translated_content}
                            </p>
                          )}
                        </div>
                      )}

                      {art.language !== "dv" && art.original_content && (
                        <details className="text-[11px] text-slate-400">
                          <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-wider text-slate-500 hover:text-slate-300">
                            View Original Source Excerpt
                          </summary>
                          <p className="mt-1.5 rounded border border-[#1c273d] bg-[#0a0f1a] p-2.5 text-xs text-slate-300">
                            {art.original_content}
                          </p>
                        </details>
                      )}

                      <div className="pt-1">
                        <a
                          href={art.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-blue-400 hover:text-blue-300 hover:underline"
                        >
                          Original URL: {art.url.slice(0, 62)}
                          {art.url.length > 62 ? "..." : ""}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Journalist Research Notes */}
              <div className="space-y-3 border-t border-[#1c273d] pt-4">
                <div className="flex items-center gap-2">
                  <NotebookPen className="h-3.5 w-3.5 text-blue-400" />
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
                    Journalist Research Notes
                  </h3>
                </div>

                {savedEntry?.notes && savedEntry.notes.length > 0 && (
                  <div className="space-y-2">
                    {savedEntry.notes.map((n) => (
                      <div
                        key={n.id}
                        className="rounded border border-[#22304d] bg-[#101728] p-2.5 text-xs text-slate-200"
                      >
                        <p className="whitespace-pre-wrap">{n.content}</p>
                        <div className="mt-1 font-mono text-[10px] text-slate-500">
                          {n.author_label} • {formatMvtDateTime(n.created_at)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={(e) => void handleAddNote(e)} className="space-y-2">
                  <textarea
                    rows={2}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Add verification questions, contact leads, or background notes..."
                    className="w-full rounded border border-[#22304d] bg-[#0a0f1a] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={savingNote || !noteInput.trim()}
                    className="rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-50"
                  >
                    {savingNote ? "Saving Note..." : "Save Research Note"}
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
