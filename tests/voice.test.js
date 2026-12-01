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
