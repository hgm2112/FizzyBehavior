"use client";

import { useEffect, useRef, useState } from "react";
import { formatDay, formatTime, isHomeLocation, popDisplayName } from "@/lib/utils";
import { getFlavorColor } from "@/lib/flavor-colors";
import { PopTypeSticker } from "@/components/collection/pop-type-sticker";
import type { PopComment, PopLog } from "@/lib/types";
import { popTempEmoji } from "@/lib/types";
import { EditPopModal } from "@/components/pop-log/edit-pop-modal";
import { createClient } from "@/lib/supabase/client";

const COMMENT_PREFS_KEY = "fizzy-comment-prefs-v1";

type CommentPref = { mode: "open" | "collapsed"; seenCount: number };

function readCommentPrefs(): Record<string, unknown> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(COMMENT_PREFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as Record<string, unknown>;
  } catch {
    return {};
  }
}

function getCommentPref(popId: string): CommentPref | null {
  const pref = readCommentPrefs()[popId] as Record<string, unknown> | undefined;
  if (!pref || typeof pref !== "object") return null;
  if ((pref.mode === "open" || pref.mode === "collapsed") && typeof pref.seenCount === "number") {
    return { mode: pref.mode, seenCount: pref.seenCount };
  }
  // legacy shape from earlier version
  if (typeof pref.collapsed === "boolean" && typeof pref.seenCount === "number") {
    return { mode: pref.collapsed ? "collapsed" : "open", seenCount: pref.seenCount };
  }
  return null;
}

