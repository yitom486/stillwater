import { motion, type Variants } from "framer-motion";
import { cn } from "@/lib/utils";
import { TECH_STACK } from "./data";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants: Variants = {
  hidden: { y: 16, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 120, damping: 18 },
  },
};

export function TechStackSection() {
  return (
    <section className="mb-24 space-y-12">
      <div className="space-y-2 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          System Architecture &amp; Core Components
        </p>
        <h2 className="font-serif text-3xl font-semibold tracking-tight text-foreground">
          技术栈蓝图
        </h2>
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-60px" }}
        className="grid gap-6 lg:grid-cols-3"
      >
        {TECH_STACK.map((tech) => (
          <motion.div
            key={tech.category}
            variants={itemVariants}
            className="group relative overflow-hidden rounded-3xl border border-border/70 bg-card/75 p-7 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/45 hover:bg-card hover:shadow-md"
          >
            <div className="space-y-6">
              <div className="flex items-center gap-3.5">
                <div
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-2xl border border-border/60",
                    tech.accentBg,
                    tech.accent,
                  )}
                >
                  <tech.icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-semibold text-foreground">
                    {tech.category}
                  </h3>
                  <p className="text-xs text-muted-foreground">{tech.subtitle}</p>
                </div>
              </div>

              <ul className="space-y-3 border-t border-border/50 pt-5">
                {tech.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-center text-sm text-muted-foreground"
                  >
                    <span
                      className={cn(
                        "mr-3 h-1.5 w-1.5 shrink-0 rounded-full opacity-75",
                        tech.dot,
                      )}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
