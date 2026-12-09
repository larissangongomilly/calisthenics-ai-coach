import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PLAN_MINUTES,
  addSession,
  buildFocusSession,
  buildSession,
  buildWorkout,
  cleanPlan,
  focusBlocker,
  estimateMinutes,
  nextDayType,
  planSkills,
  sessionsThisWeek,
  skillNeeds,
  targetFor,
} from "../src/plan.js";
import { DRILLS } from "../src/drills.js";
import { createDemoProgress } from "../src/demo.js";
import { createEmptyProgress } from "../src/progress.js";
import { getSkill } from "../src/skills.js";
import { isSkillUnlocked } from "../src/path.js";

const NOW = new Date("2026-12-09T10:00:00Z");
const ALL_GEAR = ["bar", "parallettes", "rings", "bench"];
const plan = (changes = {}) => cleanPlan({ ready: true, ...changes });
const skillsOf = (session) => session.items.filter((item) => item.type === "skill");

test("every session length fits the chosen minutes", () => {
  for (const progress of [createEmptyProgress(), createDemoProgress(NOW)]) {
    for (const equipment of [[], ALL_GEAR]) {
      for (const minutes of PLAN_MINUTES) {
        for (const dayType of ["A", "B", "C", "P"]) {
          const session = buildSession(progress, plan({ minutes, equipment }), { dayType });
          const estimate = estimateMinutes(session);
          assert.ok(estimate >= minutes * 0.85 && estimate <= minutes + 1, `${minutes} min, day ${dayType}: ${estimate} min`);
        }
      }
    }
  }
});

test("a session starts with a warm-up and ends with stretching", () => {
  const session = buildSession(createEmptyProgress(), plan({ minutes: 20 }), { dayType: "A" });
  const blocks = session.items.map((item) => item.block);
  assert.equal(blocks[0], "warmup");
  assert.equal(blocks.at(-1), "stretch");
  assert.deepEqual([...new Set(blocks)], ["warmup", "skill", "strength", "stretch"]);
  assert.ok(session.items.every((item) => item.type === "skill" || DRILLS[item.id]));
});

test("a beginner practices the tucked tripod headstand, then the crow on day C", () => {
  const beginner = createEmptyProgress();
  assert.equal(skillsOf(buildSession(beginner, plan(), { dayType: "A" }))[0].id, "tuck-tripod-headstand");
  assert.equal(skillsOf(buildSession(beginner, plan(), { dayType: "C" }))[0].id, "crow-pose");
});

test("only unlocked skills, with the user's equipment and without a coach", () => {
  for (const equipment of [[], ["bar"], ALL_GEAR]) {
    for (const dayType of ["A", "B", "C", "P"]) {
      const session = buildSession(createDemoProgress(NOW), plan({ minutes: 60, equipment }), { dayType });
      for (const item of skillsOf(session)) {
        const skill = getSkill(item.id);
        assert.ok(isSkillUnlocked(createDemoProgress(NOW), item.id), `${item.id} is locked`);
        assert.ok(!skill.coachRequired, item.id);
        const needs = skillNeeds(item.id);
        assert.ok(needs === null || equipment.includes(needs), `${item.id} needs ${needs}`);
      }
    }
  }
  assert.ok(planSkills().every((skill) => !skill.coachRequired && skillNeeds(skill.id) !== "pole"));
});

test("without a bar or rings day B becomes push and core", () => {
  assert.equal(nextDayType(plan({ sessions: ["2026-12-01"] })), "P");
  assert.equal(nextDayType(plan({ sessions: ["2026-12-01"], equipment: ["bar"] })), "B");
});

test("the day types rotate after every session", () => {
  let p = plan({ equipment: ["bar"] });
  const days = [];
  for (let i = 0; i < 4; i += 1) {
    days.push(nextDayType(p));
    p = addSession(p, NOW);
  }
  assert.deepEqual(days, ["A", "B", "C", "A"]);
  assert.deepEqual(
    [0, 1, 2].map((n) => nextDayType(plan({ daysPerWeek: 2, equipment: ["bar"], sessions: Array(n).fill("2026-12-01") }))),
    ["A", "B", "A"]
  );
  assert.equal(sessionsThisWeek(p, NOW), 4);
  assert.equal(sessionsThisWeek(p, new Date("2026-12-16T10:00:00Z")), 0);
});

test("the goal skill is practiced when it fits the day", () => {
  const session = buildSession(createDemoProgress(NOW), plan(), { dayType: "A", goalSkill: "forearm-headstand" });
  assert.equal(skillsOf(session)[0].id, "forearm-headstand");
});

