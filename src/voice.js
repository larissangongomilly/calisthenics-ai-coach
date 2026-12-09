// Spoken coaching cues.
// The coach's lines are recorded once with a natural voice (public/voice/,
// made by scripts/make-voice.py) and played with Web Audio. Anything without
// a recording falls back to the browser's built-in speech synthesis.
import { lineKey, splitSentences } from "./voice-lines.js";

let lastSpokenAt = 0;
const COOLDOWN_MS = 4000;
const RATE = 0.92; // a touch slower than normal, easier to follow while training
let enabled = true;
let voice = null;

// Higher is better. Many browsers list robotic "compact" or novelty voices
// first, so prefer the natural sounding ones where they exist.
const GOOD_NAMES = ["premium", "enhanced", "natural", "neural", "google us english", "samantha", "ava", "allison", "zoe", "karen", "daniel", "google uk english"];
const BAD_NAMES = ["compact", "eloquence", "novelty", "whisper", "bells", "bubbles", "cellos", "zarvox", "trinoids", "boing", "bad news", "good news", "jester", "organ", "superstar", "wobble", "albert", "fred", "junior", "ralph", "kathy", "rocko", "grandma", "grandpa", "reed", "sandy", "shelley", "flo", "eddy"];

export function scoreVoice(candidate) {
  if (!candidate.lang?.toLowerCase().startsWith("en")) {
    return -1;
  }
  const name = `${candidate.name} ${candidate.voiceURI ?? ""}`.toLowerCase();
  if (BAD_NAMES.some((bad) => name.includes(bad))) {
    return 0;
  }
  let score = 1;
  const goodIndex = GOOD_NAMES.findIndex((good) => name.includes(good));
  if (goodIndex >= 0) score += 100 - goodIndex;
  if (candidate.lang.toLowerCase().replace("_", "-") === "en-us") score += 5;
  if (candidate.localService) score += 1; // works offline, starts faster
  return score;
}

