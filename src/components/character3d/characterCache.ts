"use client";

import { useEffect, useSyncExternalStore } from "react";
import { copyCharacter, disposeCharacter, loadCharacter, type Character, type LoadProgress } from "./character";
import type { CharacterId } from "./characterLook";
import { adoptCharacter, sharedCopyOf } from "./sharedCharacter";

/*
 * The characters of the screens that own their canvas: the `/character` viewer and the
 * `/choose-character` page. Each used to free its character the moment it closed, so opening either again
 * downloaded, parsed and decoded the same file again, with its loading bar each time.
 * Here a loaded character is kept for a while (`keepMs`) after the last screen that showed it
 * lets go, and taken up again at once if one asks inside that time. A load that no screen is
 * waiting for any more is stopped.
 *
 * The shared character the 3D module's screens draw (`sharedCharacter.ts`) is another canvas's,
 * and an object can be in one canvas at a time, so the two sides pass copies (`copyCharacter`:
 * the same geometry and textures): one the screens already hold is shown here without loading,
 * and the one chosen on `/choose-character` is handed to them (`handToScreens`).
 */

export type CachedCharacter =
  | ({ status: "loading" } & LoadProgress)
  | { status: "ready"; character: Character }
  | { status: "error"; message: string };

type Entry = {
  state: CachedCharacter;
  controller: AbortController;
  /** Screens showing it now. */
  users: number;
  freeTimer: ReturnType<typeof setTimeout> | undefined;
  /** How long it stays once let go, if it is loaded and only held here. */
  keepMs: number;
  /** A copy that has never been drawn (so it is in the pose it loaded in), to hand to the module screens; null once they have one. */
  spare: Character | null;
  /** Its geometry and textures are the module screens' too: never freed here, and the entry goes as soon as it is let go. */
  shared: boolean;
};

/**
 * How long a character stays after the last screen let go. Its decoded textures are the
 * cost (the girl's is 8192², over 250 MB), so this is minutes, not "for the visit".
 */
const KEEP_MS = 120_000;
/** The same for a screen that shows one character after another and holds only the one in view: until its canvas has let go. */
export const BRIEF_KEEP_MS = 1000;

/** What a screen sees before its character has been asked for. */
const START: CachedCharacter = { status: "loading", phase: "download", fraction: 0 };

const entries = new Map<CharacterId, Entry>();
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const update = (entry: Entry, state: CachedCharacter) => {
  entry.state = state;
  emit();
};

/** Frees a character nobody is showing: a load still going is stopped, a loaded one's GPU memory is released (unless the module screens draw with it). */
const free = (id: CharacterId, entry: Entry) => {
  if (entries.get(id) !== entry || entry.users > 0) return;
  entries.delete(id);
  entry.controller.abort();
  if (entry.state.status === "ready" && !entry.shared) disposeCharacter(entry.state.character.scene);
  emit();
};

/** Starts loading `id` (at once ready if the module screens hold it); the entry has no users yet. */
const start = (id: CharacterId): Entry => {
  const controller = new AbortController();
  const entry: Entry = { state: START, controller, users: 0, freeTimer: undefined, keepMs: KEEP_MS, spare: null, shared: false };
  entries.set(id, entry);
  const held = sharedCopyOf(id);
  if (held) {
    entry.state = { status: "ready", character: copyCharacter(held) };
    entry.shared = true;
    return entry;
  }
  loadCharacter({
    id,
    signal: controller.signal,
    onProgress: (progress) => update(entry, { status: "loading", ...progress }),
  }).then(
    (character) => {
      // Freed meanwhile (nobody wanted it any more).
      if (entries.get(id) !== entry) return disposeCharacter(character.scene);
      entry.spare = copyCharacter(character);
      update(entry, { status: "ready", character });
    },
    (error: unknown) => {
      if (controller.signal.aborted) return;
      console.error(`The ${id} character couldn't be loaded.`, error);
      update(entry, { status: "error", message: error instanceof Error ? error.message : "Something went wrong." });
    },
  );
  return entry;
};

/** A screen starts showing `id`: loads it unless it is loaded or loading. Returns what lets go of it. */
const acquire = (id: CharacterId, keepMs: number) => {
  const current = entries.get(id);
  // A failed one is tried again when a screen asks.
  const entry = current && current.state.status !== "error" ? current : start(id);
  clearTimeout(entry.freeTimer);
  entry.freeTimer = undefined;
  entry.keepMs = keepMs;
  entry.users += 1;
  if (entry !== current) emit();

  return () => {
    const held = entries.get(id);
    if (!held) return;
    held.users -= 1;
    if (held.users > 0) return;
    // Not kept (a load not done yet, or the screens' own): gone on the next tick, so a screen that asks again at once keeps it.
    const kept = held.state.status === "ready" && !held.shared;
    held.freeTimer = setTimeout(() => free(id, held), kept ? held.keepMs : 0);
  };
};

/**
 * Where the character `id` stands: loading (how far), ready, or failed. Showing it keeps it
 * (and starts the load); once the screen goes, or asks for another, a loaded one stays for
 * `keepMs` and a load still going is stopped.
 */
export const useCachedCharacter = (id: CharacterId, keepMs: number = KEEP_MS): CachedCharacter => {
  useEffect(() => acquire(id, keepMs), [id, keepMs]);
  return useSyncExternalStore(subscribe, () => entries.get(id)?.state ?? START, () => START);
};

/**
 * Gives the character `id`, loaded here, to the module screens, so the next one opens with nothing to load. Nothing happens if it
 * isn't loaded, or they have it already.
 */
export const handToScreens = (id: CharacterId) => {
  const entry = entries.get(id);
  if (!entry?.spare || sharedCopyOf(id)) return;
  adoptCharacter(id, entry.spare);
  entry.spare = null;
  entry.shared = true;
};

/** Loads a failed character again (the screen showing it keeps its hold on it). */
export const retryCachedCharacter = (id: CharacterId) => {
  const failed = entries.get(id);
  if (failed?.state.status !== "error") return;
  const next = start(id);
  next.users = failed.users;
  next.keepMs = failed.keepMs;
  emit();
};
