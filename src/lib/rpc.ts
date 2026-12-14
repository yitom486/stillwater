import { hc } from "hono/client";
import type { ApiRoutesType } from "@/server/routes/api";

export const apiClient = hc<ApiRoutesType>("/api");
