import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { PreviewPick, PreviewSays, SectionAct } from "@shared/preview";
import { resolveHomePage, type Section, type SiteConfig } from "@shared/schema";
import { useLivePreview, type Shown } from "../lib/useLivePreview";
import { SiteRenderer } from "./SiteRenderer";
import "./live-sandbox.css";

type SectionPick = Extract<PreviewPick, { kind: "section" }>;

/** The section, column or words that were clicked, and the element that holds the words. */
function readClick(target: Element): { pick: PreviewPick | null; words: HTMLElement | null } {
  const piece = target.closest<HTMLElement>("[data-piece]")?.dataset.piece;
  if (piece === "header" || piece === "footer" || piece === "popup") return { pick: { kind: piece }, words: null };
  const section = target.closest<HTMLElement>("[data-section]");
  if (!section) return { pick: null, words: null };
  const inside = (selector: string) => {
    const found = target.closest<HTMLElement>(selector);
    return found && section.contains(found) ? found : null;
  };
  const words = inside("[data-field]");
  const part = inside("[data-part]")?.dataset.part;
  const field = words?.dataset.field ?? inside("[data-focus]")?.dataset.focus;
  return {
    pick: { kind: "section", id: section.dataset.section!, ...(part ? { part } : {}), ...(field ? { field } : {}) },
    words,
  };
}

/** Where a pick is on the page. */
function findPick(root: HTMLElement, pick: PreviewPick | null): { whole: HTMLElement | null; part: HTMLElement | null } {
  if (!pick) return { whole: null, part: null };
  if (pick.kind !== "section") return { whole: root.querySelector(`[data-piece="${pick.kind}"]`), part: null };
  const whole = root.querySelector<HTMLElement>(`[data-section="${CSS.escape(pick.id)}"]`);
  return { whole, part: pick.part && whole ? whole.querySelector(`[data-part="${CSS.escape(pick.part)}"]`) : null };
}

/** Scrolls this page to it. `scrollIntoView` would move the builder around the frame as well. */
function bring(at: HTMLElement, centre: boolean) {
  const { top, height } = at.getBoundingClientRect();
  const header = document.querySelector<HTMLElement>('[data-piece="header"]')?.offsetHeight ?? 0;
  window.scrollTo({ top: window.scrollY + top - (centre ? (window.innerHeight - height) / 2 : header) });
}