export function pickVoice(voices) {
  let best = null;
  let bestScore = 0;
  for (const candidate of voices) {
    const score = scoreVoice(candidate);
    if (score > bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
}

function loadVoice() {
  voice = pickVoice(window.speechSynthesis.getVoices());
}

// The voice list often arrives a moment after the page loads.
if (typeof window !== "undefined" && window.speechSynthesis) {
  loadVoice();
  window.speechSynthesis.addEventListener?.("voiceschanged", loadVoice);
}

// ---------- Recorded lines ----------

const VOICE_ROOT = `${import.meta.env?.BASE_URL ?? "/"}voice/`;
let voiceName = "heart"; // folder in public/voice/
const PAUSE_S = 0.12; // between two sentences
const WARM_UP = ["Go!", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "5 seconds.", "10 seconds."];

let audio = null; // AudioContext, made on the first tap (browsers need a tap to play sound)
let lines = null; // lineKey -> file name
let linesLoading = null; // Promise while lines.json loads
const buffers = new Map(); // lineKey -> Promise<AudioBuffer>
let playback = null; // { sources, cancelled } of what is playing now

const voiceUrl = () => `${VOICE_ROOT}${voiceName}/`;

function loadLines() {
  const loading = fetchLines().finally(() => {
    if (linesLoading === loading) linesLoading = null;
  });
  linesLoading = loading;
  return loading;
}

async function fetchLines() {
  const name = voiceName;
  let loaded = {};
  try {
    const response = await fetch(`${voiceUrl()}lines.json`);
    if (response.ok) loaded = (await response.json()).lines;
  } catch {
    // offline and not cached: the built-in voice speaks
  }
  if (name !== voiceName) return; // the voice changed meanwhile
  lines = loaded;
  for (const text of WARM_UP) {
    loadBuffer(lineKey(text))?.catch(() => {});
  }
}

function unlockAudio() {
  const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
  if (!AudioContextClass) return;
  if (!audio) {
    audio = new AudioContextClass();
    loadLines();
  }
  if (audio.state !== "running") {
    audio.resume().catch(() => {});
    // iPhones only unlock sound when something plays during the tap.
    const silence = audio.createBufferSource();
    silence.buffer = audio.createBuffer(1, 1, 22050);
    silence.connect(audio.destination);
    silence.start();
  }
}

if (typeof document !== "undefined") {
  for (const type of ["pointerdown", "touchend", "click", "keydown"]) {
    document.addEventListener(type, unlockAudio, { capture: true, passive: true });
  }
}

function loadBuffer(key) {
  const file = lines?.[key];
  if (!file || !audio) return null;
  if (!buffers.has(key)) {
    const promise = fetch(voiceUrl() + file)
      .then((response) => {
        // The iOS app serves bundled audio files with status 0, so 0 counts as fine.
        if (!response.ok && response.status !== 0) throw new Error(`Voice line ${file}: ${response.status}`);
        return response.arrayBuffer();
      })
      .then((data) => new Promise((resolve, reject) => audio.decodeAudioData(data, resolve, reject)));
    promise.catch(() => buffers.delete(key)); // try again next time
    buffers.set(key, promise);
  }
  return buffers.get(key);
}

// True when every sentence of the text has a recording.
function hasRecording(sentences) {
  return Boolean(audio && audio.state !== "closed" && lines && sentences.every((s) => lines[lineKey(s)]));
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Plays the recorded lines, or the built-in voice when a line has none.
async function say(text, { onStart, onEnd }) {
  const sentences = splitSentences(text);
  const current = { sources: [], cancelled: false };
  playback = current;
  if (audio && !lines && linesLoading) {
    // The first tap just started loading the list of recordings.
    await Promise.race([linesLoading, wait(1500)]);
    if (current.cancelled) return;
  }
  if (!hasRecording(sentences)) {
    if (playback === current) playback = null;
    speakWithBrowser(text, { onStart, onEnd });
    return;
  }
  let started = false;
  try {
    if (audio.state !== "running") await audio.resume();
    let at = 0;
    for (const sentence of sentences) {
      const buffer = await loadBuffer(lineKey(sentence));
      if (current.cancelled) return;
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.destination);
      at = Math.max(at, audio.currentTime);
      source.start(at);
      current.sources.push(source);
      at += buffer.duration + PAUSE_S;
      if (!started) {
        started = true;
        onStart?.();
      }
      await new Promise((resolve) => (source.onended = resolve));
      if (current.cancelled) return;
    }
  } catch (error) {
    // A line could not be loaded: say the text with the built-in voice instead.
    console.warn("Voice recording failed, using the built-in voice:", error);
    if (!current.cancelled && !started) {
      playback = null;
      speakWithBrowser(text, { onStart, onEnd });
      return;
    }
  } finally {
    if (playback === current) playback = null;
  }
  onEnd?.();
}

function stopRecording() {
  if (!playback) return;
  playback.cancelled = true;
  for (const source of playback.sources) {
    try {
      source.stop();
    } catch {
      // already stopped
    }
  }
  playback = null;
}

// ---------- Built-in voice ----------

function speakWithBrowser(text, { onStart, onEnd } = {}) {
  if (!window.speechSynthesis) {
    onEnd?.();
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  if (!voice) loadVoice();
  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang ?? "en-US";
  utterance.rate = RATE;
  if (onStart) utterance.addEventListener("start", onStart);
  if (onEnd) {
    utterance.addEventListener("end", onEnd);
    utterance.addEventListener("error", onEnd);
  }
  // No volume here: the phone's own volume buttons decide.
  window.speechSynthesis.speak(utterance);
}

function isSpeaking() {
  return Boolean(playback) || Boolean(window.speechSynthesis?.speaking);
}

function stopSpeaking() {
  stopRecording();
  // Only cancel when something is talking: on iPhones a cancel right
  // before speak() can swallow the new sentence.
  if (window.speechSynthesis && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
    window.speechSynthesis.cancel();
  }
}

// ---------- Public ----------

export function setVoiceOptions(options) {
  enabled = options.voice;
  if (options.coachVoice && options.coachVoice !== voiceName) {
    voiceName = options.coachVoice;
    lines = null;
    buffers.clear();
    if (audio) loadLines();
  }
  if (!enabled) {
    stopSpeaking();
  }
}

export function canSpeak() {
  return Boolean(window.speechSynthesis || window.AudioContext || window.webkitAudioContext);
}

// Says a text. priority interrupts what is being said; other texts wait for
// a quiet moment. onStart / onEnd are optional callbacks, for example to show
// that the coach is talking. Returns false when a text was skipped.
export function speak(text, { priority = false, onStart, onEnd } = {}) {
  if (!enabled || !canSpeak()) {
    return true;
  }
  const now = Date.now();
  if (priority) {
    stopSpeaking();
  } else {
    if (now - lastSpokenAt < COOLDOWN_MS) return false;
    if (isSpeaking()) return false;
  }
  lastSpokenAt = now;
  say(text, { onStart, onEnd });
  return true;
}
