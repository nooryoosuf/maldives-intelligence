"use client";

import React, { useMemo, useState } from "react";
import {
  BookmarkCheck,
  Copy,
  Download,
  ExternalLink,
  FolderKanban,
  NotebookPen,
  Tag,
  Trash2,
} from "lucide-react";
import { useIntelligence } from "@/context/IntelligenceContext";
import { formatMvtDateTime, VerificationBadge } from "@/components/ui/Badges";

export default function SavedResearchPage() {
  const {
    savedStories,
    stories,
    openStoryInvestigation,
    toggleBookmark,
    refreshAll,
  } = useIntelligence();

  const [selectedCollection, setSelectedCollection] = useState<string>("All");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [tagDrafts, setTagDrafts] = useState<Record<string, string>>({});
  const [collectionDrafts, setCollectionDrafts] = useState<Record<string, string>>({});
  const [copiedNotice, setCopiedNotice] = useState(false);

  const enriched = useMemo(() => {
    return savedStories
      .map((saved) => ({
        saved,
        story: stories.find((s) => s.id === saved.story_id) ?? null,
      }))
      .filter((x) => x.story !== null);
  }, [savedStories, stories]);

  const collections = useMemo(() => {
    const names = new Set<string>(["All"]);
    for (const item of savedStories) {
      names.add(item.collection_name || "General Desk");
    }
    return Array.from(names);
  }, [savedStories]);

  const visible = useMemo(() => {
    if (selectedCollection === "All") return enriched;
    return enriched.filter(
      (e) => (e.saved.collection_name || "General Desk") === selectedCollection
    );
  }, [enriched, selectedCollection]);

  const handleSaveNote = async (storyId: string) => {
    const content = noteDrafts[storyId]?.trim();
    if (!content) return;
    await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "note", storyId, content }),
    });
    setNoteDrafts((prev) => ({ ...prev, [storyId]: "" }));
    await refreshAll();
  };

  const handleUpdateMeta = async (
    storyId: string,
    collectionName?: string,
    newTag?: string,
    existingTags: string[] = []
  ) => {
    const tags = newTag?.trim()
      ? Array.from(new Set([...existingTags, newTag.trim()]))
      : existingTags;
    await fetch("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "meta",
        storyId,
        collectionName,
        tags,
      }),
    });
    if (newTag) {
      setTagDrafts((prev) => ({ ...prev, [storyId]: "" }));
    }
    await refreshAll();
  };

  const buildMarkdownExport = (): string => {
    const lines: string[] = [
      `# Maldives Intelligence — Journalist Research Export`,
      `Generated: ${new Date().toISOString()}`,
      `Collection Filter: ${selectedCollection}`,
      "",
    ];
    for (const { saved, story } of visible) {
      if (!story) continue;
      lines.push(`## ${story.headline}`);
      lines.push(
        `- **Collection:** ${saved.collection_name} | **Category:** ${story.category} | **Verification:** ${story.verification_status}`
      );
      lines.push(`- **Location:** ${story.location_name || "Maldives"}`);
      if (saved.tags.length > 0) {
        lines.push(`- **Tags:** ${saved.tags.join(", ")}`);
      }
      lines.push("", story.summary, "", "### Sources:");
      for (const t of story.timeline) {
        lines.push(`- [${t.source_name}](${t.url}) (${t.timestamp})`);
      }
      if (saved.notes.length > 0) {
        lines.push("", "### Journalist Research Notes:");
        for (const n of saved.notes) {
          lines.push(`- (${n.created_at}) ${n.content}`);
        }
      }
      lines.push("", "---", "");
    }
    return lines.join("\n");
  };

  const handleDownloadMarkdown = () => {
    const md = buildMarkdownExport();
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `maldives-intelligence-research-${new Date()
      .toISOString()
      .slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySummary = async () => {
    await navigator.clipboard.writeText(buildMarkdownExport());
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2200);
  };

  return (
    <div className="space-y-5">
      {/* Masthead */}
      <div className="flex flex-col justify-between gap-3 border-b border-line pb-3 sm:flex-row sm:items-end">
        <div>
          <div className="text-xs text-cyan-700 dark:text-cyan-300">
            Personal Newsroom Dossiers & Annotations
          </div>
          <h1 className="mt-0.5 text-xl font-medium text-ink">
            Saved Stories & Research
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => void handleCopySummary()}
            disabled={visible.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[13px] text-ink hover:border-blue-200 dark:border-blue-500/50 disabled:opacity-50"
          >
            <Copy className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-300" />
            {copiedNotice ? "Copied to Clipboard!" : "Copy Research Brief"}
          </button>
          <button
            onClick={handleDownloadMarkdown}
            disabled={visible.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-[13px] font-medium text-white hover:bg-blue-500 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export Markdown (.md)
          </button>
        </div>
      </div>

      {/* Collection Selector Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <FolderKanban className="h-4 w-4 text-blue-700 dark:text-blue-300" />
        {collections.map((col) => (
          <button
            key={col}
            onClick={() => setSelectedCollection(col)}
            className={`rounded-lg border px-3 py-1 text-[13px] font-medium transition ${
              selectedCollection === col
                ? "border-blue-200 dark:border-blue-500 bg-accent/10 text-accent"
                : "border-line bg-surface text-ink-2 hover:text-ink"
            }`}
          >
            {col}
          </button>
        ))}
      </div>

      {/* Saved Items */}
      {visible.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface p-12 text-center space-y-2">
          <BookmarkCheck className="mx-auto h-6 w-6 text-ink-3" />
          <div className="text-[15px] font-medium text-ink">
            No saved stories in this research collection
          </div>
          <p className="text-[13px] text-ink-2">
            Click the bookmark icon on any story in the Live Intelligence Feed or Investigation Drawer to organize research here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map(({ saved, story }) => {
            if (!story) return null;
            return (
              <div
                key={saved.id}
                className="rounded-lg border border-line bg-surface p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg border border-blue-200 dark:border-blue-700/50 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 text-xs text-blue-700 dark:text-blue-300">
                        {saved.collection_name}
                      </span>
                      <VerificationBadge status={story.verification_status} />
                      <span className="text-xs text-ink-2">
                        Saved {formatMvtDateTime(saved.saved_at)}
                      </span>
                    </div>
                    <button
                      onClick={() => openStoryInvestigation(story.id)}
                      className="text-left text-[17px] font-medium text-ink hover:text-blue-700 dark:hover:text-blue-300"
                    >
                      {story.headline}
                    </button>
                  </div>

                  <button
                    onClick={() => void toggleBookmark(story.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-[13px] text-ink-2 hover:border-rose-200 dark:border-rose-600/50 hover:text-rose-700 dark:hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>

                <p className="text-[13px] leading-relaxed text-ink-2">
                  {story.summary}
                </p>

                {/* Collection & Tags Organizer */}
                <div className="flex flex-wrap items-center gap-2 border-y border-line py-2.5 text-[13px]">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-ink-2">Collection:</span>
                    <input
                      type="text"
                      value={collectionDrafts[story.id] ?? saved.collection_name}
                      onChange={(e) =>
                        setCollectionDrafts((p) => ({
                          ...p,
                          [story.id]: e.target.value,
                        }))
                      }
                      onBlur={() => {
                        const nextCol = collectionDrafts[story.id]?.trim();
                        if (nextCol && nextCol !== saved.collection_name) {
                          void handleUpdateMeta(story.id, nextCol, undefined, saved.tags);
                        }
                      }}
                      className="w-40 rounded-lg border border-line bg-sunken px-2 py-1 text-[13px] text-ink"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5 text-ink-3" />
                    {saved.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-lg border border-line bg-raised px-2 py-0.5 text-xs text-cyan-700 dark:text-cyan-300"
                      >
                        #{tag}
                      </span>
                    ))}
                    <input
                      type="text"
                      value={tagDrafts[story.id] ?? ""}
                      onChange={(e) =>
                        setTagDrafts((p) => ({ ...p, [story.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void handleUpdateMeta(
                            story.id,
                            saved.collection_name,
                            tagDrafts[story.id],
                            saved.tags
                          );
                        }
                      }}
                      placeholder="+ Add tag & Enter"
                      className="w-32 rounded-lg border border-line bg-sunken px-2 py-1 text-xs text-ink"
                    />
                  </div>
                </div>

                {/* Linked Original Sources */}
                <div className="flex flex-wrap items-center gap-2 text-[13px]">
                  <span className="text-xs text-ink-3">
                    Original Sources:
                  </span>
                  {story.timeline.map((t, idx) => (
                    <a
                      key={`${t.url}-${idx}`}
                      href={t.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-raised px-2 py-0.5 text-xs text-blue-700 dark:text-blue-300 hover:border-blue-200 dark:border-blue-500/50"
                    >
                      {t.source_name} <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  ))}
                </div>

                {/* Research Notes */}
                <div className="rounded-lg border border-line bg-sunken p-3.5 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs text-ink-2">
                    <NotebookPen className="h-3.5 w-3.5 text-blue-700 dark:text-blue-300" />
                    Research Notes ({saved.notes.length})
                  </div>

                  {saved.notes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-lg border border-line bg-surface p-2.5 text-[13px] text-ink"
                    >
                      <p className="whitespace-pre-wrap">{n.content}</p>
                      <div className="mt-1 text-xs text-ink-3">
                        {n.author_label} • {formatMvtDateTime(n.created_at)}
                      </div>
                    </div>
                  ))}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={noteDrafts[story.id] ?? ""}
                      onChange={(e) =>
                        setNoteDrafts((p) => ({ ...p, [story.id]: e.target.value }))
                      }
                      placeholder="Add journalist research note, FOIA request, or source follow-up..."
                      className="flex-1 rounded-lg border border-line bg-sunken px-3 py-1.5 text-[13px] text-ink placeholder:text-ink-3 focus:border-blue-200 dark:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSaveNote(story.id)}
                      className="rounded-lg bg-blue-600 px-3 py-1.5 text-[13px] font-medium text-white hover:bg-blue-500"
                    >
                      Add Note
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
