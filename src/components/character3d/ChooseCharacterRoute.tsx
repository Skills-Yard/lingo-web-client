"use client";

import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useSequence3dFiles } from "@/components/sequence/sequence3dAssets";
import { chooseCharacterBackPath, chooseCharacterReturnPath } from "@/lib/routes";
import { ChooseCharacterScreen } from "./ChooseCharacterScreen";

/** Where the page returns to when it was opened by URL, with no `from`. */
const FALLBACK_PATH = "/home";

/** The page's query never changes while it is open. */
const subscribeNever = () => () => {};

/**
 * `/choose-character` — "Choose …" goes to `from` (where the battery's menu was opened, or the module that is starting); Back goes to
 * `back` where there is one (a module's start: the level path), else to `from` too.
 */
export function ChooseCharacterRoute() {
  const router = useRouter();
  const search = useSyncExternalStore(subscribeNever, () => window.location.search, () => "");
  // The 3D Sequence has files of its own to wait for: they are loaded here too, so no loading bar follows "Choose …".
  const toSequence = !!chooseCharacterReturnPath(search)?.startsWith("/module/sequence-3d");
  const filesReady = useSequence3dFiles(toSequence);
  // `replace`: the page is not left behind in the history, so the browser's Back doesn't open it again.
  const leaveTo = (path: string | null) => router.replace(path ?? FALLBACK_PATH);
  const choose = () => leaveTo(chooseCharacterReturnPath(window.location.search));
  const back = () => leaveTo(chooseCharacterBackPath(window.location.search) ?? chooseCharacterReturnPath(window.location.search));
  return <ChooseCharacterScreen onClose={choose} onBack={back} lessonLoading={!filesReady} />;
}
