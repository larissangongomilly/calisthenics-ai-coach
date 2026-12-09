// Lists every sentence the coach can say, so each one can be recorded once
// with a natural voice (see scripts/make-voice.py). Prints JSON when run:
//   node scripts/voice-lines.mjs > lines.json
import { readFileSync } from "node:fs";
import { describeRest, REST_LIMITS, SETS_LIMITS } from "../src/workout.js";
import { lineKey, splitSentences } from "../src/voice-lines.js";
import { DRILLS } from "../src/drills.js";
import { SKILLS } from "../src/skills.js";

// Files whose sentence strings the coach speaks (cues, setups, guide).
const SOURCES = ["exercises.js", "setups.js", "guide.js", "tracker.js"];

// Sentences that main.js builds or speaks directly.
const FIXED = [
  "Go!",
  "Get into position.",
  "Not counted.",
  "Not counted. Keep your form clean.",
  "Use the full range.",
  "Ready when you are.",
  "Set finished.",
  "Workout finished.",
  "Skill completed.",
  "Well done.",
  // Training plans (plan-session.js)
  "Next up.",
  "Phone stays where it is.",
  "Training finished.",
];

// Where the setup asks to place the phone (CAMERA_PLACES in setups.js).
const CAMERA_PLACES = [
  "to your side",
  "to your side, turned a little toward your front",
  "in front of you, a little to the side",
  "in front of you",
];

const range = (from, to, step = 1) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
// Hold and rest seconds: every second up to 2 minutes, then every 5 seconds.
const SECONDS = [...range(1, 120), ...range(125, 600, 5)];

function sourceSentences() {
  const found = [];
  for (const file of SOURCES) {
    const code = readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "");
    for (const [, text] of code.matchAll(/"((?:[^"\\]|\\.)*)"/g)) {
      if (/[a-z]/i.test(text) && /[.!?]$/.test(text) && (text.includes(" ") || text.endsWith("!"))) {
        found.push(text);
      }
    }
  }
  return found;
}

export function collectVoiceLines() {
  const texts = [
    ...sourceSentences(),
    ...FIXED,
    ...CAMERA_PLACES.map((place) => `Place your phone ${place}, so it sees you from head to feet.`),
    ...range(1, 100).map(String), // rep counts, countdown
    ...SKILLS.map((skill) => `${skill.name}.`), // training plans: "Next up. Pike push-up."
    ...Object.values(DRILLS).flatMap((drill) => [`${drill.name}.`, drill.cue]),
    ...range(1, 10).map((n) => `${n} ${n === 1 ? "set" : "sets"}.`),
    ...SECONDS.map((s) => `${s} ${s === 1 ? "second" : "seconds"}.`), // hold time, rest callouts, set results
    "Best hold.",
    ...range(SETS_LIMITS.min, SETS_LIMITS.max).flatMap((n) => [`Set ${n}.`, `Set ${n} done.`]),
    ...range(1, 100).map((n) => `${n} ${n === 1 ? "rep" : "reps"}.`),
    "In total.",
    ...range(REST_LIMITS.min, REST_LIMITS.max, REST_LIMITS.step).map((s) => `Rest ${describeRest(s)}.`),
    "Form score.",
    "Average form.",
    ...range(0, 100).map((n) => `${n} percent.`),
  ];
  const lines = new Map();
  for (const text of texts) {
    for (const sentence of splitSentences(text)) {
      const key = lineKey(sentence);
      if (!lines.has(key)) lines.set(key, sentence);
    }
  }
  return [...lines.values()];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(JSON.stringify(collectVoiceLines(), null, 1));
}
