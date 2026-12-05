// Shared by the app (voice.js) and the script that records the coach's voice
// (scripts/voice-lines.mjs): how spoken text is cut into recorded lines.

// "Set 2 done. 12 reps." -> ["Set 2 done.", "12 reps."]
export function splitSentences(text) {
  return String(text)
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);
}

// The lookup key of a sentence: case and final punctuation do not matter.
export function lineKey(sentence) {
  return sentence
    .trim()
    .toLowerCase()
    .replace(/[.!?]+$/, "")
    .replace(/\s+/g, " ");
}
