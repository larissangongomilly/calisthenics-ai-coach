import { test } from "node:test";
import assert from "node:assert/strict";
import { STEPS_BEFORE, goalPath } from "../src/goal-path.js";
import { buildSession, cleanPlan } from "../src/plan.js";
import { getSkillPath, isSkillUnlocked } from "../src/path.js";
import { createEmptyProgress, recordSet } from "../src/progress.js";
import { SKILLS, getSkill } from "../src/skills.js";

const ids = (path) => path.steps.map((step) => step.id);

// Completes a skill: its goal reached on two different days.
function complete(progress, id) {
  const skill = getSkill(id);
  const set = skill.measure === "hold" ? { seconds: skill.goal, score: 90 } : { reps: skill.goal, score: 90 };
  progress = recordSet(progress, id, set, new Date("2026-12-01T10:00:00Z")).progress;
  return recordSet(progress, id, set, new Date("2026-12-02T10:00:00Z")).progress;
}

test("every skill has steps before it, and they come earlier on the path", () => {
  const order = SKILLS.map((skill) => skill.id);
  assert.deepEqual(Object.keys(STEPS_BEFORE).sort(), SKILLS.map((skill) => skill.id).sort());
  for (const [id, before] of Object.entries(STEPS_BEFORE)) {
    for (const step of before) {
      assert.ok(getSkill(step), `${id}: unknown step ${step}`);
      assert.ok(getSkill(step).level <= getSkill(id).level, `${id}: ${step} is in a higher level`);
      assert.ok(order.indexOf(step) < order.indexOf(id), `${id}: ${step} comes later on the path`);
    }
  }
});

test("the way to the free handstand", () => {
  const path = goalPath(createEmptyProgress(), "free-handstand");
  assert.deepEqual(ids(path), [
    "push-up", "hollow-body-hold", "tuck-tripod-headstand",
    "pike-push-up", "tripod-headstand", "wall-handstand",
    "free-handstand",
  ]);
  assert.equal(path.done, 0);
  assert.equal(path.next.id, "push-up");
  assert.equal(path.nextUnlocked, true);
  assert.equal(goalPath(createEmptyProgress(), "moon-walk"), null);
});

test("the next step follows the progress and unlocks early when its steps before are done", () => {
  let progress = createEmptyProgress();
  for (const id of ["push-up", "hollow-body-hold", "tuck-tripod-headstand"]) {
    progress = complete(progress, id);
  }
  const path = goalPath(progress, "free-handstand");
  assert.equal(path.done, 3);
  assert.equal(path.next.id, "pike-push-up");
  // Level 2 is still locked (inverted row and crow pose are open), but the
  // pike push-up only needs the push-up, so it is unlocked early.
  assert.equal(path.nextUnlocked, true);
  const levels = getSkillPath(progress);
  assert.equal(levels[1].unlocked, false);
  const level2 = Object.fromEntries(levels[1].skills.map((skill) => [skill.id, skill.unlocked]));
  assert.equal(level2["pike-push-up"], true);
  assert.equal(level2["tripod-headstand"], true);
  assert.equal(level2["pull-up"], false); // needs the inverted row
  assert.equal(isSkillUnlocked(progress, "wall-handstand"), false); // needs the pike push-up too
  // Skills without steps before (pistol squat) only unlock with their level.
  assert.equal(isSkillUnlocked(progress, "pistol-squat"), false);
});

test("a goal with nothing before it is its own only step", () => {
  const path = goalPath(createEmptyProgress(), "crow-pose");
  assert.deepEqual(ids(path), ["crow-pose"]);
  assert.equal(path.completed, false);
  assert.equal(goalPath(complete(createEmptyProgress(), "crow-pose"), "crow-pose").completed, true);
});

test("a training plan practices the next step on the way to the goal", () => {
  const plan = cleanPlan({ ready: true, minutes: 20 });
  const skillOf = (session) => session.items.find((item) => item.block === "skill").id;
  const progress = complete(createEmptyProgress(), "tuck-tripod-headstand");
  // Without a goal day A practices the first open balance skill.
  assert.equal(skillOf(buildSession(progress, plan, { dayType: "A" })), "crow-pose");
  // The way to the free handstand starts with the push-up, on every day.
  for (const dayType of ["A", "C", "P"]) {
    assert.equal(skillOf(buildSession(progress, plan, { dayType, goalSkill: "free-handstand" })), "push-up");
  }
});

test("only end goals can be picked, never a step like tucked or assisted", async () => {
  const { GOAL_SKILLS, isGoalSkill } = await import("../src/goal-path.js");
  const { getSkill } = await import("../src/skills.js");
  for (const id of GOAL_SKILLS) assert.ok(getSkill(id), `${id} is a skill`);
  assert.equal(new Set(GOAL_SKILLS).size, GOAL_SKILLS.length);
  for (const id of GOAL_SKILLS) {
    assert.doesNotMatch(id, /tuck|assisted|wall|one-leg|negative|adv-|straddle/, `${id} is a step, not a goal`);
  }
  for (const id of ["push-up", "pull-up", "elbow-lever", "dragon-flag", "tripod-headstand", "free-handstand", "frog-stand-straight"]) {
    assert.ok(isGoalSkill(id), `${id} is a goal`);
  }
  for (const id of ["wall-handstand", "tuck-dragon-flag", "elbow-lever-assisted", "one-leg-dragon-flag", "crow-pose"]) {
    assert.equal(isGoalSkill(id), false, `${id} is a step`);
  }
});
