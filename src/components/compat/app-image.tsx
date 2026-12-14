import type { ImgHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface AppImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  fill?: boolean;
  priority?: boolean;
  unoptimized?: boolean;
  sizes?: string;
}

export default function AppImage({
  src,
  alt,
  fill,
  priority,
  unoptimized: _unoptimized,
  className,
  style,
  loading,
  decoding,
  ...rest
}: AppImageProps) {
  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : (loading ?? "lazy")}
      decoding={decoding ?? "async"}
      className={cn(fill && "absolute inset-0 h-full w-full", className)}
      style={style}
      {...rest}
    />
  );
}
