import { useCallback, useEffect, useMemo, useState } from "react";
import type { Popup } from "@shared/schema";
import type { RenderMode, SiteContext } from "@themes/index";
import { SectionMedia } from "@themes/parts";
import { isExternalHref } from "@themes/link";

const STORAGE_PREFIX = "notio:popup:";

/**
 * Content hash of the popup, so editing the pop-up re-shows it to a visitor who
 * dismissed the previous version. That is the intended behaviour: a new offer
 * deserves a second look, a reloaded page does not.
 */
function popupKey(ownerSlug: string, popup: Popup): string {
  const seed = JSON.stringify([
    popup.title,
    popup.description,
    popup.media?.url ?? "",
    popup.button?.label ?? "",
    popup.button?.href ?? popup.button?.offeringId ?? popup.button?.pageSlug ?? "",
  ]);

  let hash = 5381;
  for (let index = 0; index < seed.length; index += 1) {
    hash = ((hash << 5) + hash + seed.charCodeAt(index)) | 0;
  }
  return `${STORAGE_PREFIX}${ownerSlug}:${Math.abs(hash).toString(36)}`;
}

function alreadySeen(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === "seen";
  } catch {
    // Private mode / storage disabled: treat as unseen rather than throwing.
    return false;
  }
}

function markSeen(key: string) {
  try {
    window.localStorage.setItem(key, "seen");
  } catch {
    // Ignore — the pop-up simply shows again next visit.
  }
}

export function SitePopup({
  popup,
  ownerSlug,
  mode,
  context,
  pinned = false,
}: {
  popup: Popup | undefined;
  ownerSlug: string;
  mode: RenderMode;
  context: SiteContext;
  /** Stays open while the owner works on it, also while it is switched off. */
  pinned?: boolean;
}) {
  const key = useMemo(() => (popup ? popupKey(ownerSlug, popup) : ""), [popup, ownerSlug]);
  const sandbox = mode !== "published";

  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!popup?.enabled) return;
    // The sandbox always shows the pop-up so the owner can check it; the live
    // site honours the once-per-visitor rule.
    if (!sandbox && popup.frequency === "once-per-visitor" && alreadySeen(key)) return;

    const delay = popup.trigger === "load" ? 0 : Math.max(0, popup.delaySeconds) * 1000;
    const timer = window.setTimeout(() => setOpen(true), delay);
    return () => window.clearTimeout(timer);
  }, [popup, key, sandbox]);

  const close = useCallback(() => {
    setOpen(false);
    if (!sandbox) markSeen(key);
  }, [key, sandbox]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!popup || !(pinned || (popup.enabled && open))) return null;

  const href = popup.button ? context.href(popup.button) : undefined;

  return (
    <div
      data-piece="popup"
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="site-popup-title"
      onClick={popup.dismissible ? close : undefined}
    >
      <div
        className="relative w-full max-w-md overflow-hidden shadow-2xl"
        style={{ background: "var(--c-bg)", borderRadius: "calc(var(--r-card) * 1.2)", color: "var(--c-text)" }}
        onClick={(event) => event.stopPropagation()}
      >
        {popup.dismissible ? (
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute top-3 right-3 z-10 grid h-8 w-8 place-items-center rounded-full text-sm"
            style={{ background: "color-mix(in srgb, var(--c-bg) 82%, transparent)", color: "var(--c-text)" }}
          >
            &times;
          </button>
        ) : null}

        {popup.media ? (
          <SectionMedia media={popup.media} eager className="h-52 w-full object-cover" />
        ) : null}

        <div className="space-y-3 p-6">
          {popup.title ? (
            <h2 id="site-popup-title" className="text-2xl font-semibold" style={{ fontFamily: "var(--f-heading)" }}>
              {popup.title}
            </h2>
          ) : null}
          {popup.description ? (
            <p className="text-sm leading-relaxed" style={{ color: "var(--c-muted)" }}>
              {popup.description}
            </p>
          ) : null}

          {popup.button && href ? (
            <a
              href={href}
              onClick={close}
              className="mt-2 flex w-full items-center justify-center px-6 py-3 text-sm font-semibold transition hover:opacity-90"
              style={{
                background: "var(--c-primary)",
                color: "var(--c-primary-text)",
                borderRadius: "var(--r-card)",
              }}
              {...(popup.button.newTab && isExternalHref(href) ? { target: "_blank", rel: "noreferrer noopener" } : {})}
            >
              {popup.button.label}
            </a>
          ) : null}
        </div>

        {mode === "sandbox" ? (
          <p
            className="border-t px-6 py-2 text-center text-[11px] uppercase tracking-wider"
            style={{ borderColor: "var(--c-border)", color: "var(--c-muted)" }}
          >
            Sandbox preview · shows on every reload
          </p>
        ) : null}
      </div>
    </div>
  );
}
