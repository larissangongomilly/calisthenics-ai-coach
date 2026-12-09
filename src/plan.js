// Training plans: builds today's session from the user's level, progress,
// equipment and time (see docs/training-plans.md). All rules and numbers of
// the plans live here. Not reviewed by calisthenics experts.
import { DRILLS } from "./drills.js";
import { getFigureEquipment } from "./figures.js";
import { getSkillPath } from "./path.js";
import { goalPath } from "./goal-path.js";
import { toBerlinDay } from "./progress.js";
import { SKILLS, getPracticeMinimum, getSkill } from "./skills.js";
import { weekNumber } from "./streak.js";

const PLAN_KEY = "plan";

export const PLAN_MINUTES = [10, 15, 20, 30, 60];
export const PLAN_DAYS = [2, 3, 4, 5]; // sessions per week
export const EQUIPMENT = ["bar", "parallettes", "rings", "bench"]; // the floor and a wall are always there

export const DEFAULT_PLAN = Object.freeze({
  ready: false, // the user saved their plan settings once
  minutes: 15,
  daysPerWeek: 3,
  equipment: [],
  sessions: [], // Berlin days of finished sessions, newest last
});
const MAX_SESSIONS = 60;

// Minutes per block: warm-up, skill practice, strength, stretching.
const BLOCKS = {
  10: [2, 0, 6, 2],
  15: [3, 4, 6, 2],
  20: [3, 5, 9, 3],
  30: [5, 8, 12, 5],
  60: [10, 15, 25, 10],
};

// Skill families. Skills that are not listed (flags, coach skills) are never planned.
const FAMILIES = {
  balance: [
    "tuck-tripod-headstand", "crow-pose", "tripod-headstand", "forearm-headstand", "wall-handstand",
    "frog-stand-straight", "elbow-lever-assisted", "elbow-lever", "free-handstand", "straddle-press-headstand",
    "headstand-to-handstand", "one-arm-elbow-lever", "press-to-handstand", "one-arm-handstand",
  ],
  push: [
    "push-up", "pike-push-up", "bar-dip", "archer-push-up", "wall-handstand-push-up", "tuck-planche",
    "free-handstand-push-up", "adv-tuck-planche", "one-arm-push-up", "straddle-planche", "full-planche",
    "planche-push-up",
  ],
  pull: [
    "inverted-row", "pull-up", "tuck-back-lever", "tuck-front-lever", "adv-tuck-front-lever", "bar-muscle-up",
    "straddle-front-lever", "back-lever", "ring-muscle-up", "front-lever", "one-arm-pull-up",
    "one-arm-front-lever",
  ],
  core: [
    "hollow-body-hold", "hanging-knee-raise", "tuck-l-sit", "tuck-dragon-flag", "l-sit", "one-leg-dragon-flag",
    "dragon-flag-negative", "dragon-flag", "v-sit", "manna",
  ],
  legs: ["pistol-squat"],
};

// Each day: a name, the family for skill practice, the families for strength.
export const DAY_TYPES = {
  A: { name: "Balance and push", skill: "balance", strength: ["push", "core"] },
  B: { name: "Pull and core", skill: "pull", strength: ["pull", "core"] },
  C: { name: "Full body", skill: "balance", strength: ["core", "legs", "push"] },
  // Day B without a bar or rings
  P: { name: "Push and core", skill: "push", strength: ["push", "core"] },
};

const WARMUP_ORDER = {
  wristsFirst: ["jumping-jacks", "wrist-circles", "wrist-rocks", "arm-circles", "scapula-push-ups", "cat-cow", "hip-circles", "deep-squat", "leg-swings"],
  shouldersFirst: ["jumping-jacks", "arm-circles", "scapula-push-ups", "wrist-circles", "cat-cow", "hip-circles", "leg-swings", "deep-squat", "wrist-rocks"],
};
const STRETCH_ORDER = ["pike-stretch", "wrist-stretch", "childs-pose", "shoulder-stretch", "hip-flexor-stretch", "cobra", "deep-breaths"];

