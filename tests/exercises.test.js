import { test } from "node:test";
import assert from "node:assert/strict";
import { EXERCISES, getExercise } from "../src/exercises.js";
import { SKILLS, getPracticeMinimum } from "../src/skills.js";
import { createTracker } from "../src/tracker.js";
import { HANG, SUPPORT, handstand, hollow, plank, pose, pullUp } from "./helpers/fake-pose.js";

// Feeds a list of poses into a tracker, 33 ms apart (about 30 frames per second).
function run(tracker, poses, start = 0) {
  let frame;
  poses.forEach((p, i) => {
    frame = tracker.update(p, start + i * 33);
  });
  return frame;
}

test("every skill has camera rules, a goal and a matching measure", () => {
  for (const skill of SKILLS) {
    const exercise = EXERCISES[skill.id];
    assert.ok(exercise, `${skill.id} has rules`);
    assert.equal(exercise.measure, skill.measure, `${skill.id} measure`);
    assert.ok(Number.isInteger(skill.goal) && skill.goal > 0, `${skill.id} goal`);
  }
  assert.equal(Object.keys(EXERCISES).length, SKILLS.length);
  assert.deepEqual(SKILLS.filter((s) => !s.beta).map((s) => s.id), ["push-up"]);
});

test("practice minimum is half the goal, rounded up", () => {
  assert.equal(getPracticeMinimum({ goal: 5 }), 3);
  assert.equal(getPracticeMinimum({ goal: 30 }), 15);
  assert.equal(getPracticeMinimum({ goal: 1 }), 1);
});

test("no rule crashes on random poses", () => {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const point = () => ({ x: random(), y: random() });
  for (const skill of SKILLS) {
    const tracker = createTracker(getExercise(skill.id));
    for (let i = 0; i < 200; i += 1) {
      const frame = tracker.update(
        pose({ shoulder: point(), elbow: point(), wrist: point(), hip: point(), knee: point(), ankle: point() }),
        i * 33
      );
      assert.equal(typeof frame.text, "string", skill.id);
      assert.ok(frame.text.length > 0, skill.id);
    }
    assert.ok(Number.isFinite(tracker.summary().score), skill.id);
  }
});

test("push-up: counts full reps, ignores shallow ones and knee push-ups", () => {
  const tracker = createTracker(getExercise("push-up"));
  const rep = [170, 150, 130, 110, 90, 80, 90, 110, 130, 150, 170].map((a) => pose(plank(a)));
  let frame = run(tracker, [...rep, ...rep, ...rep]);
  assert.equal(frame.reps, 3);

  frame = run(tracker, [170, 150, 130, 110, 130, 150, 170].map((a) => pose(plank(a))), 5000);
  assert.equal(frame.reps, 3, "shallow rep is not counted");

  frame = tracker.update(pose(plank(170, 0, true)), 9000);
  assert.match(frame.state, /^position:Knees down/);

  const summary = tracker.summary();
  assert.equal(summary.score, 100);
  assert.ok(summary.errors.some((e) => e.includes("full range")));
});

test("push-up: works on a phone in portrait mode", () => {
  const phone = { width: 720, height: 1280 };
  const frames = (angles) => angles.map((a) => pose(plank(a, 0, false, phone), phone));
  const tracker = createTracker(getExercise("push-up"));

  // Good reps with arms almost (not fully) locked at the top count.
  const goodRep = [165, 150, 130, 110, 90, 80, 90, 110, 130, 150, 165];
  let frame = run(tracker, frames([...goodRep, ...goodRep]));
  assert.equal(frame.reps, 2);

  // A shallow rep (only down to 120 degrees) does not count.
  frame = run(tracker, frames([165, 150, 135, 120, 135, 150, 165]), 5000);
  assert.equal(frame.reps, 2);
  assert.ok(tracker.summary().errors.some((e) => e.includes("full range")));
});

test("push-up: a deep rep stays in position at the bottom", () => {
  const tracker = createTracker(getExercise("push-up"));
  assert.equal(tracker.update(pose(plank(50)), 0).inPosition, true);
});

test("push-up: sagging and high hips are detected", () => {
  const tracker = createTracker(getExercise("push-up"));
  let frame = run(tracker, Array(40).fill(pose(plank(170, 0.09))));
  assert.equal(frame.state, "sagging");
  frame = tracker.update(pose(plank(170, -0.08)), 5000);
  assert.equal(frame.state, "high");
  assert.ok(tracker.summary().errors.some((e) => e.startsWith("Hips sagged")));
  assert.ok(tracker.summary().score < 100);
});

test("hollow body hold: times the hold and spots low legs", () => {
  const tracker = createTracker(getExercise("hollow-body-hold"));
  let frame = run(tracker, Array(400).fill(pose(hollow(25))));
  assert.equal(frame.state, "good");
  assert.ok(frame.bestHoldSeconds >= 12 && frame.bestHoldSeconds <= 14);

  frame = tracker.update(pose(hollow(10)), 400 * 33);
  assert.equal(frame.state, "legs-low");

  frame = tracker.update(pose(hollow(-5)), 401 * 33);
  assert.equal(frame.inPosition, false);
  assert.ok(tracker.summary().seconds >= 12, "best hold is kept after leaving the position");
});

test("handstand: straight line is good, banana shape is not, plank is no handstand", () => {
  const tracker = createTracker(getExercise("free-handstand"));
  assert.equal(tracker.update(pose(handstand()), 0).state, "good");
  assert.equal(tracker.update(pose(handstand(0.12)), 33).state, "line");
  assert.equal(tracker.update(pose(plank(170)), 66).inPosition, false);
});

