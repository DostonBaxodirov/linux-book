"use client";

import { motion, useScroll, useSpring } from "motion/react";

/** Sahifa tepasidagi o‘qish jarayoni chizig‘i. */
export function ReadingProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 25 });
  return (
    <motion.div
      style={{ scaleX }}
      className="fixed inset-x-0 top-14 z-50 h-0.5 origin-left bg-accent"
    />
  );
}
