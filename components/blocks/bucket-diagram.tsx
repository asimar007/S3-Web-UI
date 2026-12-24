/** A stack of elliptical sections forms the bucket on the upload diagram. */
export function BucketDiagram() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 560 400"
      className="mx-auto w-full max-w-[540px] text-foreground"
      fill="none"
    >
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" stroke="var(--input)" strokeWidth="1.25" />
        </pattern>
        <radialGradient id="fade">
          <stop offset=".42" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="paper">
          <rect width="560" height="400" fill="url(#fade)" />
        </mask>
        <clipPath id="opening">
          <ellipse cx="280" cy="156" rx="108" ry="35" />
        </clipPath>
      </defs>

      <rect width="560" height="400" fill="url(#grid)" mask="url(#paper)" />
      <path stroke="#aaa" d="M280 16V380M32 240H528" strokeDasharray="3 5" />
      <path
        stroke="#8f8f8f"
        d="M75 80h10m-5-5v10M475 80h10m-5-5v10M75 320h10m-5-5v10M475 320h10m-5-5v10"
      />

      <g stroke="currentColor" fill="var(--background)" strokeWidth="1.35">
        {Array.from({ length: 29 }, (_, i) => (
          <ellipse
            key={i}
            cx="280"
            cy={310 - i * 5.5}
            rx={82 + i * 1.25}
            ry={27 + i * 0.4}
          />
        ))}
      </g>
      <g clipPath="url(#opening)" stroke="#8f8f8f">
        {Array.from({ length: 13 }, (_, i) => (
          <ellipse key={i} cx="280" cy={156 + i * 5} rx={108 - i} ry="35" />
        ))}
      </g>
      <ellipse
        cx="280"
        cy="156"
        rx="108"
        ry="35"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M280 157V104" stroke="currentColor" strokeDasharray="3 4" />
      <path fill="currentColor" d="M280 43 316 105H244Z" />

      <g stroke="currentColor">
        <path strokeDasharray="3 4" d="M80 146V240H166M394 240H480V146" />
        <path d="m161 235 5 5-5 5m314-94 5-5 5 5" />
      </g>
      <g className="stamp" fill="currentColor" textAnchor="middle">
        <text x="80" y="132">
          PUT
        </text>
        <text x="480" y="132">
          GET
        </text>
      </g>
    </svg>
  );
}
