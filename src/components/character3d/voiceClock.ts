/**
 * The audio element that is playing the screen's voice, so a character's voice clip can follow its
 * time (`currentTime`) instead of running on a clock of its own, which drifts from the sound and
 * starts late or early. Set by whoever plays the voice, cleared when it stops.
 */
let current: HTMLAudioElement | null = null;

export const setVoiceAudio = (audio: HTMLAudioElement | null) => {
  current = audio;
};

export const clearVoiceAudio = (audio: HTMLAudioElement) => {
  if (current === audio) current = null;
};

/** Seconds into the voice now playing, or undefined when none is. */
export const voiceTime = (): number | undefined => (current && !current.paused ? current.currentTime : undefined);
