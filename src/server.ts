import { Hono } from "hono";
import startHandler from "@tanstack/react-start/server-entry";
import {
  telemetryMiddleware,
  type TelemetryVariables,
} from "./server/middleware/telemetry";
import { apiRoutes } from "./server/routes/api";
import { feedRoutes } from "./server/routes/feeds";
import { rawPostRoutes } from "./server/routes/raw-posts";
import type { WorkerEnv } from "./server/types";

const app = new Hono<{
  Bindings: WorkerEnv;
  Variables: TelemetryVariables;
}>();

app.use("*", telemetryMiddleware);

// Canonicalize www.ty1547.com -> ty1547.com
app.use("*", async (c, next) => {
  const url = new URL(c.req.url);
  if (url.hostname === "www.ty1547.com") {
    url.hostname = "ty1547.com";
    return c.redirect(url.toString(), 308);
  }
  return next();
});

app.route("/api", apiRoutes);
app.route("/", feedRoutes);
app.route("/", rawPostRoutes);

// Fall through to TanStack Start SSR for all HTML pages and server functions.
app.all("*", (c) => startHandler.fetch(c.req.raw));

const worker: ExportedHandler<WorkerEnv> = {
  fetch(request, env, ctx) {
    return app.fetch(request, env, ctx);
  },
};

export default worker;

export type { ApiRoutesType } from "./server/routes/api";
