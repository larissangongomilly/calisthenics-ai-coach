// The way to a goal skill: the goal and all the skills that lead to it.
// Each skill lists its direct steps before (common progressions). The way to a
// goal is every step before it, its steps before, and so on, sorted by level.
// Preliminary, not reviewed by calisthenics experts. See docs/training-plans.md.
import { getSkillPath } from "./path.js";
import { STEPS_BEFORE } from "./steps-before.js";

export { STEPS_BEFORE };

// The skills you can pick as a goal or follow in "My skills": only end goals.
// Steps on the way (tucked, assisted, wall, one-leg, negative, advanced tuck,
// straddle versions and plain exercises like the pike push-up) are trained on
// the way to a goal, but are not offered as a goal of their own.
export const GOAL_SKILLS = [
  // Level 1–2
  "push-up", "frog-stand-straight", "tripod-headstand", "forearm-headstand", "pull-up", "bar-dip",
  // Level 3–4
  "elbow-lever", "l-sit", "free-handstand", "pistol-squat", "dragon-flag", "bar-muscle-up",
  // Level 5–7
  "one-arm-elbow-lever", "v-sit", "back-lever", "ring-muscle-up", "free-handstand-push-up",
  "one-arm-push-up", "human-flag", "front-lever", "press-to-handstand", "one-arm-handstand",
  "one-arm-pull-up", "hefesto", "full-planche", "iron-cross", "planche-push-up",
  "one-arm-front-lever", "one-arm-muscle-up", "manna", "maltese", "victorian",
];

export function isGoalSkill(skillId) {
  return GOAL_SKILLS.includes(skillId);
}


// The ids on the way to a goal, the goal last. Sorted by level, then by path order.
export function goalStepIds(goalId, order) {
  const ids = new Set();
  const visit = (id) => {
    if (ids.has(id)) return;
    ids.add(id);
    for (const before of STEPS_BEFORE[id] ?? []) visit(before);
  };
  visit(goalId);
  return order.filter((id) => ids.has(id) && id !== goalId).concat(goalId);
}

// The way to a goal with the user's progress, or null for an unknown skill.
// next: the first step that is not completed yet (null when the goal is done).
// nextUnlocked: false when the next step is still locked (see path.js).
export function goalPath(progress, goalId) {
  const levels = getSkillPath(progress);
  const skills = levels.flatMap((level) => level.skills);
  const byId = new Map(skills.map((skill) => [skill.id, skill]));
  if (!byId.has(goalId)) {
    return null;
  }
  const steps = goalStepIds(goalId, skills.map((skill) => skill.id)).map((id) => byId.get(id));
  const done = steps.filter((step) => step.completed).length;
  const next = steps.find((step) => !step.completed) ?? null;
  return {
    goal: byId.get(goalId),
    steps,
    done,
    total: steps.length,
    next,
    nextUnlocked: next ? next.unlocked : true,
    completed: !next,
  };
}
