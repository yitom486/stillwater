export interface WorkerEnv {
  DB: D1Database;
  SITE_URL?: string;
  OTLP_ENDPOINT?: string;
  OTLP_AUTH_HEADER?: string;
  OTLP_SAMPLE_RATE?: string;
}

export interface PostMetrics {
  slug: string;
  views: number;
  likes: number;
}
