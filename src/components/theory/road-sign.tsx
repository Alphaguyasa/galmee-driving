import type { ReactNode } from "react";
import type { SignKey } from "@/lib/theory/questions";

const RED = "#c4161c";
const BLUE = "#1c4f9c";
const INK = "#15191f";

const Warning = ({ children }: { children: ReactNode }) => (
  <>
    <path d="M50 8 L95 88 L5 88 Z" fill="#fff" stroke={RED} strokeWidth="9" strokeLinejoin="round" />
    {children}
  </>
);
const Ring = ({ children }: { children?: ReactNode }) => (
  <>
    <circle cx="50" cy="50" r="42" fill="#fff" stroke={RED} strokeWidth="11" />
    {children}
  </>
);
const Order = ({ children }: { children: ReactNode }) => (
  <>
    <circle cx="50" cy="50" r="47" fill={BLUE} />
    {children}
  </>
);
const Bar = () => <path d="M21 21 L79 79" stroke={RED} strokeWidth="10" />;
const Car = ({ x, fill }: { x: number; fill: string }) => <path d={`M${x} 62 v-12 l4 -9 h14 l4 9 v12 h-4 v4 h-4 v-4 h-10 v4 h-4 v-4 z`} fill={fill} />;
const Person = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="0" cy="-15" r="3.5" fill={INK} strokeWidth="2" />
    <path d="M0 -8 L0 4 L-6 16 M0 4 L7 15 M-8 0 L0 -6 L8 -1" />
  </g>
);

const DRAWN: Record<SignKey, ReactNode> = {
  stop: (
    <>
      <path d="M31 4 H69 L96 31 V69 L69 96 H31 L4 69 V31 Z" fill={RED} stroke="#fff" strokeWidth="3" />
      <text x="50" y="60" textAnchor="middle" fontSize="29" fontWeight="700" fill="#fff" fontFamily="Arial, sans-serif">STOP</text>
    </>
  ),
  "give-way": <path d="M50 92 L5 12 L95 12 Z" fill="#fff" stroke={RED} strokeWidth="11" strokeLinejoin="round" />,
  "no-entry": (
    <>
      <circle cx="50" cy="50" r="47" fill={RED} />
      <rect x="18" y="41" width="64" height="18" fill="#fff" />
    </>
  ),
  closed: <Ring />,
  "no-overtaking": <Ring><Car x={24} fill={RED} /><Car x={54} fill={INK} /></Ring>,
  "speed-50": <Ring><text x="50" y="65" textAnchor="middle" fontSize="42" fontWeight="700" fill={INK} fontFamily="Arial, sans-serif">50</text></Ring>,
  "no-parking": (
    <>
      <circle cx="50" cy="50" r="42" fill={BLUE} stroke={RED} strokeWidth="10" />
      <Bar />
    </>
  ),
  "no-horn": <Ring><path d="M26 46 h16 l22 -14 v36 l-22 -14 h-16 z" fill={INK} /><Bar /></Ring>,
  "no-u-turn": <Ring><path d="M38 74 V44 a13 13 0 0 1 26 0 V58" fill="none" stroke={INK} strokeWidth="8" /><path d="M53 56 h22 l-11 15 z" fill={INK} /><Bar /></Ring>,
  // Counterclockwise, as people drive where they keep to the right.
  roundabout: (
    <Order>
      {[0, 120, 240].map((a) => (
        <g key={a} transform={`rotate(${a} 50 50)`}>
          <path d="M38 25 A27 27 0 0 1 72 34" fill="none" stroke="#fff" strokeWidth="8" />
          <path d="M34 13 L43 35 L22 37 Z" fill="#fff" />
        </g>
      ))}
    </Order>
  ),
  "right-only": <Order><path d="M20 43 H56 V28 L82 50 L56 72 V57 H20 Z" fill="#fff" /></Order>,
  "one-way": (
    <>
      <rect x="4" y="4" width="92" height="92" rx="6" fill={BLUE} />
      <path d="M43 82 V46 H28 L50 16 L72 46 H57 V82 Z" fill="#fff" />
    </>
  ),
  children: <Warning><Person x={41} y={64} /><Person x={60} y={68} s={0.8} /></Warning>,
  crossing: <Warning><Person x={50} y={58} />{[30, 42, 54, 66].map((x) => <path key={x} d={`M${x} 82 l4 -6 h5 l-4 6 z`} fill={INK} />)}</Warning>,
  "bend-right": <Warning><path d="M44 80 V58 Q44 46 56 46" fill="none" stroke={INK} strokeWidth="8" /><path d="M54 36 L68 46 L54 56 Z" fill={INK} /></Warning>,
  steep: <Warning><path d="M24 58 L76 80 H24 Z" fill={INK} /><text x="55" y="57" textAnchor="middle" fontSize="16" fontWeight="700" fill={INK} fontFamily="Arial, sans-serif">10%</text></Warning>,
  narrow: <Warning><path d="M36 80 V66 L43 56 V40 M64 80 V66 L57 56 V40" fill="none" stroke={INK} strokeWidth="6" /></Warning>,
  cattle: <Warning><path d="M28 58 h30 l5 -6 l9 3 l-2 7 h-7 l-3 6 v12 h-5 v-10 h-15 v10 h-5 v-14 l-5 -2 v8 h-3 z M62 52 l-3 -6" fill={INK} stroke={INK} strokeWidth="2" strokeLinejoin="round" /></Warning>,
  slippery: <Warning><path d="M38 56 v-7 l3 -6 h16 l3 6 v7 h-4 v3 h-4 v-3 h-6 v3 h-4 v-3 z" fill={INK} /><path d="M42 82 q-8 -6 0 -10 t2 -10 M58 82 q-8 -6 0 -10 t2 -10" fill="none" stroke={INK} strokeWidth="4" /></Warning>,
  "lights-ahead": (
    <Warning>
      <rect x="41" y="36" width="18" height="46" rx="4" fill={INK} />
      <circle cx="50" cy="45" r="5.5" fill="#e02b2b" />
      <circle cx="50" cy="59" r="5.5" fill="#f3b61f" />
      <circle cx="50" cy="73" r="5.5" fill="#2ea043" />
    </Warning>
  ),
};

/** A road sign drawn for teaching. Decorative for a screen reader: its name would give the answer away, so say `label` for that. */
export function RoadSign({ sign, label, className }: { sign: SignKey; label: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={label} className={className}>
      {DRAWN[sign]}
    </svg>
  );
}
