"use client";

import { useEffect, useSyncExternalStore } from "react";
import { disposeCharacter, loadCharacter, type Character, type LoadProgress } from "./character";
import type { CharacterId } from "./characterLook";

/*
 * The characters of the screens that own their canvas: the `/character` viewer and the
 * `/choose-character` page. Each used to free its character the moment it closed, so opening either again
 * downloaded, parsed and decoded the same 7-15 MB file again, with its loading bar each time.
 * Here a character is kept for `KEEP_MS` after the last screen that showed it lets go, and
 * taken up again at once if one asks inside that time.
 *
 * Not for the shared character the 3D module's screens draw (`sharedCharacter.ts`): that one
 * is a canvas of its own, and a character's scene graph can only be in one canvas at a time,
 * so it stays a separate copy. The viewer and the `/choose-character` page are never open
 * together (the viewer has no battery), so they can share these.
 */

export type CachedCharacter =
  | ({ status: "loading" } & LoadProgress)
  | { status: "ready"; character: Character }
  | { status: "error"; message: string };

type Entry = {
  state: CachedCharacter;
  controller: AbortController;
  /** What it was asked for with, so "Try again" asks the same. */
  maxTextureSize: number | undefined;
  /** Screens showing it now. */
  users: number;
  freeTimer: ReturnType<typeof setTimeout> | undefined;
};

/**
 * How long a character stays after the last screen let go. Its decoded textures are the
 * cost (the girl's is 8192², over 250 MB), so this is minutes, not "for the visit".
 */
const KEEP_MS = 120_000;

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

/** Frees a character nobody is showing: a load still going is stopped, a loaded one's GPU memory is released. */
const free = (id: CharacterId, entry: Entry) => {
  if (entries.get(id) !== entry || entry.users > 0) return;
  entries.delete(id);
  entry.controller.abort();
  if (entry.state.status === "ready") disposeCharacter(entry.state.character.scene);
  emit();
};

/**
 * Loads run one at a time, in the order asked for: while one is prepared it holds its whole file (up to 145 MB) besides what is made
 * from it, and several of those at once is more than a phone has.
 */
let queue: Promise<unknown> = Promise.resolve();
const inTurn = <T,>(task: () => Promise<T>) => {
  const run = queue.then(task);
  queue = run.catch(() => {});
  return run;
};

/** Starts loading `id` (once the loads before it are done); the entry has no users yet. */
const start = (id: CharacterId, maxTextureSize: number | undefined): Entry => {
  const controller = new AbortController();
  const entry: Entry = { state: START, controller, maxTextureSize, users: 0, freeTimer: undefined };
  entries.set(id, entry);
  inTurn(() =>
    loadCharacter({
      id,
      signal: controller.signal,
      maxTextureSize,
      onProgress: (progress) => update(entry, { status: "loading", ...progress }),
    }),
  ).then(
    (character) => {
      // Freed meanwhile (nobody wanted it any more).
      if (entries.get(id) !== entry) return disposeCharacter(character.scene);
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
const acquire = (id: CharacterId, maxTextureSize?: number) => {
  const current = entries.get(id);
  // A failed one is tried again when a screen asks.
  const entry = current && current.state.status !== "error" ? current : start(id, maxTextureSize);
  clearTimeout(entry.freeTimer);
  entry.freeTimer = undefined;
  entry.users += 1;
  if (entry !== current) emit();

  return () => {
    const held = entries.get(id);
    if (!held) return;
    held.users -= 1;
    if (held.users > 0) return;
    // A loaded one is kept for a while. A load not done yet is stopped (the next tick, so a screen that asks again at once keeps it):
    // behind a screen that was left, several would go on downloading while the next screen loads its own character.
    held.freeTimer = setTimeout(() => free(id, held), held.state.status === "ready" ? KEEP_MS : 0);
  };
};

/**
 * Where the character `id` stands: loading (how far), ready, or failed. Showing it keeps it
 * (and starts the load); once the screen goes, or asks for another, a loaded one stays for
 * `KEEP_MS` and a load still going is stopped.
 */
export const useCachedCharacter = (id: CharacterId, maxTextureSize?: number): CachedCharacter => {
  useEffect(() => acquire(id, maxTextureSize), [id, maxTextureSize]);
  return useSyncExternalStore(subscribe, () => entries.get(id)?.state ?? START, () => START);
};

/**
 * The texture size for a screen that holds every character at once (`/choose-character`). At their own sizes the four decode to about
 * 1.3 GB (the anime girl's alone to 700 MB), which ran a machine with 1 GB free out of memory; at this size, to about 340 MB.
 */
export const ALL_MENTORS_TEXTURE_SIZE = 1024;

/** Downloading is this much of one character's progress; parsing and decoding the textures is the rest. */
export const DOWNLOAD_SHARE = 0.85;

/** How far one character is, 0 to 1. A failed one counts as done: nothing more is coming. */
export const progressOf = (state: CachedCharacter) => {
  if (state.status !== "loading") return 1;
  return state.phase === "download" ? state.fraction * DOWNLOAD_SHARE : DOWNLOAD_SHARE;
};

/**
 * Asks for all of `ids` as soon as the screen opens (they load one after another), and keeps them all while it is open. Gives how far
 * the lot is, 0 to 1 (each counts the same): 1 once every one is ready or has failed. `ids` must be the same array on every render. A
 * screen that also shows one of them with `useCachedCharacter` gives both the same `maxTextureSize`, as whichever asks first decides it.
 */
export const useCachedCharacters = (ids: readonly CharacterId[], maxTextureSize?: number): number => {
  useEffect(() => {
    const releases = ids.map((id) => acquire(id, maxTextureSize));
    return () => releases.forEach((release) => release());
  }, [ids, maxTextureSize]);
  return useSyncExternalStore(
    subscribe,
    () => ids.reduce((sum, id) => sum + progressOf(entries.get(id)?.state ?? START), 0) / ids.length,
    () => 0,
  );
};

/** Loads a failed character again (the screen showing it keeps its hold on it). */
export const retryCachedCharacter = (id: CharacterId) => {
  const failed = entries.get(id);
  if (failed?.state.status !== "error") return;
  const next = start(id, failed.maxTextureSize);
  next.users = failed.users;
  emit();
};
