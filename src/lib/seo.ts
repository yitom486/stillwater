export function toPlainExcerpt(markdown: string, maxLength = 160): string {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, "")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/^#+\s+/gm, "")
    .replace(/^>\s*/gm, "")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > maxLength ? `${plain.slice(0, maxLength - 3)}...` : plain;
}

export function toDomainExcerpt(
  item: { name: string; excerpt?: string | null; description?: string | null },
  maxLength = 96,
): string {
  const candidate = (item.excerpt || item.description || "").trim();
  if (!candidate) return "";
  return toPlainExcerpt(candidate, maxLength);
}
