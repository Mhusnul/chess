import { motion } from "framer-motion";

const AnimatedContent = ({
  children,
  distance = 40,
  direction = "vertical",
  reverse = false,
  duration = 0.65,
  delay = 0,
  initialOpacity = 0,
  scale = 1,
  className = "",
}) => {
  const offset = reverse ? -distance : distance;
  const initialTransform =
    direction === "horizontal" ? { x: offset, y: 0 } : { x: 0, y: offset };

  return (
    <motion.div
      initial={{
        ...initialTransform,
        opacity: initialOpacity,
        scale,
      }}
      whileInView={{
        x: 0,
        y: 0,
        opacity: 1,
        scale: 1,
      }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export default AnimatedContent;
