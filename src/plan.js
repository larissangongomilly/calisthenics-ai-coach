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

// Builds today's session.
// progress: see progress.js. plan: see cleanPlan. goalSkill: the profile's goal (optional).
// Returns { dayType, name, minutes, items }, items in the order they run:
//   { type: "drill", id, seconds, block }
//   { type: "skill", id, sets, target, restSeconds, block }
export function buildSession(progress, plan, { goalSkill = null, dayType = nextDayType(plan) } = {}) {
  const day = DAY_TYPES[dayType];
  const [warmMin, skillMin, strengthMin, stretchMin] = BLOCKS[plan.minutes];
  const sets = plan.minutes <= 15 ? 2 : 3;
  const restSeconds = plan.minutes <= 15 ? 45 : plan.minutes <= 30 ? 60 : 90;

  // Skills the user can train today: unlocked levels, right equipment.
  const path = getSkillPath(progress);
  const unlocked = path.filter((level) => level.unlocked).flatMap((level) => level.skills);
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

  const skillItems = [];
  if (focus && skillMin > 0) {
    const target = targetFor(focus, entryOf(focus));
    let focusSets = 2;
    const maxSets = plan.minutes >= 60 ? 8 : 6;
    while (focusSets < maxSets && exerciseSeconds(focus, target, focusSets + 1, restSeconds) <= skillMin * 60) {
      focusSets += 1;
    }
    skillItems.push({ type: "skill", id: focus.id, sets: focusSets, target, restSeconds, block: "skill" });
  }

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
  const budget = strengthMin * 60;
  const strength = [];
  const cost = (item) => exerciseSeconds(getSkill(item.id), item.target, item.sets, restSeconds) + restSeconds;
  const used = () => strength.reduce((sum, item) => sum + cost(item), 0);
  for (const skill of new Set(candidates)) {
    const item = { type: "skill", id: skill.id, sets, target: targetFor(skill, entryOf(skill)), restSeconds, block: "strength" };
    if (strength.length === 0 || used() + cost(item) <= budget) {
      strength.push(item);
    }
  }
  // Time left (few skills unlocked yet): more sets, up to 5 per exercise.
  for (let grew = true; grew; ) {
    grew = false;
    for (const item of strength) {
      const bigger = { ...item, sets: item.sets + 1 };
      if (bigger.sets <= 5 && used() - cost(item) + cost(bigger) <= budget) {
        item.sets += 1;
        grew = true;
      }
    }
  }

  // Fewer camera moves: start with the camera view of the skill practice, then group by view.
  const views = [];
  const firstView = skillItems[0] ? getSkill(skillItems[0].id).camera : null;
  if (firstView) views.push(firstView);
  for (const item of strength) {
    const view = getSkill(item.id).camera;
    if (!views.includes(view)) views.push(view);
  }
  strength.sort((a, b) => views.indexOf(getSkill(a.id).camera) - views.indexOf(getSkill(b.id).camera));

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
