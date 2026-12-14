import { motion, type Variants } from "framer-motion";
import { FEATURES } from "./data";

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

export function FeatureSection() {
  return (
    <motion.section
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-60px" }}
      className="mb-24 grid gap-6 md:grid-cols-3"
    >
      {FEATURES.map((feature) => (
        <motion.div
          key={feature.title}
          variants={itemVariants}
          className="group rounded-3xl border border-border/70 bg-card/75 p-7 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/45 hover:bg-card hover:shadow-md"
        >
          <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-border/60 bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-105">
            <feature.icon className="h-5 w-5" />
          </div>
          <h3 className="font-serif text-lg font-semibold tracking-tight text-foreground">
            {feature.title}
          </h3>
          <p className="mt-2.5 text-sm leading-[1.8] text-muted-foreground">
            {feature.description}
          </p>
        </motion.div>
      ))}
    </motion.section>
  );
}