test("muscle-up counts each move from hang to support", () => {
  const tracker = createTracker(getExercise("bar-muscle-up"));
  const frame = run(tracker, [HANG, HANG, SUPPORT, SUPPORT, HANG, SUPPORT].map((p) => pose(p)));
  assert.equal(frame.reps, 2);
});

test("pull-up counts a full rep", () => {
  const tracker = createTracker(getExercise("pull-up"));
  const frame = run(tracker, [175, 150, 120, 90, 60, 90, 120, 150, 175].map((a) => pose(pullUp(a))));
  assert.equal(frame.reps, 1);
});

test("strictness: easy counts slightly shallower reps", () => {
  const shallow = [170, 150, 130, 110, 95, 110, 130, 150, 170].map((a) => pose(plank(a)));
  assert.equal(run(createTracker(getExercise("push-up")), shallow).reps, 0, "normal: 95 degrees is not deep enough");
  assert.equal(run(createTracker(getExercise("push-up"), { strictness: "easy" }), shallow).reps, 1);
});

test("strictness: strict only counts reps with good form", () => {
  const sagging = [170, 150, 130, 110, 90, 80, 90, 110, 130, 150, 170].map((a) => pose(plank(a, 0.09)));
  const good = [170, 150, 130, 110, 90, 80, 90, 110, 130, 150, 170].map((a) => pose(plank(a)));
  const normal = createTracker(getExercise("push-up"));
  assert.equal(run(normal, sagging).reps, 1);

  const strict = createTracker(getExercise("push-up"), { strictness: "strict" });
  let frame = run(strict, sagging);
  assert.equal(frame.reps, 0);
  frame = run(strict, good, 5000);
  assert.equal(frame.reps, 1);
  assert.ok(strict.summary().errors.some((e) => e.includes("strict mode")));
});

test("strictness: strict hold time only runs with good form", () => {
  const strict = createTracker(getExercise("hollow-body-hold"), { strictness: "strict" });
  const frame = run(strict, [...Array(100).fill(pose(hollow(10))), ...Array(100).fill(pose(hollow(25)))]);
  assert.ok(frame.bestHoldSeconds >= 2 && frame.bestHoldSeconds <= 4, String(frame.bestHoldSeconds));
});

// Frog stand from the side: straight arms, knees on the arms, feet lifted by feetLift.
function frogStand(feetLift) {
  return {
    wrist: { x: 0.5, y: 0.9 },
    elbow: { x: 0.5, y: 0.8 },
    shoulder: { x: 0.5, y: 0.7 },
    hip: { x: 0.6, y: 0.65 },
    knee: { x: 0.56, y: 0.76 },
    ankle: { x: 0.68, y: 0.9 - feetLift },
  };
}

test("frog stand: feet resting on the floor are not a frog stand", () => {
  const tracker = createTracker(getExercise("frog-stand-straight"));
  assert.equal(tracker.update(pose(frogStand(0.02)), 0).inPosition, false);
  assert.equal(tracker.update(pose(frogStand(0.12)), 33).inPosition, true);
});

test("hold time starts only once the position is steady", () => {
  const tracker = createTracker(getExercise("frog-stand-straight"));
  // Feet up for 0.4 s, then down: no time counted.
  let frame = run(tracker, Array(12).fill(pose(frogStand(0.12))));
  assert.equal(frame.bestHoldSeconds, 0);
  run(tracker, [pose(frogStand(0))], 12 * 33);
  // Feet up for 2 s: about 1.5 s count (the first 0.5 s only confirm the position).
  frame = run(tracker, Array(61).fill(pose(frogStand(0.12))), 13 * 33);
  assert.equal(frame.holdSeconds, 1);
  assert.ok(tracker.summary().seconds >= 1);
});

// Headstands from the side: head down, hips over the shoulders.
const TRIPOD = {
  wrist: { x: 0.6, y: 0.9 },
  elbow: { x: 0.6, y: 0.78 },
  shoulder: { x: 0.48, y: 0.78 },
  hip: { x: 0.48, y: 0.5 },
  knee: { x: 0.48, y: 0.35 },
  ankle: { x: 0.48, y: 0.2 },
};
const FOREARM = { ...TRIPOD, shoulder: { x: 0.48, y: 0.72 }, elbow: { x: 0.56, y: 0.9 }, wrist: { x: 0.44, y: 0.9 } };
const TUCKED_TRIPOD = { ...TRIPOD, knee: { x: 0.6, y: 0.45 }, ankle: { x: 0.56, y: 0.6 } };

test("headstands: tripod, forearm and tucked are told apart from a handstand", () => {
  const tripod = createTracker(getExercise("tripod-headstand"));
  assert.equal(tripod.update(pose(TRIPOD), 0).state, "good");
  assert.equal(tripod.update(pose(handstand()), 33).inPosition, false, "straight arms are a handstand");

  const forearm = createTracker(getExercise("forearm-headstand"));
  assert.equal(forearm.update(pose(FOREARM), 0).state, "good");
  assert.equal(forearm.update(pose(TRIPOD), 33).inPosition, false, "hands, not forearms, on the floor");

  const tucked = createTracker(getExercise("tuck-tripod-headstand"));
  assert.equal(tucked.update(pose(TUCKED_TRIPOD), 0).state, "good");
});

test("headstand to handstand counts the push from head to hands", () => {
  const tracker = createTracker(getExercise("headstand-to-handstand"));
  const frame = run(tracker, [...Array(5).fill(pose(TRIPOD)), ...Array(5).fill(pose(handstand())), ...Array(5).fill(pose(TRIPOD))]);
  assert.equal(frame.reps, 1);
});