// Equipment of a skill, from its figure.
const NEEDS = {
  bar12: "bar", bar40: "bar", lowbar: "bar", par: "parallettes", dip: "parallettes", bench: "bench",
  rings44: "rings", rings54: "rings", ringsPair: "rings", cross: "rings", pole: "pole",
};

export function skillNeeds(skillId) {
  return NEEDS[getFigureEquipment(skillId)] ?? null;
}

function familyOf(skillId) {
  return Object.keys(FAMILIES).find((family) => FAMILIES[family].includes(skillId)) ?? null;
}

// ---------- Settings and sessions ----------

export function cleanPlan(raw) {
  const data = raw && typeof raw === "object" ? raw : {};
  const d = DEFAULT_PLAN;
  return {
    ready: data.ready === true,
    minutes: PLAN_MINUTES.includes(data.minutes) ? data.minutes : d.minutes,
    daysPerWeek: PLAN_DAYS.includes(data.daysPerWeek) ? data.daysPerWeek : d.daysPerWeek,
    equipment: Array.isArray(data.equipment) ? EQUIPMENT.filter((item) => data.equipment.includes(item)) : [],
    sessions: Array.isArray(data.sessions)
      ? data.sessions.filter((day) => typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)).slice(-MAX_SESSIONS)
      : [],
  };
}

export function loadPlan(storage = globalThis.localStorage) {
  try {
    return cleanPlan(JSON.parse(storage.getItem(PLAN_KEY)));
  } catch {
    return cleanPlan(null);
  }
}

export function savePlan(plan, storage = globalThis.localStorage) {
  const clean = cleanPlan(plan);
  try {
    storage.setItem(PLAN_KEY, JSON.stringify(clean));
  } catch {
    // Storage full or blocked: the plan still works for this visit.
  }
  return clean;
}

// Adds a finished session (counts for the week and moves to the next day type).
export function addSession(plan, now = new Date()) {
  return cleanPlan({ ...plan, sessions: [...plan.sessions, toBerlinDay(now)] });
}

export function sessionsThisWeek(plan, now = new Date()) {
  const week = weekNumber(toBerlinDay(now));
  return plan.sessions.filter((day) => weekNumber(day) === week).length;
}

// The day type of the next session: the days rotate after every session.
export function nextDayType(plan) {
  const hasPull = plan.equipment.includes("bar") || plan.equipment.includes("rings");
  const cycle = plan.daysPerWeek === 2 ? ["A", "B"] : ["A", "B", "C"];
  const type = cycle[plan.sessions.length % cycle.length];
  return type === "B" && !hasPull ? "P" : type;
}

// ---------- Building a session ----------

function canDo(skill, equipment) {
  if (skill.coachRequired || !skill.evaluable || !familyOf(skill.id)) return false;
  const needs = skillNeeds(skill.id);
  return needs === null || equipment.includes(needs);
}

function bestOf(skill, entry) {
  return skill.measure === "hold" ? entry?.bestSeconds ?? 0 : entry?.bestReps ?? 0;
}

// Reps or seconds per set: a little more than the best so far, up to the goal.
export function targetFor(skill, entry) {
  if (entry?.completedAt) return skill.goal;
  const step = skill.measure === "hold" ? 2 : 1;
  return Math.min(skill.goal, Math.max(getPracticeMinimum(skill), bestOf(skill, entry) + step));
}

// Seconds one set takes, without the rest.
function workSeconds(skill, target) {
  return skill.measure === "hold" ? target + 5 : target * 3 + 5;
}

const SETUP_SECONDS = 20; // getting into position for a new exercise

function exerciseSeconds(skill, target, sets, restSeconds) {
  return SETUP_SECONDS + sets * workSeconds(skill, target) + (sets - 1) * restSeconds;
}

