import { test } from "node:test";
import assert from "node:assert/strict";
import { suggestedSkill, toggleFollow } from "../src/my-skills.js";
import { cleanFollowed, loadDetails, updateDetails } from "../src/profile.js";
import { cleanSettings } from "../src/settings.js";
import { mergeAll, toCloudProfile } from "../src/sync.js";
import { createEmptyProgress, recordSet } from "../src/progress.js";

test("up to three skills can be followed", () => {
  let list = [];
  for (const id of ["free-handstand", "crow-pose", "bar-muscle-up"]) {
    list = toggleFollow(list, id).list;
  }
  assert.deepEqual(toggleFollow(list, "front-lever"), { list, full: true });
  assert.deepEqual(toggleFollow(list, "crow-pose").list, ["free-handstand", "bar-muscle-up"]);
  assert.deepEqual(cleanFollowed(["crow-pose", "crow-pose", "moon-walk", 5, "l-sit", "v-sit", "pull-up"], (id) => id !== "moon-walk"), [
    "crow-pose",
    "l-sit",
    "v-sit",
  ]);
});

test("the mode and the followed skills are saved and synced", () => {
  const data = {};
  const storage = { getItem: (key) => data[key] ?? null, setItem: (key, value) => (data[key] = value) };
  updateDetails({ followedSkills: ["crow-pose"] }, () => true, storage);
  assert.deepEqual(loadDetails(() => true, storage).followedSkills, ["crow-pose"]);
  assert.equal(cleanSettings({ homeMode: "skills" }).homeMode, "skills");
  assert.equal(cleanSettings({ homeMode: "moon" }).homeMode, "path");
  assert.deepEqual(toCloudProfile("Alex", { followedSkills: ["crow-pose"] }).followedSkills, ["crow-pose"]);
});

test("another device gets the mode and the followed skills from the account", () => {
  const local = {
    progress: null,
    settings: cleanSettings({}),
    profile: { name: "", photo: "", goalSkill: "" },
    settingsChangedAt: null,
    profileChangedAt: null,
  };
  const at = "2026-12-01T00:00:00.000Z";
  const remote = {
    progress: { version: 1, practiceDays: [], skills: {} },
    settings: { ...cleanSettings({ homeMode: "skills" }), changedAt: at },
    profile: { name: "Alex", photo: "", goalSkill: "", followedSkills: ["crow-pose", "l-sit"], changedAt: at },
  };
  const merged = mergeAll(local, remote);
  assert.equal(merged.settings.homeMode, "skills");
  assert.deepEqual(merged.profile.followedSkills, ["crow-pose", "l-sit"]);
});

test("today's suggestion is the followed skill trained the longest time ago", () => {
  let progress = createEmptyProgress();
  progress = recordSet(progress, "crow-pose", { seconds: 4, score: 90 }, new Date("2026-12-01T10:00:00Z")).progress;
  progress = recordSet(progress, "push-up", { reps: 3, score: 90 }, new Date("2026-12-05T10:00:00Z")).progress;
  // Never practiced comes first.
  assert.equal(suggestedSkill(progress, ["crow-pose", "free-handstand", "front-lever"]), "front-lever");
  // The crow was trained on Dec 1, the handstand way (push-up) on Dec 5.
  assert.equal(suggestedSkill(progress, ["free-handstand", "crow-pose"]), "crow-pose");
  assert.equal(suggestedSkill(progress, []), null);
});
