import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";

/**
 * Dev-only shim for the Vercel functions in `api/`. It calls the same handlers,
 * so `/api/...` behaves identically under `vite dev` and on Vercel.
 */
function devApi(): Plugin {
  return {
    name: "notio-dev-api",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        const url = new URL(req.url ?? "/", "http://localhost");
        if (url.pathname.startsWith("/s/") || url.pathname.startsWith("/site/")) {
          try {
            const share = await import("./server/share-page");
            const host = String(req.headers.host || "localhost");
            const origin = `http://${host}`;
            const parts = url.pathname.split("/").filter(Boolean);
            const ownerSlug = parts[1] || "";
            const pageSlug = parts[2] && parts[2] !== "offerings" ? parts[2] : undefined;
            const site = ownerSlug ? await share.publishedSite(ownerSlug) : null;
            const raw = await share.readIndexHtml(server.config.root, false);
            const html = site
              ? share.injectShareTags(
                  raw,
                  share.shareTags(site, pageSlug, origin, `${origin}${url.pathname}`),
                )
              : raw;
            const transformed = await server.transformIndexHtml(url.pathname, html);
            res.statusCode = 200;
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.end(transformed);
          } catch (error) {
            next(error);
          }
          return;
        }

        if (!url.pathname.startsWith("/api/")) return next();

        const segments = url.pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean);
        const send = (status: number, body: unknown) => {
          res.statusCode = status;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(body));
        };

        const readJson = async () => {
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const raw = Buffer.concat(chunks).toString("utf8");
          return raw ? (JSON.parse(raw) as unknown) : {};
        };

        try {
          const core = await import("./server/api-core");
          const { refuseWrite } = await import("./server/lock");
          const { getStore } = await import("./server/store");
          // Files on this computer may be written without a key. The live repository never.
          const refused = () => refuseWrite(req.headers.authorization, getStore().kind === "fs");

          if (segments[0] === "themes") return send(200, core.themeManifest().body);
          if (segments[0] !== "sites") return send(404, { error: "Unknown API route" });

          if (segments.length === 1) {
            if (req.method !== "GET") return send(405, { error: "Method not allowed" });
            const result = await core.listSites();
            return send(result.status, result.body);
          }

          const ownerSlug = segments[1];
          const resource = segments[2];

          if (resource === "draft") {
            if (req.method === "GET") {
              const result = await core.getDraft(ownerSlug);
              return send(result.status, result.body);
            }
            if (req.method === "PUT") {
              const result = refused() ?? (await core.putDraft(ownerSlug, await readJson()));
              return send(result.status, result.body);
            }
            return send(405, { error: "Method not allowed" });
          }

          if (resource === "published" && req.method === "GET") {
            const result = await core.getPublished(ownerSlug);
            return send(result.status, result.body);
          }

          if (resource === "publish" && req.method === "POST") {
            const body = (await readJson()) as { publishedBy?: string };
            const result = refused() ?? (await core.publish(ownerSlug, { publishedBy: body?.publishedBy }));
            return send(result.status, result.body);
          }

          return send(404, { error: "Unknown API route" });
        } catch (error) {
          server.config.logger.error(`[dev-api] ${String(error)}`);
          send(500, { error: error instanceof Error ? error.message : "Internal error" });
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@themes": path.resolve(import.meta.dirname, "themes"),
    },
  },
});