// Drills in their order until the block is full. In long sessions every
// drill gets longer (up to twice as long) when the list is too short.
function drillsFor(order, seconds) {
  const items = [];
  let used = 0;
  for (const id of order) {
    if (used + DRILLS[id].seconds > seconds + 10) continue;
    items.push({ type: "drill", id, seconds: DRILLS[id].seconds });
    used += DRILLS[id].seconds;
    if (used >= seconds) break;
  }
  const stretch = Math.min(2, seconds / Math.max(used, 1));
  if (stretch > 1.2) {
    for (const item of items) {
      item.seconds = Math.round((item.seconds * stretch) / 15) * 15;
    }
  }
  return items;
}

// The skill practice item: as many sets as fit into the block (2 to maxSets).
function practiceItem(skill, target, seconds, restSeconds, maxSets) {
  let sets = 2;
  while (sets < maxSets && exerciseSeconds(skill, target, sets + 1, restSeconds) <= seconds) {
    sets += 1;
  }
  return { type: "skill", id: skill.id, sets, target, restSeconds, block: "skill" };
}

// Fills a block with exercises in the order of the candidates. When time is
// left (few skills unlocked yet), the exercises get more sets, up to 5.
function fillBlock(candidates, seconds, { sets, restSeconds, targetOf, block }) {
  const items = [];
  const cost = (item) => exerciseSeconds(getSkill(item.id), item.target, item.sets, restSeconds) + restSeconds;
  const used = () => items.reduce((sum, item) => sum + cost(item), 0);
  for (const skill of new Set(candidates)) {
    const item = { type: "skill", id: skill.id, sets, target: targetOf(skill), restSeconds, block };
    if (items.length === 0 || used() + cost(item) <= seconds) {
      items.push(item);
    }
  }
  for (let grew = true; grew; ) {
    grew = false;
    for (const item of items) {
      const bigger = { ...item, sets: item.sets + 1 };
      if (bigger.sets <= 5 && used() - cost(item) + cost(bigger) <= seconds) {
        item.sets += 1;
        grew = true;
      }
    }
  }
  return items;
}

// Fewer camera moves: start with the camera view of the skill practice, then group by view.
function groupByCamera(firstItem, items) {
  const views = firstItem ? [getSkill(firstItem.id).camera] : [];
  for (const item of items) {
    const view = getSkill(item.id).camera;
    if (!views.includes(view)) views.push(view);
  }
  return [...items].sort((a, b) => views.indexOf(getSkill(a.id).camera) - views.indexOf(getSkill(b.id).camera));
}

function sessionShape(minutes) {
  const [warmMin, skillMin, strengthMin, stretchMin] = BLOCKS[minutes];
  return {
    warmMin,
    skillMin,
    strengthMin,
    stretchMin,
    sets: minutes <= 15 ? 2 : 3,
    restSeconds: minutes <= 15 ? 45 : minutes <= 30 ? 60 : 90,
    maxSets: minutes >= 60 ? 8 : 6,
  };
}

