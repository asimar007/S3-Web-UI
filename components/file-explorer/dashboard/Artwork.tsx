import { useId } from "react";
import type { Item } from "./listing";

// Shared drafting grid for the bucket, folder, and document silhouettes.
export function Artwork({
  item,
  locked = false,
}: {
  item?: Item;
  locked?: boolean;
}) {
  const uid = useId();
  const grid = uid + "-grid";
  const lip = uid + "-lip";
  const label = item?.name.includes(".") ? item.name.split(".").pop() : "";
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 160"
      className="mx-auto h-40 w-full max-w-[340px]"
      fill="none"
    >
      <defs>
        <pattern id={grid} width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="5" cy="5" r=".7" fill="var(--faint)" opacity=".65" />
        </pattern>
        <clipPath id={lip}>
          <ellipse cx="150" cy="50" rx="48" ry="15" />
        </clipPath>
      </defs>
      <rect x="18" y="10" width="264" height="140" fill={`url(#${grid})`} />
      <path d="M30 80H270M150 8V152" stroke="var(--faint)" strokeDasharray="2 4" />
      <path
        d="M31 25h8m-4-4v8M261 25h8m-4-4v8M31 135h8m-4-4v8M261 135h8m-4-4v8"
        stroke="#8f8f8f"
      />
      <g stroke="currentColor" strokeLinejoin="round" fill="var(--card)">
        {locked ? (
          <>
            <path
              d="M125 70V51a25 25 0 0 1 50 0v19h-8V51a17 17 0 0 0-34 0v19z"
              strokeWidth="1.5"
            />
            {Array.from({ length: 9 }, (_, i) => (
              <rect
                key={i}
                x="112"
                y={74 - i * 1.5}
                width="76"
                height="58"
                rx="5"
              />
            ))}
            <path
              d="M150 80a7 7 0 0 0-3 13v9h6v-9a7 7 0 0 0-3-13Z"
              fill="currentColor"
            />
          </>
        ) : !item ? (
          <>
            {Array.from({ length: 21 }, (_, i) => (
              <ellipse
                key={i}
                cx="150"
                cy={120 - i * 3.5}
                rx={37 + i * 0.78}
                ry={12 + i * 0.31}
                strokeWidth="1.15"
              />
            ))}
            <g
              clipPath={`url(#${lip})`}
              stroke="#888"
              strokeWidth=".75"
              fill="none"
            >
              {Array.from({ length: 10 }, (_, i) => (
                <ellipse
                  key={i}
                  cx="150"
                  cy={50 + i * 3}
                  rx={48 - i * 0.6}
                  ry="15"
                />
              ))}
            </g>
            <ellipse cx="150" cy="50" rx="48" ry="15" fill="none" />
            <path
              d="M150 77l-12 20h24Z"
              fill="currentColor"
              stroke="var(--card)"
              strokeWidth="3"
            />
          </>
        ) : item.folder ? (
          <>
            <path
              d="M86 50q0-5 5-5h38l12 11h63q5 0 5 5v57H86Z"
              strokeWidth="1.5"
            />
            {[0, 1, 2].map((i) => (
              <path
                key={i}
                transform={`translate(0 ${i * 5})`}
                d="M94 63h108v38H94z"
              />
            ))}
            {Array.from({ length: 12 }, (_, i) => (
              <path
                key={i}
                transform={`translate(0 ${-i * 1.1})`}
                d="M86 125l11-36q1-4 5-4h112q4 0 3 4l-11 36z"
              />
            ))}
          </>
        ) : (
          <>
            {Array.from({ length: 5 }, (_, i) => (
              <path
                key={i}
                transform={`translate(${i * 2} ${-i * 2})`}
                d="M107 40h54l24 24v76h-78Z"
              />
            ))}
            <path d="M169 32v24h24" />
            <path d="M128 71h52m-52 6h52m-52 6h32" stroke="#a8a8a8" />
            <rect
              x="102"
              y="96"
              width="76"
              height="28"
              rx="3"
              fill="currentColor"
            />
            <text
              x="140"
              y="114"
              textAnchor="middle"
              fill="var(--card)"
              stroke="none"
              className="font-mono text-[13px]"
            >
              {label && label.length <= 7 ? label.toUpperCase() : "FILE"}
            </text>
          </>
        )}
      </g>
    </svg>
  );
}
