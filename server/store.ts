import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { seedOwners, seedRead } from "../data/seed.js";

/**
 * Storage for owner draft/published snapshots.
 *
 * Two implementations, chosen at runtime:
 *  - `FsStore`     → local dev / any writable disk. Writes `data/owners/<slug>/*.json`.
 *  - `GitHubStore` → Vercel. Serverless disks are read-only, so the repo itself is
 *                    the database: reads and writes go through the GitHub Contents API.
 *                    Publish therefore lands immediately with no redeploy.
 *
 * Both write the exact same JSON shape, so a migration to Supabase only needs a
 * third class here — no changes to the renderer or the API handlers.
 */

export type SnapshotKind = "draft" | "published";

export interface SiteStore {
  readonly kind: "fs" | "github";
  listOwners(): Promise<string[]>;
  read(ownerSlug: string, kind: SnapshotKind): Promise<unknown | null>;
  write(ownerSlug: string, kind: SnapshotKind, value: unknown, message: string): Promise<void>;
}

export function snapshotPath(ownerSlug: string, kind: SnapshotKind) {
  return `data/owners/${ownerSlug}/${kind}.json`;
}

function dataRoot() {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
}

class FsStore implements SiteStore {
  readonly kind = "fs" as const;

  async listOwners() {
    let onDisk: string[] = [];
    try {
      const entries = await readdir(path.join(dataRoot(), "owners"), { withFileTypes: true });
      onDisk = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
    } catch {
      onDisk = [];
    }
    return [...new Set([...onDisk, ...seedOwners])].sort();
  }

  async read(ownerSlug: string, kind: SnapshotKind) {
    try {
      const raw = await readFile(path.join(dataRoot(), "owners", ownerSlug, `${kind}.json`), "utf8");
      return JSON.parse(raw) as unknown;
    } catch {
      // Serverless bundles have no `data/` directory; serve the bundled seed instead.
      return seedRead(ownerSlug, kind);
    }
  }

  async write(ownerSlug: string, kind: SnapshotKind, value: unknown, message: string) {
    const dir = path.join(dataRoot(), "owners", ownerSlug);
    try {
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, `${kind}.json`), `${JSON.stringify(value, null, 2)}\n`, "utf8");
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === "EROFS" || code === "EACCES" || code === "ENOENT") {
        throw new Error(
          "Storage is read-only in this environment. Set GITHUB_TOKEN (a token with contents:write " +
            "on NOTIO_GITHUB_REPO) so drafts and publishes commit to the repo, or run locally.",
        );
      }
      throw error;
    }
    if (process.env.NOTIO_STORE_LOG !== "off") {
      console.log(`[store:fs] ${message} → ${snapshotPath(ownerSlug, kind)}`);
    }
  }
}

interface GithubEnv {
  token: string;
  repo: string;
  branch: string;
}

class GitHubStore implements SiteStore {
  readonly kind = "github" as const;
  private cache = new Map<string, { value: unknown; expires: number }>();

  constructor(private env: GithubEnv) {}

  private url(relPath: string) {
    return `https://api.github.com/repos/${this.env.repo}/contents/${relPath}?ref=${this.env.branch}`;
  }

  private headers() {
    return {
      Authorization: `Bearer ${this.env.token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "notio-teams-storefront",
    };
  }

  async listOwners() {
    const res = await fetch(this.url("data/owners"), { headers: this.headers() });
    if (res.status === 404) return seedOwners;
    if (!res.ok) throw new Error(`GitHub list failed: ${res.status} ${await res.text()}`);
    const entries = (await res.json()) as Array<{ name: string; type: string }>;
    const names = entries.filter((e) => e.type === "dir").map((e) => e.name);
    return [...new Set([...names, ...seedOwners])].sort();
  }

  /** Returns the parsed document plus its blob sha (needed to update in place). */
  private async fetchFile(relPath: string) {
    const cached = this.cache.get(relPath);
    if (cached && cached.expires > Date.now()) {
      return cached.value as { doc: unknown; sha: string } | null;
    }

    const res = await fetch(this.url(relPath), { headers: this.headers() });
    if (res.status === 404) {
      this.cache.set(relPath, { value: null, expires: Date.now() + 5_000 });
      return null;
    }
    if (!res.ok) throw new Error(`GitHub read ${relPath} failed: ${res.status} ${await res.text()}`);

    const body = (await res.json()) as { content: string; sha: string };
    const doc = JSON.parse(Buffer.from(body.content, "base64").toString("utf8")) as unknown;
    const entry = { doc, sha: body.sha };
    this.cache.set(relPath, { value: entry, expires: Date.now() + 15_000 });
    return entry;
  }

  async read(ownerSlug: string, kind: SnapshotKind) {
    const file = await this.fetchFile(snapshotPath(ownerSlug, kind));
    return file?.doc ?? seedRead(ownerSlug, kind);
  }

  async write(ownerSlug: string, kind: SnapshotKind, value: unknown, message: string) {
    const relPath = snapshotPath(ownerSlug, kind);
    const existing = await this.fetchFile(relPath);

    const res = await fetch(
      `https://api.github.com/repos/${this.env.repo}/contents/${relPath}`,
      {
        method: "PUT",
        headers: { ...this.headers(), "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          branch: this.env.branch,
          content: Buffer.from(`${JSON.stringify(value, null, 2)}\n`, "utf8").toString("base64"),
          ...(existing ? { sha: existing.sha } : {}),
        }),
      },
    );

    if (!res.ok) throw new Error(`GitHub write ${relPath} failed: ${res.status} ${await res.text()}`);
    this.cache.delete(relPath);
  }
}

let store: SiteStore | null = null;

export function getStore(): SiteStore {
  if (store) return store;

  const token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
  const repo = process.env.NOTIO_GITHUB_REPO;

  if (token && repo) {
    store = new GitHubStore({
      token,
      repo,
      branch: process.env.NOTIO_GITHUB_BRANCH ?? "main",
    });
  } else {
    store = new FsStore();
  }

  return store;
}
