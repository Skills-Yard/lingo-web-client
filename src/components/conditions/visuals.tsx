"use client";

import { motion } from "framer-motion";
import { CARD, WHITE } from "@/components/operators/visuals";
import { COND } from "./pictures";

/**
 * Screen 1's "Marks ≥ 40": a clipboard card with books, a leaf and a sparkle. Drawn here from a design picture (its numbers are that
 * picture's pixels) until there is art for it.
 */
export function PassMarkCard() {
  return (
    <svg role="img" aria-label="Marks at least 40" viewBox="74 211 190 112" className="w-[218px] shrink-0 dark:brightness-90">
      <circle cx="237" cy="284" r="25" fill="#DCF0FB" />
      <path d="M100 318C84 318 74 306 76 290C90 292 101 303 100 318Z" fill="#A9DC9C" />
      <path d="M106 320C92 322 80 316 78 307C92 303 103 309 106 320Z" fill="#C6E9B8" />
      <rect x="99" y="237" width="133" height="82" rx="12" fill="#FFFAF1" stroke="#9EDDD2" strokeWidth="5" />
      <circle cx="166" cy="228" r="9" fill="#3DBFB0" />
      <rect x="142" y="229" width="48" height="17" rx="6" fill="#3DBFB0" />
      <circle cx="166" cy="227" r="3.5" fill="#FFFFFF" />
      <text x="166" y="278" textAnchor="middle" textLength="112" lengthAdjust="spacingAndGlyphs" fontSize="21" fontWeight="700" fill="#17213C">
        Marks <tspan fill="#00A3A8">≥</tspan> 40
      </text>
      <path d="M122 291H200M141 302H186" stroke="#F9CFBA" strokeWidth="4" strokeLinecap="round" />
      <rect x="206" y="309" width="42" height="11" rx="3" fill="#4A9FE6" />
      <rect x="210" y="299" width="36" height="10" rx="3" fill="#F7B83E" />
      <rect x="204" y="290" width="37" height="9" rx="3" fill="#72C3F1" />
      <path d="M212 314.5H245M215 304H243M209 294.5H238" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      <path d="M226 226L228 217M233 231L241 224M236 238L246 237" stroke="#F6C445" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

/** The parts of `AgeCheckCard` come in one after the other: the question, the check, the answer. */
const comesIn = (delay: number) => ({ initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.3, delay } });
const FLOW_ARROW = { stroke: "#12A592", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;

/**
 * Screen 2's "a condition is checked": the question "Is age at least 18?" (with a page of code and its "18+") goes into a CHECK gear and
 * comes out as a "?". Drawn here from a design picture until there is art for it.
 */
export function AgeCheckCard({ replay = 0 }: { replay?: number }) {
  return (
    <svg key={replay} role="img" aria-label="Is age at least 18? goes into a check" viewBox="0 0 352 121" className="w-[352px] shrink-0 dark:brightness-90">
      <rect width="352" height="121" rx="16" fill="#E8F8F3" />
      <motion.g {...comesIn(0)}>
        <rect x="19" y="36" width="132" height="62" rx="12" fill="#FFFFFF" />
        <g textAnchor="middle" fontSize="15" fontWeight="700" fill="#17213C">
          <text x="85" y="65">Is age at least</text>
          <text x="85" y="85">18?</text>
        </g>
        <rect x="52" y="7" width="29" height="34" rx="6" fill="#FFFFFF" stroke="#8FD8CC" strokeWidth="2" />
        <text x="66.5" y="26" textAnchor="middle" fontSize="11" fontWeight="700" fill="#12A592">&lt;/&gt;</text>
        <rect x="74" y="22" width="32" height="20" rx="6" fill="#FFC857" />
        <text x="90" y="36" textAnchor="middle" fontSize="12" fontWeight="700" fill="#17213C">18+</text>
      </motion.g>
      <motion.g {...comesIn(0.3)}>
        <path d="M158 67H173M168 62L173 67L168 72" {...FLOW_ARROW} />
        <g fill="#1FAF98">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((turn) => (
            <rect key={turn} x="209" y="35" width="16" height="16" rx="4" transform={`rotate(${turn} 217 67)`} />
          ))}
          <circle cx="217" cy="67" r="26" />
        </g>
        <text x="217" y="71" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FFFFFF">CHECK</text>
      </motion.g>
      <motion.g {...comesIn(0.7)}>
        <path d="M259 67H274M269 62L274 67L269 72" {...FLOW_ARROW} />
        <rect x="282" y="41" width="56" height="52" rx="13" fill="#FFFFFF" stroke="#A8E0D6" strokeWidth="2" />
        <text x="310" y="77" textAnchor="middle" fontSize="28" fontWeight="700" fill="#12A592">?</text>
      </motion.g>
    </svg>
  );
}

/** The two possible results, as cards. */
export function ResultCards() {
  return (
    <div className="flex w-[316px] gap-2.5">
      {[
        { label: "True", good: true },
        { label: "False", good: false },
      ].map((card) => (
        <div key={card.label} className={`flex flex-1 items-center justify-center px-2 py-2 ${CARD} ${card.good ? "bg-[#E3F6F3] dark:bg-[#0F2B28]" : "bg-[#FDECEC] dark:bg-[#3A1A1A]"}`}>
          {/* The module's raised True / False chips (they carry their word). */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={card.good ? COND.trueChip : COND.falseChip} alt={card.label} draggable={false} className="h-[40px] w-auto select-none" />
        </div>
      ))}
    </div>
  );
}

/** The number line around zero (-5 to 5): the numbers after zero, or before it, picked out. */
export function ZeroLine({ side }: { side: "positive" | "negative" | "none" }) {
  const marks = Array.from({ length: 11 }, (_, index) => index - 5);
  return (
    <div className={`flex w-[316px] flex-col items-center gap-1 px-2 pt-2 pb-2 ${CARD} ${WHITE}`}>
      <div className="flex w-full items-center justify-between">
        {marks.map((mark) => {
          const tone =
            mark === 0
              ? "border-[#444444] bg-[#444444] text-white"
              : mark > 0 && side === "positive"
                ? "border-[#04ACAB] bg-[#08A4AD] text-white"
                : mark < 0 && side === "negative"
                  ? "border-[#E8743B] bg-[#FFB267] text-white"
                  : "border-[#C9CED6] bg-white text-[#6B7480] dark:bg-[#15181E] dark:text-white/70";
          return (
            <span key={mark} className={`flex size-[26px] items-center justify-center rounded-full border-2 text-[11px] leading-none font-bold transition-colors ${tone}`}>
              {mark}
            </span>
          );
        })}
      </div>
      <div className="flex w-full items-center">
        <span className="border-y-[5px] border-r-[8px] border-y-transparent border-r-[#C9CED6]" />
        <span className="h-[3px] flex-1 bg-[#C9CED6]" />
        <span className="border-y-[5px] border-l-[8px] border-y-transparent border-l-[#C9CED6]" />
      </div>
      <div className="flex w-full justify-between text-[11px] leading-4 font-bold uppercase">
        <span className="flex items-center gap-1 text-[#E8743B]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={COND.beforeZeroLeft} alt="" draggable={false} className="size-7 select-none" />
          Before zero
        </span>
        <span className="flex items-center gap-1 text-[#04908F]">
          After zero
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={COND.afterZeroRight} alt="" draggable={false} className="size-7 select-none" />
        </span>
      </div>
    </div>
  );
}

/**
 * A number line with a range on it: the numbers from `low` to `high` highlighted,
 * each end a filled circle (included) or an open one (not included). With
 * `outside`, the numbers outside the range are highlighted instead.
 */
export function RangeLine({ min = 5, max = 25, low, high, lowOpen = false, highOpen = false, outside = false, ticks }: { min?: number; max?: number; low: number; high: number; lowOpen?: boolean; highOpen?: boolean; outside?: boolean; ticks?: readonly number[] }) {
  const at = (value: number) => `${((value - min) / (max - min)) * 100}%`;
  const labelled = ticks ?? [min, low, high, max];
  const band = outside ? "bg-[#FFB267]" : "bg-[#08A4AD]";
  return (
    <div className={`flex w-[316px] flex-col px-6 pt-3 pb-1 ${CARD} ${WHITE}`}>
      <div className="relative h-[26px] w-full">
        <span className="absolute top-1/2 h-[4px] w-full -translate-y-1/2 rounded bg-[#C9CED6]" />
        {outside ? (
          <>
            <span className={`absolute top-1/2 h-[6px] -translate-y-1/2 rounded ${band}`} style={{ left: 0, width: at(low) }} />
            <span className={`absolute top-1/2 h-[6px] -translate-y-1/2 rounded ${band}`} style={{ left: at(high), right: 0 }} />
          </>
        ) : (
          <span className={`absolute top-1/2 h-[6px] -translate-y-1/2 rounded ${band}`} style={{ left: at(low), width: `${((high - low) / (max - min)) * 100}%` }} />
        )}
        {[
          { value: low, open: lowOpen },
          { value: high, open: highOpen },
        ].map((end) => (
          <span
            key={end.value}
            className={`absolute top-1/2 size-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] ${end.open ? "border-[#08A4AD] bg-white dark:bg-[#15181E]" : "border-[#08A4AD] bg-[#08A4AD]"}`}
            style={{ left: at(end.value) }}
          />
        ))}
      </div>
      <div className="relative h-[18px] w-full">
        {labelled.map((value) => (
          <span key={value} className="absolute -translate-x-1/2 text-[12px] leading-4 font-bold text-[#6B7480] dark:text-white/70" style={{ left: at(value) }}>
            {value}
          </span>
        ))}
      </div>
    </div>
  );
}
