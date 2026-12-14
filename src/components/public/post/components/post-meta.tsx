import { Calendar, Clock } from "lucide-react";
import { formatLocalizedDate, useSiteLocale } from "@/lib/site-i18n";

interface PostMetaProps {
  publishedAt?: string;
  readingTime: number;
  className?: string;
}

export function PostMeta({
  publishedAt,
  readingTime,
  className = "",
}: PostMetaProps) {
  const { bcp47, t } = useSiteLocale();

  return (
    <div
      className={`flex flex-wrap items-center gap-4 text-sm text-muted-foreground ${className}`}
    >
      <div className="flex items-center gap-1.5">
        <Calendar className="h-4 w-4" />
        <time dateTime={publishedAt}>
          {formatLocalizedDate(publishedAt, bcp47, t.post.unpublished)}
        </time>
      </div>

      <div className="flex items-center gap-1.5">
        <Clock className="h-4 w-4" />
        <span>{t.post.readingTimeLabel(readingTime)}</span>
      </div>
    </div>
  );
}
