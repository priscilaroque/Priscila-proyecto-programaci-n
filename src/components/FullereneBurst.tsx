import { AnimatePresence, motion } from 'motion/react';

export interface FullereneParticle {
  id: number;
  x: number;
  y: number;
}

interface FullereneBurstProps {
  bursts: FullereneParticle[];
}

function FullereneNitrogenSvg({
  size,
  accentColor = '#E6C78A',
  cageColor = '#67E8F9',
}: {
  size: number;
  accentColor?: string;
  cageColor?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`nGlow-${size}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF7D6" stopOpacity="1" />
          <stop offset="45%" stopColor={accentColor} stopOpacity="0.92" />
          <stop offset="78%" stopColor="#A855F7" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Outer quantum spin orbital */}
      <ellipse
        cx="60"
        cy="60"
        rx="53"
        ry="24"
        transform="rotate(-24 60 60)"
        stroke="#C084FC"
        strokeOpacity="0.45"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      <ellipse
        cx="60"
        cy="60"
        rx="53"
        ry="24"
        transform="rotate(32 60 60)"
        stroke={cageColor}
        strokeOpacity="0.4"
        strokeWidth="1"
      />

      {/* Geodesic Fullerene (C60-inspired) Outer Boundary */}
      <polygon
        points="60,12 88,20 105,45 105,75 88,100 60,108 32,100 15,75 15,45 32,20"
        stroke={cageColor}
        strokeOpacity="0.88"
        strokeWidth="1.5"
        fill="#0D081D"
        fillOpacity="0.22"
      />

      {/* Central Pentagon Facet */}
      <polygon
        points="60,34 83,51 74,78 46,78 37,51"
        stroke="#E9D5FF"
        strokeOpacity="0.9"
        strokeWidth="1.4"
        fill="none"
      />

      {/* Geodesic Hexagonal Struts connecting inner pentagon to outer ring */}
      <g stroke={cageColor} strokeOpacity="0.72" strokeWidth="1.2">
        <line x1="60" y1="34" x2="60" y2="12" />
        <line x1="83" y1="51" x2="105" y2="45" />
        <line x1="74" y1="78" x2="88" y2="100" />
        <line x1="46" y1="78" x2="32" y2="100" />
        <line x1="37" y1="51" x2="15" y2="45" />

        <line x1="60" y1="12" x2="88" y2="20" />
        <line x1="88" y1="20" x2="83" y2="51" />
        <line x1="105" y1="45" x2="105" y2="75" />
        <line x1="105" y1="75" x2="74" y2="78" />
        <line x1="88" y1="100" x2="60" y2="108" />
        <line x1="60" y1="108" x2="46" y2="78" />
        <line x1="32" y1="100" x2="15" y2="75" />
        <line x1="15" y1="75" x2="37" y2="51" />
        <line x1="15" y1="45" x2="32" y2="20" />
        <line x1="32" y1="20" x2="60" y2="34" />
      </g>

      {/* Carbon Vertex Nodes */}
      <g fill="#E0F2FE">
        <circle cx="60" cy="12" r="2.1" />
        <circle cx="88" cy="20" r="2.1" />
        <circle cx="105" cy="45" r="2.1" />
        <circle cx="105" cy="75" r="2.1" />
        <circle cx="88" cy="100" r="2.1" />
        <circle cx="60" cy="108" r="2.1" />
        <circle cx="32" cy="100" r="2.1" />
        <circle cx="15" cy="75" r="2.1" />
        <circle cx="15" cy="45" r="2.1" />
        <circle cx="32" cy="20" r="2.1" />
        <circle cx="60" cy="34" r="2.2" />
        <circle cx="83" cy="51" r="2.2" />
        <circle cx="74" cy="78" r="2.2" />
        <circle cx="46" cy="78" r="2.2" />
        <circle cx="37" cy="51" r="2.2" />
      </g>

      {/* Encapsulated Nitrogen Atom (N) */}
      <circle cx="60" cy="60" r="21" fill={`url(#nGlow-${size})`} />
      <circle
        cx="60"
        cy="60"
        r="10.5"
        fill="#1E1038"
        stroke={accentColor}
        strokeWidth="1.5"
      />
      <text
        x="60"
        y="64"
        textAnchor="middle"
        fill="#FFF8E7"
        fontSize="12"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
      >
        N
      </text>
    </svg>
  );
}

const SATELLITE_OFFSETS = [
  { dx: -46, dy: -38, size: 54, rotate: -70, delay: 0.03 },
  { dx: 48, dy: -32, size: 48, rotate: 85, delay: 0.06 },
];

export function FullereneBurst({ bursts }: FullereneBurstProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      <AnimatePresence>
        {bursts.map((burst) => (
          <div
            key={burst.id}
            style={{ left: burst.x, top: burst.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2"
          >
            {/* Primary N@C60 Fullerene */}
            <motion.div
              initial={{ opacity: 0.95, scale: 0.35, rotate: -25 }}
              animate={{ opacity: 0, scale: 1.25, rotate: 55 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center justify-center"
            >
              <FullereneNitrogenSvg size={94} />
            </motion.div>

            {/* Companion N@C60 Fullerenes */}
            {SATELLITE_OFFSETS.map((sat, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0.85, x: 0, y: 0, scale: 0.25, rotate: 0 }}
                animate={{
                  opacity: 0,
                  x: sat.dx,
                  y: sat.dy,
                  scale: 0.95,
                  rotate: sat.rotate,
                }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.82,
                  delay: sat.delay,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
              >
                <FullereneNitrogenSvg
                  size={sat.size}
                  accentColor="#F0ABFC"
                  cageColor="#A5F3FC"
                />
              </motion.div>
            ))}
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}
