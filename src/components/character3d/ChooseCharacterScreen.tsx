"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button3D } from "@/components/ui/Button3D";
import { BRIEF_KEEP_MS, handToScreens, useCachedCharacter } from "./characterCache";
import { MENTORS, setCharacter, useCharacterLook, type CharacterId } from "./characterLook";
import { MentorStage } from "./MentorStage";

/*
 * `/choose-character` — "Select your Mentor". Starting a module from the level path opens it, and so does the battery's hold menu
 * ("Change character", see `BatteryMenu`). One mentor at a time, the arrows go to the next and the one before
 * (wrapping at either end), and "Choose …" makes it the character on the screens and goes on (`onClose`: into the module, or back to
 * where the menu was opened). The character is the real 3D model, idling (`MentorStage`).
 * Only the mentor in view is loaded (a spinner until then). All the loading is done here, so none
 * follows "Choose …": the button waits for the model (and, on the way to the 3D Sequence, for its
 * files, `lessonLoading`), and the model is then handed to the module screens (`handToScreens`).
 */

type Theme = {
  /** The arrows and the name. */
  accent: string;
  /** The page's fill, light and dark. */
  light: string;
  dark: string;
};

const THEMES: Record<CharacterId, Theme> = {
  boy: {
    accent: "#7B5CE6",
    light: "linear-gradient(180deg,#D9D1F7 0%,#EEEAFC 52%,#FBFAFF 100%)",
    dark: "linear-gradient(180deg,#322B63 0%,#232241 55%,#17181F 100%)",
  },
  girl: {
    accent: "#17A294",
    light: "linear-gradient(180deg,#C9E8F3 0%,#E6EEFB 52%,#FDF6FB 100%)",
    dark: "linear-gradient(180deg,#17414A 0%,#1B2D3E 55%,#17181F 100%)",
  },
  // The page is her jacket's mint (#85D8C8, read off its texture); the arrows and the name are a deeper shade of it, to stand out on it.
  "anime-girl": {
    accent: "#198F7C",
    light: "linear-gradient(180deg,#85D8C8 0%,#C4ECE4 52%,#F8FDFC 100%)",
    dark: "linear-gradient(180deg,#3D766C 0%,#254541 55%,#17181F 100%)",
  },
  anime: {
    accent: "#EE8438",
    light: "linear-gradient(180deg,#FCD8BE 0%,#FEEADB 52%,#FFFBF7 100%)",
    dark: "linear-gradient(180deg,#523219 0%,#30251F 55%,#17181F 100%)",
  },
  a1: {
    accent: "#2F7DD1",
    light: "linear-gradient(180deg,#C5DEF7 0%,#E2EEFB 52%,#F9FCFF 100%)",
    dark: "linear-gradient(180deg,#1E3F63 0%,#1E2C40 55%,#17181F 100%)",
  },
};

const SLIDE = { duration: 0.18, ease: "easeOut" } as const;

type ChooseCharacterScreenProps = {
  /** Leave the page after "Choose …" (the pick is already stored). */
  onClose: () => void;
  /** Leave on Back / Escape (nothing changed). */
  onBack: () => void;
  /** The next screen's own files are still loading: "Choose …" waits for them too. */
  lessonLoading?: boolean;
};

export function ChooseCharacterScreen({ onClose, onBack, lessonLoading = false }: ChooseCharacterScreenProps) {
  const { character } = useCharacterLook();
  // The mentor the arrows moved to; until they are used it is the one on the screens (read from
  // the store each render, so a page that was server-rendered shows the stored one once it is known).
  const [picked, setPicked] = useState<CharacterId | null>(null);
  const [direction, setDirection] = useState(1);
  const index = Math.max(0, MENTORS.findIndex(({ id }) => id === (picked ?? character)));
  const mentor = MENTORS[index];
  const theme = THEMES[mentor.id];
  const preview = useCachedCharacter(mentor.id, BRIEF_KEEP_MS);
  const ready = preview.status === "ready";

  const go = (step: number) => {
    setDirection(step);
    setPicked(MENTORS[(index + step + MENTORS.length) % MENTORS.length].id);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBack]);

  const choose = () => {
    // Before the pick is stored: the screens' loader, told of a new pick, would otherwise load it all again.
    handToScreens(mentor.id);
    if (mentor.id !== character) setCharacter(mentor.id);
    onClose();
  };

  return (
    <main
      className="h-dvh w-full overflow-hidden bg-(image:--mentor-light) font-sans text-[#444444] dark:bg-(image:--mentor-dark) dark:text-white"
      style={{ "--mentor-light": theme.light, "--mentor-dark": theme.dark } as React.CSSProperties}
    >
      <div className="mx-auto flex h-full w-full max-w-[430px] flex-col px-5 pt-[calc(var(--screen-top)+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <header className="relative flex h-10 shrink-0 items-center justify-center">
          <button
            type="button"
            aria-label="Back"
            onClick={onBack}
            className="absolute left-0 flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/70 text-[#444444] shadow-[0_1px_4px_rgba(0,0,0,0.12)] active:scale-95 dark:bg-white/10 dark:text-white"
          >
            <ChevronLeft aria-hidden className="size-6" strokeWidth={2.5} />
          </button>
          <h1 className="text-[18px] leading-6 font-semibold">Select your Mentor</h1>
        </header>

        <div className="mt-4 flex shrink-0 justify-center">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={mentor.id}
              initial={{ opacity: 0, x: direction * 36 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -36 }}
              transition={SLIDE}
              className="rounded-full bg-white px-5 py-1 text-[15px] leading-5 font-semibold shadow-[0_1px_4px_rgba(0,0,0,0.12)] dark:bg-[#1A1C22]"
              style={{ color: theme.accent }}
            >
              {mentor.name === mentor.label ? mentor.label : `${mentor.name} ? ${mentor.label}`}
            </motion.span>
          </AnimatePresence>
        </div>

        <div className="relative mt-3 min-h-0 flex-1">
          {/* The model is framed to the thighs: the canvas's straight bottom edge fades out instead of cutting it. */}
          <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,#000_82%,transparent)]">
            <MentorStage id={mentor.id} name={mentor.name} accent={theme.accent} preview={preview} />
          </div>
          <ArrowButton side="left" accent={theme.accent} onPress={() => go(-1)} />
          <ArrowButton side="right" accent={theme.accent} onPress={() => go(1)} />
        </div>

        <div className="mt-4 shrink-0">
          <Button3D className="w-full" disabled={!ready || lessonLoading} onClick={choose}>
            {ready && lessonLoading ? "Loading the lesson…" : `Choose ${mentor.name}`}
          </Button3D>
        </div>
      </div>
    </main>
  );
}

function ArrowButton({ side, accent, onPress }: { side: "left" | "right"; accent: string; onPress: () => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <motion.button
      type="button"
      aria-label={side === "left" ? "Previous mentor" : "Next mentor"}
      whileTap={{ scale: 0.9 }}
      onClick={onPress}
      className={`absolute top-1/2 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-white shadow-[0_2px_6px_rgba(0,0,0,0.25)] ${side === "left" ? "left-0" : "right-0"}`}
      style={{ backgroundColor: accent }}
    >
      <Icon aria-hidden className="size-5" strokeWidth={3} />
    </motion.button>
  );
}