function setCommentPref(popId: string, pref: CommentPref) {
  if (typeof window === "undefined") return;
  try {
    const prefs = readCommentPrefs();
    prefs[popId] = pref;
    window.localStorage.setItem(COMMENT_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

function clearCommentPref(popId: string) {
  if (typeof window === "undefined") return;
  try {
    const prefs = readCommentPrefs();
    if (!(popId in prefs)) return;
    delete prefs[popId];
    window.localStorage.setItem(COMMENT_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

function formatCommentTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const diffMs = Math.max(0, now.getTime() - d.getTime());
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;

  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(d, yesterday)) return "yesterday";

  return d
    .toLocaleDateString("en-US", { month: "short", day: "numeric" })
    .toLowerCase()
    .replace(",", "");
}

function Pill({ emoji, label, value }: { emoji: string; label: string; value: number }) {
  return (
    <span className="whitespace-nowrap rounded-full bg-pink-soft px-1.5 py-0.5 text-[10px] font-bold text-pink-dark sm:px-2 sm:py-1 sm:text-[11px]">
      <span className="sm:hidden">{emoji} {value}</span>
      <span className="hidden sm:inline">{emoji} {label} {value}/10</span>
    </span>
  );
}

export function PopCard({
  pop,
  showOwner,
  canDelete,
  compact,
  mediaStyle = "default",
  currentUserId,
  socialEnabled = false,
}: {
  pop: PopLog;
  showOwner?: boolean;
  canDelete?: boolean;
  compact?: boolean;
  mediaStyle?: "default" | "sticker";
  currentUserId?: string;
  socialEnabled?: boolean;
}) {
  const owner = pop.profiles?.display_name ?? "Someone";
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const name = popDisplayName(pop.flavor, pop.edition);
  const canColor = getFlavorColor(pop.flavor);
  const tempEmoji = popTempEmoji(pop.temp);

  const [likedByMe, setLikedByMe] = useState(
    !!currentUserId && (pop.pop_likes ?? []).some((l) => l.user_id === currentUserId),
  );
  const [likeCount, setLikeCount] = useState((pop.pop_likes ?? []).length);
  const [comments, setComments] = useState<PopComment[]>(
    [...(pop.pop_comments ?? [])].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    ),
  );
  const [commentText, setCommentText] = useState("");
  const [likePending, setLikePending] = useState(false);
  const [commentPending, setCommentPending] = useState(false);

  const isOwn = !!currentUserId && pop.user_id === currentUserId;
  const canLike = socialEnabled && !!currentUserId && !isOwn;
  const showSocial = socialEnabled && !!currentUserId;
  const [commentsOpen, setCommentsOpen] = useState(showSocial && comments.length > 0);

  useEffect(() => {
    if (!showSocial) return;
    const pref = getCommentPref(pop.id);
    if (!pref) return;
    if (pref.mode === "collapsed") {
      // collapsed before: auto-open if this pop got new comments since then
      if (comments.length > pref.seenCount) {
        clearCommentPref(pop.id);
        return;
      }
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate per-post preference after mount to avoid mismatch
      setCommentsOpen(false);
      return;
    }
    if (comments.length === 0) {
      // user explicitly opened a no-comments pop before
      setCommentsOpen(true);
    }
  }, [showSocial, pop.id, comments.length]);

  const lastLikesRef = useRef(pop.pop_likes);
  const lastCommentsRef = useRef(pop.pop_comments);

  useEffect(() => {
    if (likePending) return;
    if (lastLikesRef.current === pop.pop_likes) return;
    lastLikesRef.current = pop.pop_likes;
    setLikedByMe(!!currentUserId && (pop.pop_likes ?? []).some((l) => l.user_id === currentUserId));
    setLikeCount((pop.pop_likes ?? []).length);
  }, [pop.pop_likes, currentUserId, likePending]);

  useEffect(() => {
    if (commentPending) return;
    if (lastCommentsRef.current === pop.pop_comments) return;
    lastCommentsRef.current = pop.pop_comments;
    setComments(
      [...(pop.pop_comments ?? [])].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      ),
    );
  }, [pop.pop_comments, commentPending]);

  function toggleComments() {
    setCommentsOpen((v) => {
      const next = !v;
      const defaultOpen = showSocial && comments.length > 0;
      if (next === defaultOpen) {
        clearCommentPref(pop.id);
      } else {
        setCommentPref(pop.id, { mode: next ? "open" : "collapsed", seenCount: comments.length });
      }
      return next;
    });
  }

  async function toggleLike() {
    if (!canLike || likePending) return;
    const nextLiked = !likedByMe;
    setLikedByMe(nextLiked);
    setLikeCount((c) => c + (nextLiked ? 1 : -1));
    setLikePending(true);
    try {
      const supabase = createClient();
      if (nextLiked) {
        const { error } = await supabase.from("pop_likes").insert({ user_id: currentUserId, pop_id: pop.id });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("pop_likes")
          .delete()
          .eq("user_id", currentUserId)
          .eq("pop_id", pop.id);
        if (error) throw error;
      }
    } catch {
      // rollback
      setLikedByMe(!nextLiked);
      setLikeCount((c) => c + (nextLiked ? -1 : 1));
    } finally {
      setLikePending(false);
    }
  }

  async function submitComment() {
    const text = commentText.trim();
    if (!text || !currentUserId || commentPending) return;
    setCommentPending(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("pop_comments")
        .insert({ user_id: currentUserId, pop_id: pop.id, text })
        .select("id, user_id, pop_id, text, created_at, profiles(display_name)")
        .single();
      if (error) throw error;
      if (data) {
        setComments((prev) => [...prev, data as unknown as PopComment]);
        setCommentText("");
        clearCommentPref(pop.id);
        setCommentsOpen(true);
      }
    } finally {
      setCommentPending(false);
    }
  }

  if (compact) {
    return (
      <article className="rounded-2xl border border-card-border bg-card px-4 py-3 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            {showOwner && (
              <p className="text-[11px] font-bold uppercase tracking-wide text-pink-dark">
                {owner}
              </p>
            )}
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h3 className="truncate text-sm font-extrabold text-foreground">{name}</h3>
              <p className="text-[11px] text-muted">
                {pop.type}
                {pop.location && !isHomeLocation(pop.location) ? ` · ${pop.location.toLowerCase()}` : ""}
                {!(pop.location && !isHomeLocation(pop.location)) ? ` · ${formatDay(pop.drank_at)} · ${formatTime(pop.drank_at)}` : ""}
              </p>
            </div>
            {pop.location && !isHomeLocation(pop.location) && (
              <p className="text-[11px] text-muted">
                {formatDay(pop.drank_at)} · {formatTime(pop.drank_at)}
              </p>
            )}

            <div className="mt-2 flex flex-nowrap gap-1 overflow-hidden sm:gap-1.5">
              <Pill emoji="✨" label="crispy" value={pop.crispy} />
              <Pill emoji="🍭" label="syrup" value={pop.syrup} />
              <Pill emoji="💥" label="hit" value={pop.hit} />
              {tempEmoji && (
                <span className="whitespace-nowrap rounded-full bg-pink-soft px-1.5 py-0.5 text-[10px] font-bold text-pink-dark sm:px-2 sm:py-1 sm:text-[11px]">
                  {tempEmoji}
                </span>
              )}
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-center gap-1">
            {showSocial && (
              <>
                <button
                  type="button"
                  onClick={toggleLike}
                  disabled={!canLike || likePending}
                  className={`flex w-full items-center justify-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-bold transition ${
                    likedByMe ? "text-pink-dark" : "text-muted"
                  } ${canLike ? "hover:bg-pink-soft/60" : "cursor-default opacity-90"}`}
                  aria-label={isOwn ? "likes on your pop" : likedByMe ? "unlike this pop" : "like this pop"}
                  title={isOwn ? "likes" : likedByMe ? "unlike" : "like"}
                >
                  <span className="text-sm leading-none">{likedByMe ? "💗" : "🤍"}</span>
                  <span>{likeCount}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleComments}
                  className="flex w-full items-center justify-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-bold text-muted transition hover:bg-pink-soft/60"
                  aria-label={commentsOpen ? "hide comments" : "show comments"}
                  title="comments"
                >
                  <span className="text-sm leading-none">💬</span>
                  <span>{comments.length}</span>
                </button>
                {pop.notes?.trim() ? (
                  <button
                    type="button"
                    onClick={() => setNoteOpen((v) => !v)}
                    className="flex w-full items-center justify-center rounded-full px-1.5 py-0.5 text-[13px] transition hover:bg-pink-soft/60"
                    aria-label={noteOpen ? "hide note" : "show note"}
                    title="note"
                  >
                    📝
                  </button>
                ) : (
                  <div className="h-4" aria-hidden="true" />
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => setEditOpen(true)}
                    className="flex w-full items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold text-muted hover:bg-pink-soft/60 hover:text-pink-dark"
                    aria-label="edit pop"
                  >
                    edit
                  </button>
                )}
              </>
            )}
            {!showSocial && canDelete && (
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="flex w-full items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold text-muted hover:bg-pink-soft/60 hover:text-pink-dark"
                aria-label="edit pop"
              >
                edit
              </button>
            )}
          </div>
        </div>

        {showSocial && commentsOpen && (
          <div className="mt-3 rounded-2xl border border-card-border/70 bg-pink-soft/25 px-3 py-2">
            {comments.length > 0 && (
              <div className="mb-2 flex flex-col gap-1.5">
                {comments.map((c) => (
                  <div key={c.id} className="rounded-xl bg-white/80 px-2.5 py-1.5 text-[11px] text-foreground">
                    <p>
                      <span className="font-bold text-pink-dark">
                        {(c.profiles?.display_name ?? "someone").toLowerCase()}
                      </span>
                      <span className="text-[10px] text-muted/70"> · {formatCommentTime(c.created_at)}: </span>
                      <span>{c.text}</span>
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void submitComment();
                  }
                }}
                placeholder="say something nice..."
                className="min-w-0 flex-1 rounded-full border border-card-border bg-white px-3 py-1.5 text-[11px] text-foreground outline-none placeholder:text-muted/70 focus:border-pink"
                maxLength={280}
              />
              <button
                type="button"
                onClick={() => void submitComment()}
                disabled={commentPending || commentText.trim().length === 0}
                className="rounded-full bg-pink px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-50"
              >
                {commentPending ? "..." : "send"}
              </button>
            </div>
          </div>
        )}
        {noteOpen && pop.notes?.trim() && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={() => setNoteOpen(false)} role="dialog" aria-label="pop note">
            <div className="w-full max-w-sm rounded-3xl border border-card-border bg-white px-5 py-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-extrabold text-foreground">📝 note</p>
                <button type="button" onClick={() => setNoteOpen(false)} className="rounded-full px-2 py-1 text-xs font-bold text-muted hover:bg-pink-soft/60" aria-label="close note">✕</button>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm text-foreground">{pop.notes}</p>
            </div>
          </div>
        )}
        {editOpen && <EditPopModal pop={pop} onClose={() => setEditOpen(false)} onSaved={() => {}} />}
      </article>
    );
  }

  return (
    <article className="rounded-3xl border border-card-border bg-card px-4 py-3 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 gap-4">
          {mediaStyle === "sticker" ? (
            pop.image_url ? (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-pink-soft bg-pink-soft shadow-sm transition hover:scale-[1.02]"
                aria-label={`open ${name} photo`}
                title="tap to enlarge"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={pop.image_url}
                  alt={`${name} pop`}
                  className="h-full w-full object-cover"
                />
              </button>
            ) : (
              <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-card-border bg-pink-soft/40 p-2">
                <PopTypeSticker type={pop.type} color={canColor} className="h-full w-auto drop-shadow-sm" title={name} />
              </div>
            )
          ) : pop.image_url ? (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-card-border bg-pink-soft transition hover:scale-[1.02]"
              aria-label={`open ${name} photo`}
              title="tap to enlarge"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pop.image_url}
                alt={`${name} pop`}
                className="h-full w-full object-cover"
              />
            </button>
          ) : (
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-card-border bg-pink-soft/40 p-2">
              <PopTypeSticker type={pop.type} color={canColor} className="h-full w-auto drop-shadow-sm" title={name} />
            </div>
          )}

          <div className="min-w-0 flex-1">
            {showOwner && (
              <p className="text-[11px] font-bold uppercase tracking-wide text-pink-dark">
                {owner}
              </p>
            )}
            <h3 className="truncate text-base font-extrabold text-foreground">
              {name}
            </h3>
            {pop.location && !isHomeLocation(pop.location) ? (
              <div className="text-xs text-muted">
                <p>{pop.type} · {pop.location.toLowerCase()}</p>
                <p>{formatDay(pop.drank_at)} · {formatTime(pop.drank_at)}</p>
              </div>
            ) : (
              <p className="text-xs text-muted">
                {pop.type} · {formatDay(pop.drank_at)} · {formatTime(pop.drank_at)}
              </p>
            )}

            <div className="mt-2 flex flex-nowrap gap-1 overflow-hidden sm:gap-1.5">
              <Pill emoji="✨" label="crispy" value={pop.crispy} />
              <Pill emoji="🍭" label="syrup" value={pop.syrup} />
              <Pill emoji="💥" label="hit" value={pop.hit} />
              {tempEmoji && (
                <span className="whitespace-nowrap rounded-full bg-pink-soft px-1.5 py-0.5 text-[10px] font-bold text-pink-dark sm:px-2 sm:py-1 sm:text-[11px]">
                  {tempEmoji}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-center gap-1">
          {showSocial && (
            <>
              <button
                type="button"
                onClick={toggleLike}
                disabled={!canLike || likePending}
                className={`flex w-full items-center justify-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-bold transition ${
                  likedByMe ? "text-pink-dark" : "text-muted"
                } ${canLike ? "hover:bg-pink-soft/60" : "cursor-default opacity-90"}`}
                aria-label={isOwn ? "likes on your pop" : likedByMe ? "unlike this pop" : "like this pop"}
                title={isOwn ? "likes" : likedByMe ? "unlike" : "like"}
              >
                <span className="text-sm leading-none">{likedByMe ? "💗" : "🤍"}</span>
                <span>{likeCount}</span>
              </button>
              <button
                type="button"
                onClick={toggleComments}
                className="flex w-full items-center justify-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-bold text-muted transition hover:bg-pink-soft/60"
                aria-label={commentsOpen ? "hide comments" : "show comments"}
                title="comments"
              >
                <span className="text-sm leading-none">💬</span>
                <span>{comments.length}</span>
              </button>
              {pop.notes?.trim() ? (
                <button
                  type="button"
                  onClick={() => setNoteOpen((v) => !v)}
                  className="flex w-full items-center justify-center rounded-full px-1.5 py-0.5 text-[13px] transition hover:bg-pink-soft/60"
                  aria-label={noteOpen ? "hide note" : "show note"}
                  title="note"
                >
                  📝
                </button>
              ) : (
                <div className="h-4" aria-hidden="true" />
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  className="flex w-full items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold text-muted hover:bg-pink-soft/60 hover:text-pink-dark"
                  aria-label="edit pop"
                >
                  edit
                </button>
              )}
            </>
          )}
          {!showSocial && canDelete && (
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="flex w-full items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold text-muted hover:bg-pink-soft/60 hover:text-pink-dark"
              aria-label="edit pop"
            >
              edit
            </button>
          )}
        </div>
      </div>

      {showSocial && commentsOpen && (
        <div className="mt-3 rounded-2xl border border-card-border/70 bg-pink-soft/25 px-3 py-2">
          {comments.length > 0 && (
            <div className="mb-2 flex flex-col gap-1.5">
              {comments.map((c) => (
                <div key={c.id} className="rounded-xl bg-white/80 px-2.5 py-1.5 text-[11px] text-foreground">
                  <p>
                    <span className="font-bold text-pink-dark">
                      {(c.profiles?.display_name ?? "someone").toLowerCase()}
                    </span>
                    <span className="text-[10px] text-muted/70"> · {formatCommentTime(c.created_at)}: </span>
                    <span>{c.text}</span>
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void submitComment();
                }
              }}
              placeholder="say something nice..."
              className="min-w-0 flex-1 rounded-full border border-card-border bg-white px-3 py-1.5 text-[11px] text-foreground outline-none placeholder:text-muted/70 focus:border-pink"
              maxLength={280}
            />
            <button
              type="button"
              onClick={() => void submitComment()}
              disabled={commentPending || commentText.trim().length === 0}
              className="rounded-full bg-pink px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-50"
            >
              {commentPending ? "..." : "send"}
            </button>
          </div>
        </div>
      )}

      {lightboxOpen && pop.image_url && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setLightboxOpen(false)}
          role="dialog"
          aria-label={`${name} photo`}
        >
          <div className="relative max-h-[85vh] w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="absolute -top-3 -right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-bold text-foreground shadow"
              aria-label="close photo"
            >
              ✕
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pop.image_url}
              alt={`${name} pop`}
              className="max-h-[85vh] w-full rounded-3xl border-4 border-white object-contain bg-white shadow-xl"
            />
          </div>
        </div>
      )}
      {noteOpen && pop.notes?.trim() && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={() => setNoteOpen(false)} role="dialog" aria-label="pop note">
          <div className="w-full max-w-sm rounded-3xl border border-card-border bg-white px-5 py-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-extrabold text-foreground">📝 note</p>
              <button type="button" onClick={() => setNoteOpen(false)} className="rounded-full px-2 py-1 text-xs font-bold text-muted hover:bg-pink-soft/60" aria-label="close note">✕</button>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm text-foreground">{pop.notes}</p>
          </div>
        </div>
      )}
      {editOpen && <EditPopModal pop={pop} onClose={() => setEditOpen(false)} onSaved={() => {}} />}
    </article>
  );
}
