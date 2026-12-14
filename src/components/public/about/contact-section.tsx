import { ArrowRight, Code2, Github } from "lucide-react";
import Link from "@/components/compat/app-link";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { ContactEmailDropdown } from "./contact-email-dropdown";

export function ContactSection() {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-card/75 px-8 py-14 text-center backdrop-blur-sm sm:px-12">
      <div className="pointer-events-none absolute right-6 top-6 opacity-[0.04]">
        <Code2 className="h-52 w-52" />
      </div>

      <div className="relative z-10 mx-auto max-w-2xl space-y-7">
        <h2 className="font-serif text-3xl font-semibold tracking-tight text-foreground">
          欢迎交流技术与想法
        </h2>
        <p className="text-base leading-relaxed text-muted-foreground">
          如果你对文章里的工程实践、开源工具，或者边缘架构重构有任何想法，随时可以通过 GitHub 或邮件联系我。
        </p>

        <div className="flex flex-wrap justify-center gap-3.5">
          <Button
            size="lg"
            className="gap-2 rounded-full px-7"
            nativeButton={false}
            render={
              <a
                href={siteConfig.author.github}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          >
            <Github className="h-4 w-4" />
            <span>GitHub 主页</span>
          </Button>
          <ContactEmailDropdown />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 pt-4 font-mono text-xs text-muted-foreground">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"
          >
            <span>返回首页</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </section>
  );
}
