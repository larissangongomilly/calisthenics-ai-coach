// Spoken coaching cues with the browser's speech synthesis.
let lastSpokenAt = 0;
const COOLDOWN_MS = 4000;
const RATE = 0.85; // a little slower than normal, easier to follow while training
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

export function setVoiceOptions(options) {
  enabled = options.voice;
  if (!enabled) {
    window.speechSynthesis?.cancel();
  }
}

// onStart / onEnd are optional callbacks, for example to show that the coach is talking.
export function speak(text, { priority = false, onStart, onEnd } = {}) {
  if (!enabled || !window.speechSynthesis) {
    return true;
  }
  const now = Date.now();
  if (priority) {
    // Only cancel when something is talking: on iPhones a cancel right
    // before speak() can swallow the new sentence.
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }
  } else {
    if (now - lastSpokenAt < COOLDOWN_MS) return false;
    if (window.speechSynthesis.speaking) return false;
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
  lastSpokenAt = now;
  return true;
}