function caretAt(x: number, y: number) {
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  const at = doc.caretPositionFromPoint?.(x, y);
  const range = at ? document.createRange() : doc.caretRangeFromPoint?.(x, y);
  if (!range) return;
  if (at) range.setStart(at.offsetNode, at.offset);
  range.collapse(true);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

/**
 * The sandbox as Front Desk's builder frames it. It shows the draft the builder sends, as it is
 * typed. Until the builder speaks, or when an older one never does, it shows the saved draft.
 */
export function LiveSandbox({
  ownerSlug,
  pageSlug,
  offeringId,
  saved,
  error,
}: {
  ownerSlug: string;
  pageSlug: string | undefined;
  offeringId: string | undefined;
  saved: SiteConfig | null;
  error: string | null;
}) {
  const { shown, say, hold, release } = useLivePreview();
  const basePath = `/sandbox/${ownerSlug}`;

  if (shown) return <Following shown={shown} basePath={basePath} say={say} hold={hold} release={release} />;
  if (saved) return <SiteRenderer site={saved} mode="sandbox" pageSlug={pageSlug} offeringId={offeringId} basePath={basePath} />;
  return <p className="p-6 text-sm text-[#6b655c]">{error ?? "Loading draft…"}</p>;
}

function Following({
  shown,
  basePath,
  say,
  hold,
  release,
}: {
  shown: Shown;
  basePath: string;
  say: (says: PreviewSays) => void;
  hold: () => void;
  release: () => void;
}) {
  const { site, page, mode, pick, names, scale, seek } = shown;
  const root = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState<string | null>(null);
  const [offering, setOffering] = useState<string | undefined>();
  const [jump, setJump] = useState({ page: "", to: "" });
  const byTouch = useRef(false);
  const editing = mode === "edit";

  useEffect(() => {
    setOffering(undefined);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [page, mode]);

  // Bring what was picked in the builder into view.
  const sought = useRef(0);
  useEffect(() => {
    if (!root.current || seek === sought.current) return;
    sought.current = seek;
    const { whole, part } = findPick(root.current, pick);
    const at = part ?? whole;
    if (!at || at.dataset.piece === "header") window.scrollTo({ top: 0 });
    else bring(at, at.offsetHeight < window.innerHeight * 0.8);
  }, [seek, pick]);

  useEffect(() => {
    if (!jump.to || jump.page !== page) return;
    const at = document.getElementById(jump.to);
    if (at) bring(at, false);
    setJump({ page: "", to: "" });
  }, [jump, page]);

  /** Lets the owner type in the page. Every letter goes to the builder, which owns the draft. */
  const type = useCallback(
    (el: HTMLElement, where: SectionPick, point: { x: number; y: number }) => {
      if (el.isContentEditable) return;
      const drawn = el.textContent ?? "";
      const field = el.dataset.field!;
      const index = el.dataset.index === undefined ? {} : { index: Number(el.dataset.index) };
      const send = (value: string) => say({ type: "words", pick: where, field, ...index, value });
      hold();
      el.contentEditable = "plaintext-only";
      if (!el.isContentEditable) el.contentEditable = "true";
      el.focus({ preventScroll: true });
      caretAt(point.x, point.y);

      const onInput = () => send((el.textContent ?? "").replace(/\s*\n\s*/g, " "));
      const onKey = (event: KeyboardEvent) => {
        event.stopPropagation();
        if (event.key === "Escape") {
          send(drawn);
          el.blur();
        } else if (event.key === "Enter" && !event.isComposing) {
          event.preventDefault();
          el.blur();
        }
      };
      const onPaste = (event: ClipboardEvent) => {
        event.preventDefault();
        document.execCommand("insertText", false, (event.clipboardData?.getData("text/plain") ?? "").replace(/\s+/g, " "));
      };
      const onBlur = () => {
        el.removeEventListener("input", onInput);
        el.removeEventListener("keydown", onKey);
        el.removeEventListener("paste", onPaste);
        el.removeEventListener("blur", onBlur);
        el.removeAttribute("contenteditable");
        // Back to what React drew, so it can find its way, then straight on to the newest draft.
        el.textContent = drawn;
        flushSync(release);
      };
      el.addEventListener("input", onInput);
      el.addEventListener("keydown", onKey);
      el.addEventListener("paste", onPaste);
      el.addEventListener("blur", onBlur);
    },
    [hold, release, say],
  );

  function onEditClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (target.isContentEditable || target.closest(".nxp-first")) return;
    event.preventDefault();
    event.stopPropagation();
    const { pick: next, words } = readClick(target);
    const already = next?.kind === "section" && pick?.kind === "section" && next.id === pick.id;
    // On a phone the first tap only selects, so the keyboard does not jump up while looking around.
    const typing = Boolean(words) && (already || !byTouch.current);
    say({ type: "pick", pick: next, typing });
    if (typing && words && next?.kind === "section") type(words, next, { x: event.clientX, y: event.clientY });
  }

  /** The page works as it does for a visitor, but the builder stays in charge of which page is shown. */
  function onLookClick(event: MouseEvent) {
    const link = (event.target as Element).closest("a");
    const href = link?.getAttribute("href");
    if (!href || /^(mailto|tel):/i.test(href)) return;
    event.preventDefault();
    const url = new URL(href, window.location.href);
    const inSite = url.origin === window.location.origin && (url.pathname === basePath || url.pathname.startsWith(`${basePath}/`));
    if (!inSite) {
      if (/^https?:$/.test(url.protocol)) window.open(url.href, "_blank", "noopener,noreferrer");
      return;
    }
    const [first, second] = url.pathname.slice(basePath.length + 1).split("/");
    if (first === "offerings" && second) {
      setOffering(decodeURIComponent(second));
      window.scrollTo({ top: 0 });
      return;
    }
    setOffering(undefined);
    // The contact form reads the chosen offering from the address.
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    const slug = first || resolveHomePage(site).slug;
    if (slug !== page) say({ type: "page", slug });
    setJump({ page: slug, to: url.hash.slice(1) });
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (event.key === "Escape") say({ type: "key", key: "escape" });
      if (!(event.metaKey || event.ctrlKey) || (key !== "z" && key !== "y")) return;
      if (/^(INPUT|TEXTAREA)$/.test((event.target as Element).tagName)) return;
      event.preventDefault();
      say({ type: "key", key: key === "y" || event.shiftKey ? "redo" : "undo" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [say]);

  const act = (id: string, what: SectionAct) => say({ type: "act", id, act: what });
  const sections = (site.pages.find((item) => item.slug === page) ?? resolveHomePage(site)).sections;
  const standIn = (section: Section, why: "hidden" | "empty") => (
    <div key={section.id} data-section={section.id} className="nxp-hidden">
      {names[section.id] ?? "This section"} {why === "hidden" ? "is hidden. Visitors do not see it." : "has nothing in it yet."}
    </div>
  );

  return (
    <div className="nxp" data-nxp={mode} data-tight={window.innerWidth * scale < 860 || undefined} style={{ "--nxp-unscale": 1 / Math.min(1, Math.max(0.2, scale)) } as React.CSSProperties}>
      <div
        ref={root}
        inert={mode === "picture"}
        onPointerDownCapture={(event) => {
          byTouch.current = event.pointerType === "touch";
        }}
        onMouseDownCapture={(event) => {
          const target = event.target as HTMLElement;
          // Below, some clicks are kept from moving the focus, so end the typing here.
          const writing = document.activeElement as HTMLElement | null;
          if (writing?.isContentEditable && !writing.contains(target)) writing.blur();
          // A click on the form's boxes selects the section. It is not for filling in here.
          if (editing && !target.isContentEditable && target.closest("input, textarea, button, a")) event.preventDefault();
        }}
        onClickCapture={editing ? onEditClick : mode === "look" ? onLookClick : undefined}
        onSubmitCapture={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
        onPointerOver={(event) => {
          if (!editing || event.pointerType === "touch") return;
          setOver((event.target as Element).closest<HTMLElement>("[data-section]")?.dataset.section ?? null);
        }}
        onPointerLeave={() => setOver(null)}
      >
        <SiteRenderer
          site={site}
          mode="builder"
          pageSlug={page}
          offeringId={mode === "look" ? offering : undefined}
          basePath={basePath}
          builder={{
            frame: mode === "look" ? "page" : mode,
            popupPinned: pick?.kind === "popup",
            standIn,
            empty: (
              <button type="button" className="nxp-first" onClick={() => act("", "below")}>
                <Icon d="M12 5v14M5 12h14" /> Add the first section
              </button>
            ),
          }}
        />
      </div>
      {editing ? (
        <EditMarks root={root} shown={shown} over={over}>
          {pick?.kind === "section" ? (
            <SectionTools
              id={pick.id}
              name={names[pick.id] ?? "Section"}
              index={sections.findIndex((item) => item.id === pick.id)}
              count={sections.length}
              hidden={sections.find((item) => item.id === pick.id)?.hidden === true}
              act={act}
            />
          ) : null}
        </EditMarks>
      ) : null}
    </div>
  );
}

type Box = { top: number; left: number; width: number; height: number };

const boxOf = (el: HTMLElement | null): Box | null => {
  if (!el) return null;
  const at = el.getBoundingClientRect();
  return { top: at.top + window.scrollY, left: at.left + window.scrollX, width: at.width, height: at.height };
};
const sameBox = (a: Box | null, b: Box | null) =>
  a === b || (a && b ? a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height : false);

/** Lines around the picked thing and the one under the mouse, laid over the page and scrolling with it. */
function EditMarks({
  root,
  shown,
  over,
  children,
}: {
  root: React.RefObject<HTMLDivElement | null>;
  shown: Shown;
  over: string | null;
  children: ReactNode;
}) {
  const [boxes, setBoxes] = useState<{ picked: Box | null; part: Box | null; over: Box | null }>({ picked: null, part: null, over: null });
  const { pick, names } = shown;

  const measure = useCallback(() => {
    if (!root.current) return;
    const found = findPick(root.current, pick?.kind === "popup" ? null : pick);
    const overIt = over && !(pick?.kind === "section" && pick.id === over) ? findPick(root.current, { kind: "section", id: over }).whole : null;
    const next = { picked: boxOf(found.whole), part: boxOf(found.part), over: boxOf(overIt) };
    setBoxes((now) => (sameBox(now.picked, next.picked) && sameBox(now.part, next.part) && sameBox(now.over, next.over) ? now : next));
  }, [root, pick, over]);

  useLayoutEffect(measure);
  useEffect(() => {
    if (!root.current) return;
    const watch = new ResizeObserver(measure);
    watch.observe(root.current);
    // The header stays at the top while the page scrolls under it.
    if (pick?.kind === "header") window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      watch.disconnect();
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [measure, root, pick?.kind]);

  return (
    <>
      {boxes.over && over ? (
        <div className="nxp-box nxp-over" style={boxes.over}>
          <span>{names[over] ?? "Section"}</span>
        </div>
      ) : null}
      {boxes.picked ? (
        <div className="nxp-box nxp-picked" style={boxes.picked}>
          {children}
        </div>
      ) : null}
      {boxes.part ? <div className="nxp-box nxp-part" style={boxes.part} /> : null}
    </>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

function SectionTools({
  id,
  name,
  index,
  count,
  hidden,
  act,
}: {
  id: string;
  name: string;
  index: number;
  count: number;
  hidden: boolean;
  act: (id: string, what: SectionAct) => void;
}) {
  if (index < 0) return null;
  const tools: [SectionAct, string, string, boolean?][] = [
    ["up", "Move up", "M12 19V5M6 11l6-6 6 6", index === 0],
    ["down", "Move down", "M12 5v14M6 13l6 6 6-6", index === count - 1],
    ["hide", hidden ? "Show" : "Hide", hidden ? "M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-3 3.7M6.6 6.6C3.9 8.4 2.5 12 2.5 12S6 19 12 19a9.6 9.6 0 0 0 4.3-1" : "M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7ZM12 9.2a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6Z"],
    ["copy", "Duplicate", "M9 9h10v10H9zM15 9V5H5v10h4"],
    ["delete", "Delete", "M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10.5 10.5v5.5M13.5 10.5v5.5"],
  ];
  return (
    <>
      <div className="nxp-stick">
        <div className="nxp-tools" role="toolbar" aria-label={name}>
          <strong>{name}</strong>
          {tools.map(([what, label, d, off]) => (
            <button key={what} type="button" aria-label={`${label}: ${name}`} title={label} disabled={off} onClick={() => act(id, what)}>
              <Icon d={d} />
            </button>
          ))}
        </div>
      </div>
      <button type="button" className="nxp-add nxp-above" aria-label="Add a section above" title="Add a section above" onClick={() => act(id, "above")}>
        <Icon d="M12 5v14M5 12h14" />
      </button>
      <button type="button" className="nxp-add nxp-below" aria-label="Add a section below" title="Add a section below" onClick={() => act(id, "below")}>
        <Icon d="M12 5v14M5 12h14" />
      </button>
    </>
  );
}
