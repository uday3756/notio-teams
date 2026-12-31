/**
 * Calls the deployed handlers the way Vercel does and checks who may write.
 * Run: npx tsx scripts/check-lock.ts
 *
 * Nothing is stored: the calls that get past the lock carry a body or an owner that is refused later.
 */
import assert from "node:assert/strict";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import draft from "../api/sites/[slug]/draft";
import publish from "../api/sites/[slug]/publish";
import published from "../api/sites/[slug]/published";

const KEY = "k".repeat(20) + "0123456789abcdef";
// Files only, whatever this computer is signed in to.
delete process.env.GITHUB_TOKEN;
delete process.env.NOTIO_GITHUB_REPO;

type Handler = (req: VercelRequest, res: VercelResponse) => Promise<void> | void;

async function call(handler: Handler, method: string, authorization?: string, slug = "nobody-here") {
  const answer = { status: 0, body: {} as { error?: string; code?: string; reason?: string } };
  const res = {
    status(code: number) {
      answer.status = code;
      return res;
    },
    json(body: typeof answer.body) {
      answer.body = body;
      return res;
    },
  };
  const req = { method, query: { slug }, headers: authorization === undefined ? {} : { authorization }, body: { not: "a site" } };
  await handler(req as unknown as VercelRequest, res as unknown as VercelResponse);
  return answer;
}

const writes: [string, Handler, string, number][] = [
  ["save", draft, "PUT", 400],
  ["save with POST", draft, "POST", 400],
  ["publish", publish, "POST", 404],
];

async function main() {
  for (const [name, handler, method, past] of writes) {
    for (const weak of [undefined, "", "   ", "short"]) {
      if (weak === undefined) delete process.env.NOTIO_TEAMS_KEY;
      else process.env.NOTIO_TEAMS_KEY = weak;
      for (const sent of [undefined, "Bearer", `Bearer ${weak ?? "undefined"}`, `Bearer ${KEY}`]) {
        const got = await call(handler, method, sent);
        assert.equal(got.status, 503, `${name}: no proper key here, so nobody may write (${weak}, ${sent})`);
        assert.equal(got.body.reason, "not-set");
      }
    }

    process.env.NOTIO_TEAMS_KEY = ` ${KEY}\n`;
    for (const [sent, reason] of [
      [undefined, "none"],
      ["", "none"],
      ["Bearer ", "none"],
      [KEY, "none"],
      [`Basic ${KEY}`, "none"],
      [`Bearer ${KEY}x`, "wrong"],
      [`Bearer ${KEY.slice(0, -1)}`, "wrong"],
      [`Bearer ${KEY.toUpperCase()}`, "wrong"],
    ] as const) {
      const got = await call(handler, method, sent);
      assert.equal(got.status, 401, `${name}: refused for ${sent}`);
      assert.equal(got.body.reason, reason, `${name}: reason for ${sent}`);
      assert.ok(!JSON.stringify(got.body).includes(KEY), `${name}: the key is never told`);
    }
    for (const sent of [`Bearer ${KEY}`, `bearer   ${KEY} `]) {
      assert.equal((await call(handler, method, sent)).status, past, `${name}: Front Desk gets past the lock`);
    }
    console.log(`ok  ${name}`);
  }

  delete process.env.NOTIO_TEAMS_KEY;
  assert.equal((await call(draft, "GET", undefined, "raju-patel")).status, 200, "the preview can read a draft");
  assert.equal((await call(published, "GET", undefined, "raju-patel")).status, 200, "visitors can read a website");
  assert.equal((await call(publish, "GET")).status, 405);
  console.log("ok  reading needs no key");
  console.log("all checks passed");
}

void main();