test("exercises with the same camera view follow each other", () => {
  const session = buildSession(createDemoProgress(NOW), plan({ minutes: 60, equipment: ALL_GEAR }), { dayType: "B" });
  const views = skillsOf(session).map((item) => getSkill(item.id).camera);
  const changes = views.filter((view, i) => i > 0 && view !== views[i - 1]).length;
  assert.equal(changes, new Set(views).size - 1, `views: ${views.join(", ")}`);
});

test("targets grow from the best set up to the goal", () => {
  const pushUp = getSkill("push-up"); // goal 5 reps
  assert.equal(targetFor(pushUp, undefined), 3); // practice minimum
  assert.equal(targetFor(pushUp, { bestReps: 3 }), 4);
  assert.equal(targetFor(pushUp, { bestReps: 9 }), 5);
  assert.equal(targetFor(pushUp, { bestReps: 2, completedAt: "2026-11-01T10:00:00Z" }), 5);
});

test("plan settings are cleaned", () => {
  const clean = cleanPlan({ minutes: 45, daysPerWeek: 9, equipment: ["bar", "car"], sessions: ["x", "2026-12-01"], ready: "yes" });
  assert.deepEqual(clean, { ready: false, minutes: 15, daysPerWeek: 3, equipment: ["bar"], sessions: ["2026-12-01"] });
});

test("a focus session practices the next step and supports it with the way there", () => {
  const session = buildFocusSession(createDemoProgress(NOW), plan({ minutes: 30 }), "free-handstand");
  assert.equal(session.dayType, "F");
  assert.equal(session.name, "Free handstand focus");
  const practice = skillsOf(session).filter((item) => item.block === "skill");
  assert.deepEqual(practice.map((item) => item.id), ["tripod-headstand"]);
  const support = skillsOf(session).filter((item) => item.block === "support").map((item) => item.id);
  assert.equal(support[0], "wall-handstand");
  assert.ok(support.includes("pike-push-up"));
  // Handstand work starts the warm-up with the wrists and the stretching with them too.
  assert.equal(session.items.find((item) => item.block === "warmup" && item.id !== "jumping-jacks").id, "wrist-circles");
  assert.equal(session.items.find((item) => item.block === "stretch").id, "wrist-stretch");
});

test("focus sessions fit the chosen minutes", () => {
  for (const progress of [createEmptyProgress(), createDemoProgress(NOW)]) {
    for (const goal of ["free-handstand", "crow-pose", "bar-muscle-up", "front-lever", "l-sit"]) {
      for (const minutes of PLAN_MINUTES) {
        const session = buildFocusSession(progress, plan({ minutes, equipment: ALL_GEAR }), goal);
        const estimate = estimateMinutes(session);
        assert.ok(estimate >= minutes * 0.8 && estimate <= minutes + 1, `${goal}, ${minutes} min: ${estimate} min`);
      }
    }
  }
});

test("a focus session needs the skill's equipment and a step that can be trained", () => {
  const floor = plan();
  assert.equal(focusBlocker(createEmptyProgress(), floor, "front-lever"), "Needs a pull-up bar.");
  assert.equal(buildFocusSession(createEmptyProgress(), floor, "front-lever"), null);
  assert.equal(focusBlocker(createEmptyProgress(), floor, "pistol-squat"), "Unlocks with level 3.");
  assert.equal(focusBlocker(createEmptyProgress(), floor, "iron-cross"), "Only with a qualified coach.");
  assert.equal(focusBlocker(createEmptyProgress(), floor, "free-handstand"), null);
});

test("a workout only uses skills the user can do, mixed and fitting the minutes", () => {
  const demo = createDemoProgress(NOW);
  for (const minutes of PLAN_MINUTES) {
    const session = buildWorkout(demo, plan({ equipment: ["bar", "parallettes"] }), minutes);
    assert.equal(session.dayType, "W");
    assert.equal(session.beginner, false);
    for (const item of skillsOf(session)) {
      assert.ok(demo.skills[item.id]?.completedAt, `${item.id} is not completed`);
      assert.equal(item.block, "workout");
      // 80 % of the best set, at least the goal
      const skill = getSkill(item.id);
      assert.ok(item.target >= skill.goal);
    }
    const estimate = estimateMinutes(session);
    assert.ok(estimate >= minutes * 0.85 && estimate <= minutes + 1, `${minutes} min: ${estimate} min`);
  }
  const short = buildWorkout(demo, plan({ equipment: ["bar"] }), 30);
  const families = new Set(skillsOf(short).map((item) => getSkill(item.id).id));
  assert.ok(families.size >= 3);
  assert.deepEqual(short.items.at(0).block, "warmup");
  assert.deepEqual(short.items.at(-1).block, "stretch");
});

test("beginners get the easiest open skills in a workout", () => {
  const session = buildWorkout(createEmptyProgress(), plan(), 15);
  assert.equal(session.beginner, true);
  assert.ok(skillsOf(session).length >= 3);
  assert.equal(skillsOf(session)[0].id, "push-up");
});