// Builds today's session.
// progress: see progress.js. plan: see cleanPlan. goalSkill: the profile's goal (optional).
// Returns { dayType, name, minutes, items }, items in the order they run:
//   { type: "drill", id, seconds, block }
//   { type: "skill", id, sets, target, restSeconds, block }
export function buildSession(progress, plan, { goalSkill = null, dayType = nextDayType(plan) } = {}) {
  const day = DAY_TYPES[dayType];
  const { warmMin, skillMin, strengthMin, stretchMin, sets, restSeconds, maxSets } = sessionShape(plan.minutes);

  // Skills the user can train today: unlocked (see path.js), right equipment.
  const path = getSkillPath(progress);
  const unlocked = path.flatMap((level) => level.skills).filter((skill) => skill.unlocked);
  const available = unlocked.filter((skill) => canDo(skill, plan.equipment));
  const entryOf = (skill) => progress.skills[skill.id];
  const open = (skill) => !entryOf(skill)?.completedAt;

  // Skill practice: the next step on the way to the user's goal (see goal-path.js),
  // else the first open skill of the day's family. Without a skill of that family
  // (no equipment for it), practice balance or push instead.
  const familyName = [day.skill, "balance", "push"].find((name) => available.some((skill) => familyOf(skill.id) === name));
  const family = available.filter((skill) => familyOf(skill.id) === familyName);
  const nextStep = goalSkill ? goalPath(progress, goalSkill)?.next : null;
  const goal = nextStep ? available.find((skill) => skill.id === nextStep.id) : undefined;
  const openInFamily = family.filter(open);
  // Day C practices the second open skill of the family, for some variety.
  const pick = dayType === "C" && openInFamily.length > 1 ? openInFamily[1] : openInFamily[0];
  const focus = goal ?? pick ?? family.at(-1) ?? null;

  const items = drillsFor(day.skill === "pull" ? WARMUP_ORDER.shouldersFirst : WARMUP_ORDER.wristsFirst, warmMin * 60)
    .map((item) => ({ ...item, block: "warmup" }));

  const skillItems = focus && skillMin > 0
    ? [practiceItem(focus, targetFor(focus, entryOf(focus)), skillMin * 60, restSeconds, maxSets)]
    : [];

  // Strength: open skills of the day's families first (easiest first), then
  // completed ones (hardest first), then skills of other families.
  const inDay = (skill) => day.strength.includes(familyOf(skill.id));
  const notFocus = (skill) => !(skillMin > 0 && skill.id === focus?.id);
  const strengthSkills = available.filter((skill) => inDay(skill) && notFocus(skill));
  const otherSkills = available.filter((skill) => !inDay(skill) && notFocus(skill));
  const candidates = [
    ...(skillMin === 0 && focus ? [focus] : []), // short sessions train the focus skill as strength work
    ...strengthSkills.filter(open),
    ...strengthSkills.filter((skill) => !open(skill)).reverse(),
    ...otherSkills.filter(open),
    ...otherSkills.filter((skill) => !open(skill)).reverse(),
  ];
  const strength = groupByCamera(
    skillItems[0],
    fillBlock(candidates, strengthMin * 60, { sets, restSeconds, targetOf: (skill) => targetFor(skill, entryOf(skill)), block: "strength" })
  );

  const stretches = drillsFor(STRETCH_ORDER, stretchMin * 60).map((item) => ({ ...item, block: "stretch" }));

  return {
    dayType,
    name: day.name,
    minutes: plan.minutes,
    items: [...items, ...skillItems, ...strength, ...stretches],
  };
}

// Estimated length of a session in minutes.
export function estimateMinutes(session) {
  let seconds = 0;
  for (const item of session.items) {
    if (item.type === "drill") {
      seconds += item.seconds;
    } else {
      const skill = getSkill(item.id);
      seconds += exerciseSeconds(skill, item.target, item.sets, item.restSeconds) + item.restSeconds;
    }
  }
  return Math.round(seconds / 60);
}

// Every skill the plans can use (for tests and the voice lines).
export function planSkills() {
  return SKILLS.filter((skill) => familyOf(skill.id));
}

// ---------- Focus sessions: training for one skill ----------

// Stretches that come first in a focus session, by the family of the skill.
const FOCUS_STRETCH = {
  balance: ["wrist-stretch", "shoulder-stretch", "pike-stretch"],
  push: ["wrist-stretch", "shoulder-stretch", "cobra"],
  pull: ["shoulder-stretch", "childs-pose", "cobra"],
  core: ["cobra", "hip-flexor-stretch", "pike-stretch"],
  legs: ["hip-flexor-stretch", "pike-stretch", "deep-breaths"],
};

// Skills a focus session can use: not coach-only, with camera rules and the
// right equipment. The family does not matter here.
function canTrain(skill, equipment) {
  if (skill.coachRequired || !skill.evaluable) return false;
  const needs = skillNeeds(skill.id);
  return needs === null || equipment.includes(needs);
}

