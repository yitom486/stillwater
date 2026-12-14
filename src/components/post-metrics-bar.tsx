import { Eye, Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/rpc";
import { useSiteLocale } from "@/lib/site-i18n";

interface PostMetricsBarProps {
  slug: string;
}

export function PostMetricsBar({ slug }: PostMetricsBarProps) {
  const { t } = useSiteLocale();
  const [views, setViews] = useState<number | null>(null);
  const [likes, setLikes] = useState<number | null>(null);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    let active = true;
    const storageKey = `stillwater:liked:${slug}`;
    setLiked(localStorage.getItem(storageKey) === "1");

    void (async () => {
      try {
        const res = await apiClient.metrics[":slug"].view.$post({
          param: { slug },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (active && "views" in data) {
          setViews(data.views);
          setLikes(data.likes);
        }
      } catch {
        // Ignore metrics failure in offline/static previews.
      }
    })();

    return () => {
      active = false;
    };
  }, [slug]);

  const handleLike = async () => {
    if (liked) return;
    setLiked(true);
    setLikes((prev) => (prev ?? 0) + 1);
    localStorage.setItem(`stillwater:liked:${slug}`, "1");

    try {
      const res = await apiClient.metrics[":slug"].like.$post({
        param: { slug },
      });
      if (res.ok) {
        const data = await res.json();
        if ("likes" in data) {
          setLikes(data.likes);
        }
      }
    } catch {
      // Keep optimistic value if request fails transiently.
    }
  };

  return (
    <div className="flex items-center gap-4 text-sm text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <Eye className="h-4 w-4" />
        <span>{views === null ? "—" : t.post.viewsLabel(views)}</span>
      </span>
      <button
        type="button"
        onClick={handleLike}
        disabled={liked}
        aria-label={t.post.likeAria}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 font-mono text-xs transition-colors ${
          liked
            ? "border-seal/60 bg-seal/10 text-seal"
            : "border-border/75 hover:border-seal/50 hover:text-foreground cursor-pointer"
        }`}
      >
        <Heart className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} />
        <span>{likes ?? "—"}</span>
      </button>
    </div>
  );
}
