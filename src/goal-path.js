// The way to a goal skill: the goal and all the skills that lead to it.
// Each skill lists its direct steps before (common progressions). The way to a
// goal is every step before it, its steps before, and so on, sorted by level.
// Preliminary, not reviewed by calisthenics experts. See docs/training-plans.md.
import { getSkillPath } from "./path.js";

export const STEPS_BEFORE = {
  // Level 1
  "push-up": [], "inverted-row": [], "hollow-body-hold": [], "tuck-tripod-headstand": [], "crow-pose": [],
  // Level 2
  "elbow-lever-assisted": ["crow-pose"],
  "hanging-knee-raise": ["hollow-body-hold"],
  "tuck-l-sit": ["hollow-body-hold", "push-up"],
  "pike-push-up": ["push-up"],
  "tripod-headstand": ["tuck-tripod-headstand"],
  "forearm-headstand": ["tuck-tripod-headstand"],
  "wall-handstand": ["pike-push-up", "hollow-body-hold"],
  "frog-stand-straight": ["crow-pose"],
  "pull-up": ["inverted-row"],
  "bar-dip": ["push-up"],
  // Level 3
  "tuck-dragon-flag": ["hanging-knee-raise"],
  "tuck-back-lever": ["pull-up"],
  "elbow-lever": ["elbow-lever-assisted"],
  "l-sit": ["tuck-l-sit"],
  "archer-push-up": ["push-up"],
  "free-handstand": ["wall-handstand", "tripod-headstand"],
  "tuck-front-lever": ["pull-up", "hanging-knee-raise"],
  "pistol-squat": [],
  "straddle-press-headstand": ["tripod-headstand"],
  // Level 4
  "one-leg-dragon-flag": ["tuck-dragon-flag"],
  "tuck-human-flag": ["pull-up", "pike-push-up"],
  "dragon-flag-negative": ["tuck-dragon-flag"],
  "tuck-planche": ["frog-stand-straight", "bar-dip"],
  "adv-tuck-front-lever": ["tuck-front-lever"],
  "wall-handstand-push-up": ["wall-handstand", "pike-push-up"],
  "dragon-flag": ["one-leg-dragon-flag", "dragon-flag-negative"],
  "bar-muscle-up": ["pull-up", "bar-dip"],
  "headstand-to-handstand": ["straddle-press-headstand", "free-handstand"],
  // Level 5
  "one-arm-elbow-lever": ["elbow-lever"],
  "v-sit": ["l-sit"],
  "adv-tuck-planche": ["tuck-planche"],
  "straddle-front-lever": ["adv-tuck-front-lever"],
  "back-lever": ["tuck-back-lever"],
  "ring-muscle-up": ["bar-muscle-up"],
  "free-handstand-push-up": ["wall-handstand-push-up", "free-handstand"],
  "one-arm-push-up": ["archer-push-up"],
  // Level 6
  "straddle-planche": ["adv-tuck-planche"],
  "human-flag": ["tuck-human-flag"],
  "front-lever": ["straddle-front-lever"],
  "press-to-handstand": ["headstand-to-handstand", "l-sit"],
  "one-arm-handstand": ["free-handstand"],
  "one-arm-pull-up": ["pull-up"],
  hefesto: ["back-lever"],
  // Level 7
  "full-planche": ["straddle-planche"],
  "iron-cross": ["ring-muscle-up"],
  "planche-push-up": ["straddle-planche"],
  "one-arm-front-lever": ["front-lever"],
  "one-arm-muscle-up": ["bar-muscle-up", "one-arm-pull-up"],
  manna: ["v-sit"],
  maltese: ["full-planche"],
  victorian: ["back-lever"],
};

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
// nextUnlocked: false when the next step is in a level that is still locked.
export function goalPath(progress, goalId) {
  const levels = getSkillPath(progress);
  const skills = levels.flatMap((level) => level.skills.map((skill) => ({ ...skill, unlocked: level.unlocked })));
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