// True when a focus session can be built for the skill (shows the button).
export function canFocus(skillId) {
  const skill = getSkill(skillId);
  return Boolean(skill) && !skill.coachRequired && skill.evaluable;
}

const EQUIPMENT_NAMES = { bar: "a pull-up bar", parallettes: "parallettes or dip bars", rings: "rings", bench: "a bench", pole: "a pole" };

// Why no focus session can be built for the skill, or null when it can:
// "Needs a pull-up bar." / "Unlocks with level 3."
export function focusBlocker(progress, plan, skillId) {
  if (!canFocus(skillId)) return "Only with a qualified coach.";
  const needs = skillNeeds(skillId);
  if (needs && !plan.equipment.includes(needs)) return `Needs ${EQUIPMENT_NAMES[needs] ?? needs}.`;
  const path = goalPath(progress, skillId);
  if (!path.steps.some((step) => step.unlocked && canTrain(step, plan.equipment))) {
    return `Unlocks with level ${path.goal.level}.`;
  }
  return null;
}

// A session for one skill (see docs/training-plans.md):
//   skill practice: the next step on the way to the skill,
//   support: the other unlocked steps on the way (open ones first, then
//     completed ones to keep them), then other skills of the same family,
//   warm-up and stretching chosen for the skill.
// Returns null when no step can be trained yet, or when the skill needs
// equipment the user does not have (see focusBlocker for the reason).
export function buildFocusSession(progress, plan, skillId) {
  const path = goalPath(progress, skillId);
  if (!path || focusBlocker(progress, plan, skillId)) return null;
  const { warmMin, skillMin, strengthMin, stretchMin, sets, restSeconds, maxSets } = sessionShape(plan.minutes);
  const entryOf = (skill) => progress.skills[skill.id];
  const targetOf = (skill) => targetFor(skill, entryOf(skill));
  const trainable = (skill) => skill.unlocked && canTrain(skill, plan.equipment);

  const steps = path.steps.filter(trainable);
  if (steps.length === 0) return null;
  const openSteps = steps.filter((step) => !step.completed);
  // The next step, else the first open one that can be trained, else the goal itself (done: keep it).
  const main = (path.next && trainable(path.next) ? path.next : openSteps[0]) ?? steps.at(-1);

  const family = familyOf(skillId);
  const onPath = (skill) => path.steps.some((step) => step.id === skill.id);
  const others = getSkillPath(progress)
    .flatMap((level) => level.skills)
    .filter((skill) => trainable(skill) && familyOf(skill.id) && !onPath(skill));
  const sameFamily = others.filter((skill) => familyOf(skill.id) === family);
  const core = others.filter((skill) => familyOf(skill.id) === "core" && family !== "core");
  const support = [
    ...openSteps,
    ...steps.filter((step) => step.completed).reverse(),
    ...sameFamily.filter((skill) => !skill.completed),
    ...sameFamily.filter((skill) => skill.completed).reverse(),
    ...core, // body tension helps every skill; only used when time is left
    ...others.filter((skill) => !skill.completed), // last resort for beginners, so the time fits
  ].filter((skill) => skill.id !== main.id);

  // The skill block is bigger than in a normal session: the focus is the point.
  const blockSeconds = (skillMin + strengthMin) * 60;
  const practice = practiceItem(main, targetOf(main), (skillMin + Math.round(strengthMin / 3)) * 60 || 4 * 60, restSeconds, maxSets);
  const practiceSeconds = exerciseSeconds(main, practice.target, practice.sets, restSeconds) + restSeconds;
  const supportSeconds = blockSeconds - practiceSeconds;
  const supportItems =
    supportSeconds > 60 && support.length > 0
      ? groupByCamera(practice, fillBlock(support, supportSeconds, { sets, restSeconds, targetOf, block: "support" }))
      : [];

  const warmOrder = family === "pull" ? WARMUP_ORDER.shouldersFirst : WARMUP_ORDER.wristsFirst;
  const stretchFirst = FOCUS_STRETCH[family] ?? [];
  const stretchOrder = [...stretchFirst, ...STRETCH_ORDER.filter((id) => !stretchFirst.includes(id))];
  return {
    dayType: "F",
    focusSkill: skillId,
    name: `${path.goal.name} focus`,
    minutes: plan.minutes,
    items: [
      ...drillsFor(warmOrder, warmMin * 60).map((item) => ({ ...item, block: "warmup" })),
      practice,
      ...supportItems,
      ...drillsFor(stretchOrder, stretchMin * 60).map((item) => ({ ...item, block: "stretch" })),
    ],
  };
}

