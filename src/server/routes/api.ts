import { Hono } from "hono";
import {
  observeD1,
  type TelemetryVariables,
} from "../middleware/telemetry";
import type { PostMetrics, WorkerEnv } from "../types";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const BOT_UA_PATTERN =
  /bot|crawler|spider|slurp|headless|lighthouse|pingdom|curl|wget/i;

let schemaReady = false;

async function ensureMetricsSchema(db: D1Database): Promise<void> {
  if (schemaReady) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS post_metrics (
        slug TEXT PRIMARY KEY,
        views INTEGER NOT NULL DEFAULT 0,
        likes INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    )
    .run();
  schemaReady = true;
}

function isValidSlug(slug: string): boolean {
  return slug.length > 0 && slug.length <= 200 && SLUG_PATTERN.test(slug);
}

export const apiRoutes = new Hono<{
  Bindings: WorkerEnv;
  Variables: TelemetryVariables;
}>()
  .get("/health", (c) => {
    const trace = c.get("telemetry");
    return c.json({
      status: "ok",
      service: "stillwater",
      runtime: "cloudflare-workers",
      observability: "cloudflare-native-otel",
      trace_id: trace?.traceId,
    });
  })
  .get("/metrics/:slug", async (c) => {
    const slug = c.req.param("slug");
    if (!isValidSlug(slug)) {
      return c.json({ error: "Invalid slug" }, 400);
    }

    await ensureMetricsSchema(c.env.DB);
    const row = await observeD1(
      "SELECT post_metrics",
      slug,
      c.get("telemetry"),
      () =>
        c.env.DB.prepare(
          "SELECT slug, views, likes FROM post_metrics WHERE slug = ?",
        )
          .bind(slug)
          .first<PostMetrics>(),
    );

    return c.json<PostMetrics>(row ?? { slug, views: 0, likes: 0 });
  })
  .post("/metrics/:slug/view", async (c) => {
    const slug = c.req.param("slug");
    if (!isValidSlug(slug)) {
      return c.json({ error: "Invalid slug" }, 400);
    }

    await ensureMetricsSchema(c.env.DB);
    const ua = c.req.header("user-agent") ?? "";
    if (BOT_UA_PATTERN.test(ua)) {
      const existing = await observeD1(
        "SELECT post_metrics (bot_skip)",
        slug,
        c.get("telemetry"),
        () =>
          c.env.DB.prepare(
            "SELECT slug, views, likes FROM post_metrics WHERE slug = ?",
          )
            .bind(slug)
            .first<PostMetrics>(),
      );
      return c.json<PostMetrics>(existing ?? { slug, views: 0, likes: 0 });
    }

    const row = await observeD1(
      "UPSERT post_metrics.views",
      slug,
      c.get("telemetry"),
      () =>
        c.env.DB.prepare(
          `INSERT INTO post_metrics (slug, views, likes, updated_at)
           VALUES (?, 1, 0, datetime('now'))
           ON CONFLICT(slug) DO UPDATE SET
             views = views + 1,
             updated_at = datetime('now')
           RETURNING slug, views, likes`,
        )
          .bind(slug)
          .first<PostMetrics>(),
    );

    return c.json<PostMetrics>(row ?? { slug, views: 1, likes: 0 });
  })
  .post("/metrics/:slug/like", async (c) => {
    const slug = c.req.param("slug");
    if (!isValidSlug(slug)) {
      return c.json({ error: "Invalid slug" }, 400);
    }

    await ensureMetricsSchema(c.env.DB);
    const row = await observeD1(
      "UPSERT post_metrics.likes",
      slug,
      c.get("telemetry"),
      () =>
        c.env.DB.prepare(
          `INSERT INTO post_metrics (slug, views, likes, updated_at)
           VALUES (?, 0, 1, datetime('now'))
           ON CONFLICT(slug) DO UPDATE SET
             likes = likes + 1,
             updated_at = datetime('now')
           RETURNING slug, views, likes`,
        )
          .bind(slug)
          .first<PostMetrics>(),
    );

    return c.json<PostMetrics>(row ?? { slug, views: 0, likes: 1 });
  });

export type ApiRoutesType = typeof apiRoutes;
