import { test } from "node:test";
import assert from "node:assert/strict";
import { pickVoice } from "../src/voice.js";

const voice = (name, lang = "en-US", localService = true) => ({ name, voiceURI: name, lang, localService });

test("the coach picks a natural English voice over robotic ones", () => {
  const voices = [voice("Albert"), voice("Fred"), voice("Anna", "de-DE"), voice("Samantha (Enhanced)"), voice("Samantha")];
  assert.equal(pickVoice(voices).name, "Samantha (Enhanced)");
  assert.equal(pickVoice([voice("Zarvox"), voice("Google US English", "en-US", false)]).name, "Google US English");
});

test("without an English voice the browser default stays", () => {
  assert.equal(pickVoice([voice("Anna", "de-DE")]), null);
  assert.equal(pickVoice([]), null);
});

import { existsSync, readFileSync } from "node:fs";
import { lineKey, splitSentences } from "../src/voice-lines.js";
import { collectVoiceLines } from "../scripts/voice-lines.mjs";
import { COACH_VOICES } from "../src/settings.js";
import { describeRest } from "../src/workout.js";

test("spoken text is cut into sentences with simple keys", () => {
  assert.deepEqual(splitSentences("Set 2 done. 12 reps. Rest 90 seconds."), ["Set 2 done.", "12 reps.", "Rest 90 seconds."]);
  assert.deepEqual(splitSentences("Go!"), ["Go!"]);
  assert.equal(lineKey("10 seconds."), lineKey("10 Seconds"));
});

test("the coach's sentences are all on the list of recorded lines", () => {
  const keys = new Set(collectVoiceLines().map(lineKey));
  const spoken = [
    "Set 3. Get into position.",
    `Set 2 done. 12 reps. Rest ${describeRest(90)}.`,
    `Set 1 done. 23 seconds. Rest ${describeRest(150)}.`,
    "Workout finished. In total. 36 reps. Average form. 84 percent. Skill completed. Well done.",
    "Set finished. Best hold. 18 seconds. Form score. 91 percent.",
    "Not counted. Keep your form clean.",
    "Please adjust the camera so I can see your whole body.",
    "You're in position. Let's go.",
  ];
  for (const text of spoken) {
    for (const sentence of splitSentences(text)) {
      assert.ok(keys.has(lineKey(sentence)), `missing line: ${sentence}`);
    }
  }
});

test("training plans only say recorded lines", async () => {
  const { buildSession, cleanPlan } = await import("../src/plan.js");
  const { nextUpSentences } = await import("../src/plan-session.js");
  const { DRILLS } = await import("../src/drills.js");
  const { createDemoProgress } = await import("../src/demo.js");
  const keys = new Set(collectVoiceLines().map(lineKey));
  const texts = ["Training finished. Well done."];
  for (const minutes of [15, 60]) {
    const session = buildSession(createDemoProgress(), cleanPlan({ minutes, equipment: ["bar", "parallettes"] }), { dayType: "B" });
    for (const item of session.items.filter((i) => i.type === "skill")) {
      texts.push(nextUpSentences(item, false).join(" "), nextUpSentences(item, true).join(" "));
    }
  }
  for (const drill of Object.values(DRILLS)) texts.push(`${drill.name}. ${drill.cue}`);
  for (const text of texts) {
    for (const sentence of splitSentences(text)) {
      assert.ok(keys.has(lineKey(sentence)), `missing line: ${sentence}`);
    }
  }
});

test("every voice has a recording of every line (run scripts/make-voice.py after changing texts)", () => {
  const keys = collectVoiceLines().map(lineKey);
  for (const voice of COACH_VOICES) {
    const file = new URL(`../public/voice/${voice}/lines.json`, import.meta.url);
    assert.ok(existsSync(file), `no recordings for ${voice}`);
    const { lines } = JSON.parse(readFileSync(file, "utf8"));
    const missing = keys.filter((key) => !lines[key]);
    assert.deepEqual(missing, [], `${voice} misses recordings`);
    for (const name of new Set(Object.values(lines))) {
      assert.ok(existsSync(new URL(`../public/voice/${voice}/${name}`, import.meta.url)), `${voice}/${name} is missing`);
    }
  }
});
