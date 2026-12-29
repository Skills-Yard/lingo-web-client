"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useRiveFilesReady } from "@/lib/rive/riveCache";
import { RiveLoading } from "./RiveLoading";

/** The routes behind `VariableCharacterGate`, which wait for the 3D character too. */
const CHARACTER_ROUTES = /^\/(module\/(commands|datatypes|operators|variable)|kit\/play)(\/|$)/;

/**
 * Renders its children once the `.riv` files this route draws have been downloaded and
 * parsed (once, app-wide — see `riveCache.ts`), so every canvas below takes its
 * file from that one copy instead of downloading and parsing its own, and no
 * screen has to wait for an animation while it is being played. It sits in the
 * root layout, so it holds for any route the app is opened on. Meanwhile it shows the
 * loading bar. A file that fails to load doesn't block: its canvases then load it
 * themselves.
 */
export function RiveAssetsGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const ready = useRiveFilesReady(pathname);

  // The character loads alongside the files, not after them. Imported only here, so
  // that three.js stays out of the other routes' first download.
  useEffect(() => {
    if (!CHARACTER_ROUTES.test(pathname)) return;
    void import("@/components/character3d/sharedCharacter").then(({ preloadCharacter }) => preloadCharacter());
  }, [pathname]);

  return ready ? children : <RiveLoading />;
}
