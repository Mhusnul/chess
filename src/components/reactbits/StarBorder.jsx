const StarBorder = ({
  as: Component = "button",
  className = "",
  innerClassName = "",
  color = "white",
  speed = "5s",
  thickness = 1,
  children,
  ...rest
}) => {
  return (
    <Component
      className={`relative inline-block overflow-hidden rounded-full ${className}`}
      style={{
        padding: `${thickness}px 0`,
        ...rest.style,
      }}
      {...rest}
    >
      <div
        className="absolute w-[300%] h-[50%] opacity-70 bottom-[-11px] right-[-250%] rounded-full animate-[star-movement-bottom_linear_infinite_alternate] z-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${color}, transparent 10%)`,
          animationDuration: speed,
        }}
      />
      <div
        className="absolute w-[300%] h-[50%] opacity-70 top-[-10px] left-[-250%] rounded-full animate-[star-movement-top_linear_infinite_alternate] z-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${color}, transparent 10%)`,
          animationDuration: speed,
        }}
      />
      <div
        className={`relative z-[1] bg-gradient-to-b from-[#0b0716] to-[#130d24] border border-white/15 text-white text-center text-sm font-semibold py-3 px-6 rounded-full flex items-center justify-center gap-2 transition-colors hover:border-white/30 ${innerClassName}`}
      >
        {children}
      </div>
    </Component>
  );
};

export default StarBorder;