// ---------- Workouts: training with the skills the user can already do ----------

const WORKOUT_FAMILIES = ["push", "pull", "core", "legs", "balance"];
const MIN_WORKOUT_SKILLS = 3;

// Reps or seconds for a skill the user can do: 80 % of the best set, at least the goal.
function workoutTarget(skill, entry) {
  if (!entry?.completedAt) return targetFor(skill, entry);
  return Math.max(skill.goal, Math.round(bestOf(skill, entry) * 0.8));
}

// A session to get sweaty (Training tab): warm-up, exercises the user has
// completed (mixed: push, pull, core, legs, balance, the hardest first),
// stretching. Rests are shorter than in the plan. With fewer than 3 completed
// skills, the easiest open skills fill up, so beginners can train too.
// Returns { dayType: "W", name, minutes, beginner, items }.
export function buildWorkout(progress, plan, minutes = plan.minutes) {
  const { warmMin, skillMin, strengthMin, stretchMin } = sessionShape(minutes);
  const sets = minutes <= 15 ? 2 : 3;
  const restSeconds = minutes <= 15 ? 30 : minutes <= 30 ? 45 : 60;
  const entryOf = (skill) => progress.skills[skill.id];
  const all = getSkillPath(progress).flatMap((level) => level.skills);
  const known = all.filter((skill) => skill.completed && canDo(skill, plan.equipment));
  const easiest = all.filter((skill) => !skill.completed && skill.unlocked && canDo(skill, plan.equipment));
  // One of each family in turn, the hardest first.
  const mix = (skills) => {
    const byFamily = WORKOUT_FAMILIES.map((family) => skills.filter((skill) => familyOf(skill.id) === family).reverse());
    const mixed = [];
    while (byFamily.some((list) => list.length > 0)) {
      for (const list of byFamily) {
        if (list.length > 0) mixed.push(list.shift());
      }
    }
    return mixed;
  };
  // Known skills first. Beginners (fewer than 3 known) get the easiest open
  // skills too: up to 3 exercises, more when the time is not filled yet.
  const fillers = easiest.slice(0, Math.max(0, MIN_WORKOUT_SKILLS - known.length));
  const tail = known.length < MIN_WORKOUT_SKILLS ? easiest.slice(fillers.length) : [];
  const mixed = [...mix([...known, ...fillers]), ...tail];

  const workout = groupByCamera(
    null,
    fillBlock(mixed, (skillMin + strengthMin) * 60, {
      sets,
      restSeconds,
      targetOf: (skill) => workoutTarget(skill, entryOf(skill)),
      block: "workout",
    })
  );
  return {
    dayType: "W",
    name: "Workout",
    minutes,
    beginner: workout.some((item) => !progress.skills[item.id]?.completedAt),
    items: [
      ...drillsFor(WARMUP_ORDER.wristsFirst, warmMin * 60).map((item) => ({ ...item, block: "warmup" })),
      ...workout,
      ...drillsFor(STRETCH_ORDER, stretchMin * 60).map((item) => ({ ...item, block: "stretch" })),
    ],
  };
}
