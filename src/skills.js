// Skill path configuration.
// Preliminary, not reviewed by calisthenics experts.
// See docs/skill-path.md (rules) and docs/technique-guide.md (technique per skill).
// All rules and numbers live here, so they can be changed in one place.
import { formatClock } from "./workout.js";

export const RULES = {
  // A set reaches the goal with at least the skill's goal (reps or seconds,
  // see GOALS) in one set and at least this form score.
  goal: { minFormScore: 80 },
  // A skill is completed when the goal was reached on this many different days.
  completion: { daysNeeded: 2 },
  // A set counts as practice for the weekly streak when it reaches at least
  // this share of the goal (at least 1 rep or 1 second).
  practice: { goalShare: 0.5 },
  // Level 1 is always unlocked. A level unlocks when the one before it is completed.
  firstUnlockedLevel: 1,
};

// Goal per skill: clean reps in one set (reps skills) or seconds held (hold skills).
// Estimates, not reviewed by experts. Two-sided skills count both sides together.
export const GOALS = {
  // Level 1
  "push-up": 5, "inverted-row": 8, "hollow-body-hold": 30, "tuck-tripod-headstand": 15, "crow-pose": 10,
  // Level 2
  "elbow-lever-assisted": 15, "hanging-knee-raise": 8, "tuck-l-sit": 15, "pike-push-up": 5,
  "wall-handstand": 30, "frog-stand-straight": 10, "pull-up": 5, "bar-dip": 5,
  "tripod-headstand": 30, "forearm-headstand": 30,
  // Level 3
  "tuck-dragon-flag": 5, "tuck-back-lever": 10, "elbow-lever": 10, "l-sit": 10,
  "archer-push-up": 6, "free-handstand": 10, "tuck-front-lever": 10, "pistol-squat": 6,
  "straddle-press-headstand": 3,
  // Level 4
  "one-leg-dragon-flag": 3, "tuck-human-flag": 5, "dragon-flag-negative": 3, "tuck-planche": 10,
  "adv-tuck-front-lever": 10, "wall-handstand-push-up": 3, "dragon-flag": 3, "bar-muscle-up": 1,
  "headstand-to-handstand": 2,
  // Level 5
  "one-arm-elbow-lever": 5, "v-sit": 5, "adv-tuck-planche": 8, "straddle-front-lever": 5,
  "back-lever": 5, "ring-muscle-up": 1, "free-handstand-push-up": 1, "one-arm-push-up": 2,
  // Level 6
  "straddle-planche": 5, "human-flag": 5, "front-lever": 5, "press-to-handstand": 1,
  "one-arm-handstand": 3, "one-arm-pull-up": 1, hefesto: 1,
  // Level 7
  "full-planche": 3, "iron-cross": 2, "planche-push-up": 1, "one-arm-front-lever": 3,
  "one-arm-muscle-up": 1, manna: 3, maltese: 2, victorian: 2,
};

export const TRACKS = {
  A: "Entry",
  B: "Build-up",
  C: "Milestone",
};

// How the user should film themselves (see docs/technique-guide.md).
export const CAMERA_VIEWS = {
  side: "Film from the side",
  "angled-side": "Film from the side, turned slightly toward the camera",
  "angled-front": "Film from the front, turned slightly to the side",
  front: "Film from the front",
  "side+front": "Needs a side view and a front view",
};

// Every level has its own step of the lime color (CSS variables in style.css,
// so they follow dark and light mode): the banner and all figures of the level
// use it. color = bright (banner, next skill), dark = completed skills.
export const LEVELS = [
  { level: 1, name: "Basics", color: "var(--level-1)", dark: "var(--level-1-done)" },
  { level: 2, name: "First steps", color: "var(--level-2)", dark: "var(--level-2-done)" },
  { level: 3, name: "First free skills", color: "var(--level-3)", dark: "var(--level-3-done)" },
  { level: 4, name: "Advanced", color: "var(--level-4)", dark: "var(--level-4-done)" },
  { level: 5, name: "Very advanced", color: "var(--level-5)", dark: "var(--level-5-done)" },
  { level: 6, name: "Expert", color: "var(--level-6)", dark: "var(--level-6-done)" },
  { level: 7, name: "Elite", color: "var(--level-7)", dark: "var(--level-7-done)" },
];

// Small helper to keep the list below short and readable.
// measure: "reps" for dynamic skills, "hold" for static skills.
// camera: key of CAMERA_VIEWS. cue: the main live feedback sentence.
// coachRequired: never train alone, needs a coach and proper equipment.
// evaluable: the app has camera rules for it (see exercises.js).
// beta: the camera rules follow the technique guide but are not tested yet.
// addedAt: day the skill joined the path (see path.js), only for skills added
// after the launch of their level.
function skill(id, name, level, track, measure, camera, cue, extra = {}) {
  return {
    id,
    name,
    level,
    track,
    measure,
    camera,
    cue,
    goal: GOALS[id],
    evaluable: true,
    beta: true,
    coachRequired: false,
    milestones: [],
    ...extra,
  };
}

