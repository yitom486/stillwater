import { Calendar, Clock, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface PostMetaProps {
  author: {
    username: string;
    full_name?: string;
    avatar?: string;
  };
  publishedAt?: string;
  readingTime: number;
  className?: string;
}

export function PostMeta({
  author,
  publishedAt,
  readingTime,
  className = "",
}: PostMetaProps) {
  const formatDate = (dateString?: string) => {
    if (!dateString) return "未发布";
    return new Date(dateString).toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div
      className={`flex flex-wrap items-center gap-4 text-sm text-muted-foreground ${className}`}
    >
      {/* 作者 */}
      <div className="flex items-center gap-2">
        <Avatar className="h-8 w-8">
          <AvatarImage src={author.avatar} alt={author.username} />
          <AvatarFallback>
            <User className="h-4 w-4" />
          </AvatarFallback>
        </Avatar>
        <span>{author.full_name || author.username}</span>
      </div>

      {/* 发布时间 */}
      <div className="flex items-center gap-1.5">
        <Calendar className="h-4 w-4" />
        <time dateTime={publishedAt}>{formatDate(publishedAt)}</time>
      </div>

      {/* 阅读时间 */}
      <div className="flex items-center gap-1.5">
        <Clock className="h-4 w-4" />
        <span>{readingTime} 分钟阅读</span>
      </div>
    </div>
  );
}
