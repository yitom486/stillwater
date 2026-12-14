export interface WorkerEnv {
  DB: D1Database;
  SITE_URL?: string;
}

export interface PostMetrics {
  slug: string;
  views: number;
  likes: number;
}