const COACH = { coachRequired: true };
const HEADSTANDS = "2026-12-09"; // the headstand skills were added on this day

export const SKILLS = [
  // Level 1 – Basics
  skill("push-up", "Classic push-up", 1, "A", "reps", "side",
    "Lower your chest and hips together.", {
      beta: false,
      milestones: ["Lower once with control", "First clean rep", "Five clean reps in a row"],
    }),
  skill("inverted-row", "Inverted row", 1, "A", "reps", "side",
    "Keep your hips level with your body."),
  skill("hollow-body-hold", "Hollow body hold", 1, "A", "hold", "side",
    "Raise your legs a little."),
  skill("tuck-tripod-headstand", "Tripod headstand (tucked)", 1, "B", "hold", "side",
    "Stack your hips over your shoulders, weight on your hands.", {
      addedAt: HEADSTANDS,
      milestones: ["Lift one knee onto your elbow", "Both knees on your elbows", "Hold for 10 seconds"],
    }),
  skill("crow-pose", "Crow pose / frog stand (bent arms)", 1, "B", "hold", "side",
    "Lift one foot first.", {
      milestones: ["Lift one foot briefly", "Lift both feet briefly", "Hold for 5 seconds"],
    }),

  // Level 2 – First steps
  skill("elbow-lever-assisted", "Elbow lever with foot assist", 2, "A", "hold", "side",
    "Shift a little more weight onto your hands."),
  skill("hanging-knee-raise", "Hanging knee raise", 2, "A", "reps", "side",
    "Lift your knees without swinging."),
  skill("tuck-l-sit", "Tuck L-sit", 2, "B", "hold", "side",
    "Push yourself higher out of the support."),
  skill("pike-push-up", "Pike push-up", 2, "B", "reps", "side",
    "Keep your hips up while your head lowers."),
  skill("tripod-headstand", "Tripod headstand", 2, "A", "hold", "side",
    "Squeeze your legs together and reach your feet to the ceiling.", { addedAt: HEADSTANDS }),
  skill("forearm-headstand", "Forearm headstand", 2, "A", "hold", "side",
    "Press your forearms into the floor and lift your shoulders.", { addedAt: HEADSTANDS }),
  skill("wall-handstand", "Wall handstand", 2, "B", "hold", "side",
    "Push tall and bring your ribs over your pelvis."),
  skill("frog-stand-straight", "Frog stand (straight arms)", 2, "C", "hold", "angled-side",
    "Arms long, shift your weight forward slowly."),
  skill("pull-up", "Pull-up", 2, "C", "reps", "angled-side",
    "Pull with your elbows and keep your legs still."),
  skill("bar-dip", "Bar dip", 2, "C", "reps", "side",
    "Lower slowly, keep your legs still."),

  // Level 3 – First free skills
  skill("tuck-dragon-flag", "Tuck dragon flag", 3, "A", "reps", "side",
    "Keep your knees tucked and move your hips with them."),
  skill("tuck-back-lever", "Tuck back lever", 3, "A", "hold", "side",
    "Keep your knees tight and your body level."),
  skill("elbow-lever", "Free elbow lever", 3, "B", "hold", "side",
    "Stretch your legs back and bring your hips to chest height.", {
      milestones: [
        "Both feet free briefly",
        "Hold for 3 seconds",
        "Hold for 5 seconds with straight legs",
      ],
    }),
  skill("l-sit", "L-sit", 3, "B", "hold", "side",
    "Arms long, straighten your knees a little more."),
  skill("archer-push-up", "Archer push-up", 3, "B", "reps", "angled-front",
    "Chest to your working hand, hips parallel to the floor."),
  skill("straddle-press-headstand", "Straddle press to headstand", 3, "B", "reps", "side",
    "Hips over your shoulders first, then lift your straight legs.", { addedAt: HEADSTANDS }),
  skill("free-handstand", "Free handstand", 3, "C", "hold", "side",
    "Push tall and bring your feet over your hips."),
  skill("tuck-front-lever", "Tuck front lever", 3, "C", "hold", "side",
    "Arms long, lift your hips a little higher."),
  skill("pistol-squat", "Pistol squat", 3, "C", "reps", "angled-front",
    "Heel down, knee toward your toes."),

  // Level 4 – Advanced
  skill("one-leg-dragon-flag", "One-leg dragon flag", 4, "A", "reps", "side",
    "Keep your body and long leg in one line."),
  skill("tuck-human-flag", "Tuck human flag", 4, "A", "hold", "front",
    "Push away with the bottom arm and lift your hips."),
  skill("dragon-flag-negative", "Straight dragon flag negative", 4, "B", "reps", "side",
    "Stop lowering before your hips give in."),
  skill("tuck-planche", "Tuck planche", 4, "B", "hold", "side",
    "Keep your knees free and push the floor away."),
  skill("adv-tuck-front-lever", "Advanced tuck front lever", 4, "B", "hold", "side",
    "Bring your knees a bit closer and keep your hips up."),
  skill("wall-handstand-push-up", "Wall handstand push-up", 4, "B", "reps", "side",
    "Keep your ribs over your pelvis and lower slowly."),
  skill("headstand-to-handstand", "Headstand to handstand", 4, "C", "reps", "side",
    "Keep your body stacked and push the floor away.", { addedAt: HEADSTANDS }),
  skill("dragon-flag", "Full dragon flag", 4, "C", "reps", "side",
    "Lift your hips and feet together.", {
      milestones: [
        "Lower a bit with a straight body",
        "Lower over the full range with control",
        "First full rep",
      ],
    }),
  skill("bar-muscle-up", "Bar muscle-up", 4, "C", "reps", "angled-front",
    "Pull higher first, then both elbows over the bar together."),

  // Level 5 – Very advanced
  skill("one-arm-elbow-lever", "One-arm elbow lever", 5, "A", "hold", "angled-side",
    "Turn your pelvis back a little and stretch your legs back."),
  skill("v-sit", "V-sit", 5, "A", "hold", "side",
    "Press the bars down and keep your knees long."),
  skill("adv-tuck-planche", "Advanced tuck planche", 5, "B", "hold", "side",
    "Knees in a little and push the floor further away."),
  skill("straddle-front-lever", "Straddle front lever", 5, "B", "hold", "side+front",
    "Straighten your knees, hips to shoulder height."),
  skill("back-lever", "Full back lever", 5, "B", "hold", "side",
    "Lift your waist and reach your legs back."),
  skill("ring-muscle-up", "Strict ring muscle-up", 5, "C", "reps", "angled-front",
    "Rings close to your chest, both shoulders over the rings together."),
  skill("free-handstand-push-up", "Free handstand push-up", 5, "C", "reps", "side",
    "Lower slowly and keep your legs above you."),
  skill("one-arm-push-up", "One-arm push-up", 5, "C", "reps", "angled-front",
    "Keep both sides of your pelvis level."),

  // Level 6 – Expert
  skill("straddle-planche", "Straddle planche", 6, "A", "hold", "side",
    "Hips in line with your trunk, arms long."),
  skill("human-flag", "Full human flag", 6, "A", "hold", "front",
    "Legs together, hips up, push further away with the bottom arm."),
  skill("front-lever", "Full front lever", 6, "B", "hold", "side",
    "Lift your hips and straighten your knees."),
  skill("press-to-handstand", "Press to handstand", 6, "B", "reps", "side",
    "Hips over your hands, then lift your legs."),
  skill("one-arm-handstand", "One-arm handstand", 6, "C", "hold", "side+front",
    "Push the supporting shoulder up and keep your hips over your hand."),
  skill("one-arm-pull-up", "One-arm pull-up", 6, "C", "reps", "angled-front",
    "Pull your elbow down to your side and keep your legs still."),
  skill("hefesto", "Hefesto", 6, "C", "reps", "side",
    "Pull without a jerk and keep your hips close to the bar.", COACH),

  // Level 7 – Elite
  skill("full-planche", "Full planche", 7, "A", "hold", "side",
    "Body level, arms long, push the floor away."),
  skill("iron-cross", "Iron cross", 7, "A", "hold", "front",
    "Keep both arms at the same height.", COACH),
  skill("planche-push-up", "Full planche push-up", 7, "B", "reps", "side",
    "Move your chest and hips together, straighten your arms at the top."),
  skill("one-arm-front-lever", "One-arm front lever", 7, "B", "hold", "side+front",
    "Keep your pelvis at shoulder height and your working arm long."),
  skill("one-arm-muscle-up", "One-arm muscle-up", 7, "B", "reps", "angled-front",
    "Move through the transition calmly.", COACH),
  skill("manna", "Manna", 7, "C", "hold", "side",
    "Knees long, lift your pelvis with control."),
  skill("maltese", "Maltese", 7, "C", "hold", "side+front",
    "Hips in line and both rings at the same height.", COACH),
  skill("victorian", "Victorian", 7, "C", "hold", "side+front",
    "Lift your hips, legs together, rings steady.", COACH),
];

// Minimum reps or seconds in one set that count as practice for the streak.
export function getPracticeMinimum(skill) {
  return Math.max(1, Math.ceil(skill.goal * RULES.practice.goalShare));
}

// The goal that completes a skill, as shown to the user.
export function getCompletionGoal(skill) {
  const { minFormScore } = RULES.goal;
  const { daysNeeded } = RULES.completion;
  const amount =
    skill.measure === "hold"
      ? `Hold for ${formatClock(skill.goal)}`
      : `${skill.goal} clean ${skill.goal === 1 ? "rep" : "reps"} in one set`;
  return `${amount} with at least ${minFormScore}% form, on ${daysNeeded} different days`;
}

export function getSkill(id) {
  return SKILLS.find((s) => s.id === id) ?? null;
}

export function getSkillsForLevel(level) {
  return SKILLS.filter((s) => s.level === level);
}
