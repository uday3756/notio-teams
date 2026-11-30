#!/usr/bin/env node
/**
 * Vercel "Ignored Build Step". Exit 0 = skip the build, exit 1 = build.
 *
 * Publishes commit under `data/` (see server/store.ts). Those commits change
 * content only, and the deployed functions read it back through the GitHub
 * Contents API at request time — so rebuilding the app would be wasted work.
 *
 * Anything outside `data/` (source, config, deps) rebuilds normally.
 */
import { execFileSync } from "node:child_process";

function changedPaths(base) {
  try {
    return execFileSync("git", ["diff", "--name-only", `${base}..HEAD`], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    })
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  } catch {
    return null;
  }
}

// Shallow clones or first commits have no parent to diff against: build.
const paths = changedPaths("HEAD^") ?? changedPaths("HEAD~1");
if (!paths) {
  console.log("[ignore-build] no parent commit; building.");
  process.exit(1);
}

if (paths.length === 0) {
  console.log("[ignore-build] empty diff; building.");
  process.exit(1);
}

const onlyData = paths.every((p) => p.startsWith("data/"));
if (onlyData) {
  console.log(`[ignore-build] skipping: content-only publish (${paths.length} file(s) under data/).`);
  process.exit(0);
}

console.log(`[ignore-build] building: ${paths.length} file(s) changed outside data/.`);
process.exit(1);
