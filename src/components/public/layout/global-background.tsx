export function GlobalBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-50 overflow-hidden"
    >
      {/* 宣纸暖白 / 砚台深墨底色（不加 transition-colors，确保与 View Transitions 快照同帧切换） */}
      <div className="absolute inset-0 bg-background" />

      {/* 极淡的青黛水墨漫染，不喧宾夺主 */}
      <div className="absolute -top-48 right-0 h-[520px] w-[620px] rounded-full bg-primary/[0.045] blur-[150px] dark:bg-primary/[0.07]" />
      <div className="absolute bottom-0 -left-32 h-[420px] w-[480px] rounded-full bg-primary/[0.025] blur-[140px] dark:bg-primary/[0.045]" />
    </div>
  );
}
