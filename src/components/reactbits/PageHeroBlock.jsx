import Squares from "./Squares";
import ShinyText from "./ShinyText";
import BlurText from "./BlurText";
import LightRays from "../common/LightRays";

const PageHeroBlock = ({
  eyebrow = "Dziths Chess Academy",
  title,
  subtitle,
  compact = false,
  children,
}) => {
  return (
    <section
      className={`relative w-full bg-[#060010] overflow-hidden border-b border-white/10 flex items-center justify-center ${
        compact ? "pt-28 pb-14 min-h-[38vh]" : "pt-32 pb-20 min-h-[52vh]"
      }`}
    >
      {/* Interactive Chessboard Grid Background */}
      <div className="absolute inset-0 z-0">
        <Squares
          direction="diagonal"
          speed={0.4}
          squareSize={48}
          borderColor="rgba(255, 255, 255, 0.07)"
          hoverFillColor="rgba(255, 255, 255, 0.08)"
        />
      </div>

      {/* Original LightRays (monochrome silver/white) */}
      <div className="absolute inset-0 z-[1] opacity-45 pointer-events-none">
        <LightRays
          raysOrigin="top-center"
          raysColor="#ffffff"
          raysSpeed={1.2}
          lightSpread={0.9}
          rayLength={1.2}
          followMouse={true}
          mouseInfluence={0.08}
          noiseAmount={0.05}
          distortion={0.03}
        />
      </div>

      {/* Soft violet/white radial ambient glow */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[540px] h-[260px] rounded-full blur-3xl opacity-20 z-[1]"
        style={{ background: "radial-gradient(circle, #5227FF 0%, transparent 70%)" }}
      />

      <div className="relative z-10 max-w-4xl mx-auto px-4 text-center flex flex-col items-center">
        {eyebrow && (
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/15 bg-white/[0.04] backdrop-blur-md mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#B19EEF]" />
            <ShinyText text={eyebrow} speed={4} className="text-xs sm:text-sm font-medium" />
          </div>
        )}

        <BlurText
          as="h1"
          text={title}
          delay={70}
          animateBy="words"
          direction="top"
          className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white justify-center text-center"
        />

        {subtitle && (
          <p className="mt-5 text-base sm:text-lg text-white/65 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}

        {children && <div className="mt-8">{children}</div>}
      </div>
    </section>
  );
};

export default PageHeroBlock;
