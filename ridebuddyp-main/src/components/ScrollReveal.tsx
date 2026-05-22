import { motion } from "framer-motion";
import { type ReactNode } from "react";

type Direction = "up" | "down" | "left" | "right" | "none";

interface ScrollRevealProps {
  children: ReactNode;
  direction?: Direction;
  delay?: number;
  duration?: number;
  className?: string;
  scale?: boolean;
  blur?: boolean;
  distance?: number;
}

const getInitial = (direction: Direction, distance: number, scale: boolean, blur: boolean) => {
  const base: { opacity: number; scale?: number; filter?: string; x?: number; y?: number } = { opacity: 0 };
  if (scale) base.scale = 0.95;
  if (blur) base.filter = "blur(8px)";

  switch (direction) {
    case "up": return { ...base, y: distance };
    case "down": return { ...base, y: -distance };
    case "left": return { ...base, x: distance };
    case "right": return { ...base, x: -distance };
    default: return base;
  }
};

const getAnimate = (scale: boolean, blur: boolean) => {
  const base: { opacity: number; x: number; y: number; scale?: number; filter?: string } = { opacity: 1, x: 0, y: 0 };
  if (scale) base.scale = 1;
  if (blur) base.filter = "blur(0px)";
  return base;
};

const ScrollReveal = ({
  children,
  direction = "up",
  delay = 0,
  duration = 0.6,
  className = "",
  scale = false,
  blur = false,
  distance = 40,
}: ScrollRevealProps) => (
  <motion.div
    initial={getInitial(direction, distance, scale, blur)}
    whileInView={getAnimate(scale, blur)}
    viewport={{ once: true, margin: "-80px" }}
    transition={{ duration, delay, ease: [0.25, 0.1, 0.25, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

export default ScrollReveal;

// Stagger container for child animations
export const StaggerContainer = ({
  children,
  className = "",
  staggerDelay = 0.1,
}: {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
}) => (
  <motion.div
    initial="hidden"
    whileInView="visible"
    viewport={{ once: true, margin: "-60px" }}
    variants={{
      hidden: {},
      visible: { transition: { staggerChildren: staggerDelay } },
    }}
    className={className}
  >
    {children}
  </motion.div>
);

export const StaggerItem = ({
  children,
  className = "",
  direction = "up",
  distance = 30,
}: {
  children: ReactNode;
  className?: string;
  direction?: Direction;
  distance?: number;
}) => {
  const yVal = direction === "up" ? distance : direction === "down" ? -distance : 0;
  const xVal = direction === "left" ? distance : direction === "right" ? -distance : 0;

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: yVal, x: xVal },
        visible: { opacity: 1, y: 0, x: 0, transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};
