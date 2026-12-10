// Must stay the first import: in demo mode it swaps the storage before any module reads it.
import { DEMO } from "./demo-boot.js";
import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import { buildPose } from "./pose.js";
import { getExercise } from "./exercises.js";
import { createTracker } from "./tracker.js";
import { createGuide } from "./guide.js";
import { setVoiceOptions, speak } from "./voice.js";
import { createEmptyProgress, loadProgress, recordSet, saveProgress, toBerlinDay } from "./progress.js";
import { describeStreak, getStreak } from "./streak.js";
import { isSkillUnlocked } from "./path.js";
import { CAMERA_VIEWS, SKILLS, getSkill } from "./skills.js";
import { BODY_LIMITS, MAX_FOLLOWED, cleanName, initials, loadDetails, loadName, saveName, updateDetails } from "./profile.js";
import { currentLevel } from "./badges.js";
import { STATE_COLORS, getSkillColors, renderFigure } from "./figures.js";
import { DEFAULT_SETTINGS, guideStartsOn, loadSettings, updateSettings } from "./settings.js";
import { applyTheme, watchSystemTheme } from "./theme.js";
import { REST_CALLOUTS, REST_LIMITS, SETS_LIMITS, createWorkout, describeRest, formatClock, stepValue } from "./workout.js";
import { renderStats } from "./stats-view.js";
import { initAccount, isSignedIn, requestSync } from "./account.js";
import { resetCloudProgress } from "./cloud.js";
import { loadSyncState, markChanged, saveSyncState, toCloudProfile } from "./sync.js";
import { overview } from "./stats.js";
import { fillSkillSheet, renderLevelChips, renderRoad, renderSkillList } from "./views.js";
import { DAY_TYPES, buildFocusSession, buildSession, buildWorkout, canFocus, estimateMinutes, focusBlocker, loadPlan, nextDayType, savePlan, sessionsThisWeek } from "./plan.js";
import { createPlanSession, describeTarget } from "./plan-session.js";
import { goalPath, isGoalSkill } from "./goal-path.js";
import { suggestedSkill, toggleFollow } from "./my-skills.js";
import { WEEKDAY_NAMES, toggleReminderDay } from "./reminders.js";
import { syncReminders } from "./native-reminders.js";

const $ = (selector) => document.querySelector(selector);

// Screens
const screens = {
  welcome: $("#welcome-screen"),
  home: $("#home-screen"),
  skills: $("#skills-screen"),
  stats: $("#stats-screen"),
  profile: $("#profile-screen"),
  settings: $("#settings-screen"),
  training: $("#training-screen"),
  results: $("#results-screen"),
  plan: $("#plan-screen"),
};
const tabBar = $("#tab-bar");
const tabs = document.querySelectorAll(".tab");

// Welcome
const welcomeForm = $("#welcome-form");
const nameInput = $("#name-input");

// Home
const helloText = $("#hello-text");
const streakCount = $("#streak-count");
const streakText = $("#streak-text");
const road = $("#road");

// Skills
const skillSearch = $("#skill-search");
const levelFilter = $("#level-filter");
const skillList = $("#skill-list");

// Stats
const statsParts = {
  empty: $("#stats-empty"),
  content: $("#stats-content"),
  tiles: $("#stats-tiles"),
  weekly: $("#weekly-chart"),
  weeklyCaption: $("#weekly-caption"),
  calendar: $("#calendar"),
  calendarCaption: $("#calendar-caption"),
  skillSelect: $("#stats-skill"),
  skillChart: $("#skill-chart"),
  skillCaption: $("#skill-caption"),
  bests: $("#stats-bests"),
};
const statsState = { skillId: null };

// Profile
const profileParts = {
  avatarButton: $("#avatar-button"),
  avatarImg: $("#avatar-img"),
  avatarInitials: $("#avatar-initials"),
  avatarInput: $("#avatar-input"),
  removePhoto: $("#remove-photo"),
  name: $("#profile-display-name"),
  level: $("#profile-level"),
  tiles: $("#profile-tiles"),
  height: $("#body-height"),
  weight: $("#body-weight"),
  year: $("#body-year"),
};
const nameForm = $("#name-form");
const profileName = $("#profile-name");
const nameSaved = $("#name-saved");

// Settings
const openSettingsButton = $("#open-settings");
const closeSettingsButton = $("#close-settings");
const settingControls = document.querySelectorAll("#settings-screen [data-setting]");
const strictnessNote = $("#strictness-note");
const testVoiceButton = $("#test-voice");
const voiceNote = $("#voice-note");
const resetGuidesButton = $("#reset-guides");
const resetSafetyButton = $("#reset-safety");
const helpSaved = $("#help-saved");
const resetProgressButton = $("#reset-progress");

// Skill sheet
const sheet = $("#skill-sheet");
const sheetParts = {
  figure: $("#sheet-figure"),
  meta: $("#sheet-meta"),
  title: $("#sheet-title"),
  status: $("#sheet-status"),
  warning: $("#sheet-warning"),
  camera: $("#sheet-camera"),
  cue: $("#sheet-cue"),
  milestones: $("#sheet-milestones"),
  goal: $("#sheet-goal"),
  goalState: $("#sheet-goal-state"),
  empty: $("#sheet-empty"),
  progress: $("#sheet-progress"),
  bestLabel: $("#sheet-best-label"),
  best: $("#sheet-best"),
  bestScore: $("#sheet-best-score"),
  sets: $("#sheet-sets"),
  notes: $("#sheet-notes"),
  history: $("#sheet-history"),
};

// Training
const trainingTitle = $("#training-title");
const trainingIntro = $("#training-intro");
const closeTrainingButton = $("#close-training");
const workoutCard = $(".workout-card");
const skillCamera = $("#skill-camera");
const skillCue = $("#skill-cue");
const skillBeta = $("#skill-beta");
const workoutParts = {
  setsDown: $("#sets-down"),
  setsUp: $("#sets-up"),
  setsValue: $("#sets-value"),
  restDown: $("#rest-down"),
  restUp: $("#rest-up"),
  restValue: $("#rest-value"),
  reset: $("#workout-default"),
};
const guideOption = $("#guide-option");
const guideToggle = $("#guide-toggle");
const skipGuideButton = $("#skip-guide");
const startButton = $("#start-button");
const pauseButton = $("#pause-button");
const finishButton = $("#finish-button");
const message = $("#message");
const cameraBox = $("#camera-box");
const video = $("#camera");
const flipCameraButton = $("#flip-camera");
const countdownBox = $("#countdown");
// The flip button only shows when the phone has a front and a back camera.
let hasTwoCameras = false;
const canvas = $("#overlay");
const ctx = canvas.getContext("2d");
const statsBox = $("#stats");
const angleText = $("#angle");
const feedbackText = $("#feedback");
const repsText = $("#reps");
const setLabel = $("#set-label");

// Rest between sets
const restBox = $("#rest-box");
const restClock = $("#rest-clock");
const restNext = $("#rest-next");
const restLast = $("#rest-last");
const restAddButton = $("#rest-add");
const restSkipButton = $("#rest-skip");
const restEndButton = $("#rest-end");

// Results
const resultsTitle = $("#results-title");
const summaryScoreLabel = $("#summary-score-label");
const summarySetsCard = $("#summary-sets-card");
const summarySets = $("#summary-sets");
const summaryNotesTitle = $("#summary-notes-title");
const summarySkill = $("#summary-skill");
const summaryAmountLabel = $("#summary-amount-label");
const summaryReps = $("#summary-reps");
const summaryScore = $("#summary-score");
const summaryErrors = $("#summary-errors");
const summaryProgress = $("#summary-progress");
const summaryStreak = $("#summary-streak");
const newSetButton = $("#new-set-button");
const doneButton = $("#done-button");

// Training plan: Today card, settings dialog and the plan screen
const todayParts = {
  title: $("#today-title"),
  text: $("#today-text"),
  week: $("#today-week"),
  start: $("#today-start"),
  change: $("#today-change"),
};
const planDialog = $("#plan-dialog");
const planGoal = $("#plan-goal");
const pathParts = {
  figure: $("#path-figure"),
  title: $("#path-title"),
  count: $("#path-count"),
  steps: $("#path-steps"),
  next: $("#path-next"),
  change: $("#path-change"),
  focus: $("#path-focus"),
  show: $("#path-show"),
  card: $("#path-card"),
  body: $("#path-card .path-body"),
  strip: $("#path-strip"),
};
const sheetStart = $("#sheet-start");
const sheetFocus = $("#sheet-focus");
const sheetFollow = $("#sheet-follow");
// Home modes: "path" (levels step by step) or "skills" (My skills)
const homeParts = {
  title: $("#home-title"),
  mode: $("#home-mode"),
  pathMode: $("#path-mode"),
  skillsMode: $("#skills-mode"),
  list: $("#my-skills-list"),
  count: $("#my-skills-count"),
  add: $("#add-skill"),
  today: $("#focus-today"),
  todayTitle: $("#focus-today-title"),
  todayText: $("#focus-today-text"),
  todayWeek: $("#focus-today-week"),
  todayStart: $("#focus-today-start"),
  todayChange: $("#focus-today-change"),
};
const sweatParts = {
  minutes: $("#workout-minutes"),
  text: $("#workout-text"),
  note: $("#workout-note"),
  start: $("#workout-start"),
  change: $("#workout-change"),
};
let workoutMinutes = null; // chosen on the Training tab, else the plan's minutes
const followDialog = $("#follow-dialog");
const followSelect = $("#follow-select");
const sheetFocusNote = $("#sheet-focus-note");
const planChoices = {
  minutes: $("#plan-minutes"),
  daysPerWeek: $("#plan-days"),
  equipment: $("#plan-equipment"),
};
const planParts = {
  title: $("#plan-title"),
  close: $("#close-plan"),
  overview: $("#plan-overview"),
  meta: $("#plan-meta"),
  blocks: $("#plan-blocks"),
  start: $("#plan-start"),
  step: $("#plan-step"),
  stepLabel: $("#step-label"),
  stepFigure: $("#step-figure"),
  stepName: $("#step-name"),
  stepText: $("#step-text"),
  stepCamera: $("#step-camera"),
  stepClock: $("#step-clock"),
  stepNext: $("#step-next"),
  stepPause: $("#step-pause"),
  stepSkip: $("#step-skip"),
  done: $("#plan-done"),
  doneMeta: $("#done-meta"),
  doneList: $("#done-list"),
  doneWeek: $("#done-week"),
  doneButton: $("#plan-done-button"),
};

// Dialogs
const safetyDialog = $("#safety-dialog");
const safetyLink = $("#safety-link");
const hintDialog = $("#hint-dialog");
const hintTitle = $("#hint-title");
const hintText = $("#hint-text");

const SAFETY_KEY = "safetyNoticeHidden";
const GUIDE_SEEN_KEY = "guideSeen"; // Skills whose guided setup the user has finished once
const HOLD_ANNOUNCE_EVERY = 5; // Say the hold time every 5 seconds.

let userName = loadName();
let settings = loadSettings();
setVoiceOptions(settings);
applyTheme(settings.appearance);
watchSystemTheme(() => applyTheme(settings.appearance));
let activeTab = "home";
let skillFilter = { level: null, query: "" };

let currentSkillId = "push-up";
let exercise = getExercise(currentSkillId);
let tracker = createTracker(exercise, { strictness: settings.strictness });

let poseLandmarker;
let stream = null;
let running = false;
let animationId = 0;
let trainingState = "intro"; // "intro", "running", "paused" or "rest"
let workout = null; // Sets of the running workout (see workout.js)
let rest = null; // { endsAt, lastCallout, timer } while resting
let wakeLock = null; // Keeps the screen on during a workout
let progressSaveFailed = false;
let lastState = null;
let lastPartialAt = 0;
let lastRejectedAt = 0;
let countdownToken = 0; // changes when a running countdown must stop
let lastAnnouncedHold = 0;
let guide = null; // Guided setup while it runs, otherwise null
let currentPlanItem = null; // the plan exercise that runs now (see plan-session.js)

// ---------- Guided setup: remember which skills were guided once ----------

function loadGuideSeen() {
  try {
    const list = JSON.parse(localStorage.getItem(GUIDE_SEEN_KEY) ?? "[]");
    return new Set(Array.isArray(list) ? list : []);
  } catch (error) {
    return new Set();
  }
}

function markGuideSeen(skillId) {
  const seen = loadGuideSeen();
  seen.add(skillId);
  try {
    localStorage.setItem(GUIDE_SEEN_KEY, JSON.stringify([...seen]));
  } catch (error) {
    // Not saved: the guide is simply switched on again next time.
  }
}

function endGuide() {
  if (guide) {
    markGuideSeen(currentSkillId);
  }
  guide = null;
  skipGuideButton.hidden = true;
  lastState = null; // So the first form cue is spoken
}

// ---------- Screens and tabs ----------

function showScreen(name) {
  for (const [key, section] of Object.entries(screens)) {
    section.hidden = key !== name;
  }
  tabBar.hidden = !["home", "skills", "stats", "profile", "settings"].includes(name);
  const activeName = name === "settings" ? "profile" : name;
  for (const tab of tabs) {
    tab.classList.toggle("is-active", tab.dataset.tab === activeName);
  }
  window.scrollTo(0, 0);
}

function renderHome() {
  const progress = loadProgress();
  const streak = getStreak(progress.practiceDays);
  helloText.textContent = userName ? `Hi, ${userName}!` : "Hi!";
  streakCount.textContent = String(streak.weeks);
  streakText.textContent = describeStreak(streak);
  const mode = settings.homeMode;
  for (const button of homeParts.mode.querySelectorAll("[data-value]")) {
    const active = button.dataset.value === mode;
    button.classList.toggle("is-active", active);
    button.setAttribute("role", "radio");
    button.setAttribute("aria-checked", String(active));
  }
  homeParts.title.textContent = mode === "skills" ? "Your skills" : "Your path";
  homeParts.pathMode.hidden = mode !== "path";
  homeParts.skillsMode.hidden = mode !== "skills";
  if (mode === "skills") {
    renderMySkills(progress);
    return null;
  }
  renderToday(progress);
  renderGoalPath(progress);
  return renderRoad(road, progress, openSkillSheet);
}

// Switching the mode only changes the view: both modes use the same progress.
function changeHomeMode(mode) {
  if (mode === settings.homeMode) return;
  // The goal of the path is the first followed skill.
  if (mode === "skills" && details.followedSkills.length === 0 && details.goalSkill && canFocus(details.goalSkill)) {
    changeDetails({ followedSkills: [details.goalSkill] });
  }
  changeSettings({ homeMode: mode });
  renderHome();
  window.scrollTo(0, 0);
}

// Training tab: a workout with the skills the user can already do.
function renderWorkout() {
  const plan = loadPlan();
  const minutes = workoutMinutes ?? plan.minutes;
  for (const button of sweatParts.minutes.querySelectorAll("[data-value]")) {
    const active = Number(button.dataset.value) === minutes;
    button.classList.toggle("is-active", active);
    button.setAttribute("role", "radio");
    button.setAttribute("aria-checked", String(active));
  }
  const session = buildWorkout(loadProgress(), plan, minutes);
  const names = session.items.filter((item) => item.type === "skill").map((item) => getSkill(item.id).name);
  sweatParts.text.textContent = names.join(" · ");
  sweatParts.note.textContent = session.beginner
    ? "You can't do 3 skills yet, so the easiest open skills are part of it."
    : `About ${estimateMinutes(session)} min · ${names.length} ${names.length === 1 ? "exercise" : "exercises"} you can do`;
}

async function startWorkout() {
  if (!loadPlan().ready && !(await openPlanDialog())) {
    return;
  }
  const plan = loadPlan();
  planSession.open(buildWorkout(loadProgress(), plan, workoutMinutes ?? plan.minutes));
}

function renderSkills() {
  renderWorkout();
  renderLevelChips(levelFilter, skillFilter.level, (level) => {
    skillFilter = { ...skillFilter, level };
    renderSkills();
  });
  renderSkillList(skillList, loadProgress(), skillFilter, openSkillSheet);
}

function showTab(tab) {
  activeTab = tab;
  refreshReminders();
  if (tab === "home") {
    renderHome();
    showScreen("home"); // starts at the top, with today's session
  } else if (tab === "skills") {
    renderSkills();
    showScreen("skills");
  } else if (tab === "stats") {
    renderStats(statsParts, loadProgress(), statsState);
    showScreen("stats");
  } else {
    renderProfile();
    showScreen("profile");
  }
}

// ---------- Training plan ----------

function todaySession(progress = loadProgress()) {
  return buildSession(progress, loadPlan(), { goalSkill: details.goalSkill });
}

// One dot per step of the way, and the next step below.
function fillSteps(stepsList, nextText, path) {
  stepsList.replaceChildren();
  nextText.replaceChildren();
  for (const step of path.steps) {
    const dot = document.createElement("li");
    dot.className = "path-step";
    dot.classList.toggle("is-done", step.completed);
    dot.classList.toggle("is-next", step === path.next);
    dot.title = step.name;
    dot.setAttribute("aria-label", `${step.name}: ${step.completed ? "completed" : step === path.next ? "next step" : "open"}`);
    stepsList.appendChild(dot);
  }
  if (path.completed) {
    nextText.textContent = "Skill completed! Keep it with focus training.";
  } else {
    const name = document.createElement("strong");
    name.textContent = path.next.name;
    const after = path.nextUnlocked ? "" : ` · unlocks with level ${path.next.level}`;
    nextText.append("Next step: ", name, after);
  }
}

// All steps of the way as small figures, side by side: completed and open
// steps in their level color, locked steps in gray. Tapping one opens it.
const expandedWays = new Set(); // goal ids whose steps are shown

function fillStepStrip(strip, path) {
  strip.replaceChildren();
  for (const step of path.steps) {
    const colors = getSkillColors(step.id);
    const color = step.completed ? colors.done : step.unlocked ? colors.bright : STATE_COLORS.locked;
    const item = document.createElement("button");
    item.type = "button";
    item.className = "step-strip-item";
    item.classList.toggle("is-locked", !step.unlocked);
    item.classList.toggle("is-next", step === path.next);
    const state = step.completed ? "completed" : step.unlocked ? "open" : "locked";
    item.setAttribute("aria-label", `${step.name}: ${state}`);
    const figure = element("span", "step-strip-figure");
    figure.innerHTML = renderFigure(step.id, color, "var(--surface)");
    item.append(figure, element("span", "step-strip-name", step.name));
    if (step.completed) item.append(element("span", "step-strip-check", "✓"));
    item.addEventListener("click", (event) => {
      event.stopPropagation();
      openSkillSheet(step, step.unlocked, step === path.next);
    });
    strip.appendChild(item);
  }
}

// Shows or hides the steps of a goal card. The whole card body toggles it.
function setupStepToggle(card, body, button, strip, goalId) {
  const update = () => {
    const open = expandedWays.has(goalId);
    strip.hidden = !open;
    button.textContent = open ? "Hide steps" : "Show all steps";
    button.setAttribute("aria-expanded", String(open));
  };
  const toggle = () => {
    if (expandedWays.has(goalId)) expandedWays.delete(goalId);
    else expandedWays.add(goalId);
    update();
  };
  button.hidden = false;
  button.onclick = (event) => {
    event.stopPropagation();
    toggle();
  };
  body.onclick = toggle;
  body.classList.add("is-tappable");
  update();
}

// The way to the goal skill on Home: one dot per step and the next step.
function renderGoalPath(progress) {
  const path = details.goalSkill ? goalPath(progress, details.goalSkill) : null;
  pathParts.steps.replaceChildren();
  pathParts.next.replaceChildren();
  if (!path) {
    pathParts.figure.innerHTML = "";
    pathParts.title.textContent = "Pick a goal skill";
    pathParts.count.textContent = "Your training plan then practices the steps on the way to it.";
    pathParts.change.textContent = "Choose a goal";
    pathParts.focus.hidden = true;
    pathParts.show.hidden = true;
    pathParts.strip.hidden = true;
    pathParts.body.onclick = null;
    pathParts.body.classList.remove("is-tappable");
    return;
  }
  pathParts.focus.hidden = !canFocus(path.goal.id);
  const colors = getSkillColors(path.goal.id);
  pathParts.figure.innerHTML = renderFigure(path.goal.id, path.completed ? colors.done : colors.bright, "var(--surface)");
  pathParts.title.textContent = `Your way to the ${path.goal.name}`;
  pathParts.count.textContent = `${path.done} of ${path.total} ${path.total === 1 ? "step" : "steps"}`;
  pathParts.change.textContent = "Change goal";
  fillSteps(pathParts.steps, pathParts.next, path);
  fillStepStrip(pathParts.strip, path);
  setupStepToggle(pathParts.card, pathParts.body, pathParts.show, pathParts.strip, path.goal.id);
  if (path.completed) {
    pathParts.next.textContent = "Goal reached! Pick your next goal.";
  }
}

function renderToday(progress) {
  const plan = loadPlan();
  if (!plan.ready) {
    todayParts.title.textContent = "Get your training plan";
    todayParts.text.textContent = "Sessions of 10 to 60 minutes, made for your level, your time and your equipment.";
    todayParts.week.textContent = "";
    todayParts.start.textContent = "Set up my plan";
    todayParts.change.hidden = true;
    return;
  }
  const session = todaySession(progress);
  const names = session.items.filter((item) => item.type === "skill").map((item) => getSkill(item.id).name);
  todayParts.title.textContent = `${plan.minutes} min · ${session.name}`;
  todayParts.text.textContent = names.join(" · ");
  todayParts.week.textContent = `This week: ${sessionsThisWeek(plan)} of ${plan.daysPerWeek} sessions`;
  todayParts.start.textContent = "Start";
  todayParts.change.hidden = false;
}

// ---------- Mode "My skills" ----------

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function changeFollowed(skillId) {
  const result = toggleFollow(details.followedSkills, skillId);
  if (!result.full) {
    changeDetails({ followedSkills: result.list });
  }
  return result;
}

function mySkillCard(progress, skillId) {
  const path = goalPath(progress, skillId);
  const card = element("div", "path-card my-skill");
  const figure = element("div", "path-figure");
  const colors = getSkillColors(skillId);
  figure.innerHTML = renderFigure(skillId, path.completed ? colors.done : colors.bright, "var(--surface)");
  const body = element("div", "path-body");
  const steps = element("ol", "path-steps");
  const next = element("p", "path-next");
  fillSteps(steps, next, path);
  body.append(
    element("p", "today-label", `Level ${path.goal.level}`),
    element("h2", "path-title", path.goal.name),
    element("p", "path-count", `${path.done} of ${path.total} ${path.total === 1 ? "step" : "steps"}`),
    steps,
    next
  );
  const show = element("button", "path-show", "Show all steps");
  show.type = "button";
  body.append(show);
  const strip = element("div", "step-strip");
  fillStepStrip(strip, path);
  const blocker = focusBlocker(progress, loadPlan(), skillId);
  if (blocker) {
    body.append(element("p", "path-count", blocker));
  }
  const actions = element("div", "today-actions path-actions");
  const train = element("button", "button button-secondary", "Train");
  train.type = "button";
  train.addEventListener("click", () => startFocus(skillId));
  const remove = element("button", "button button-ghost", "Remove");
  remove.type = "button";
  remove.addEventListener("click", () => {
    changeFollowed(skillId);
    renderHome();
  });
  actions.append(train, remove);
  card.append(figure, body, strip, actions);
  setupStepToggle(card, body, show, strip, skillId);
  return card;
}

function renderMySkills(progress) {
  const followed = details.followedSkills;
  homeParts.count.textContent = `${followed.length} of ${MAX_FOLLOWED}`;
  homeParts.list.replaceChildren(...followed.map((id) => mySkillCard(progress, id)));
  if (followed.length === 0) {
    homeParts.list.append(
      element("p", "my-skills-empty", "Add the skills you want to learn. Each one gets its own way there and its own focus training.")
    );
  }
  homeParts.add.hidden = followed.length >= MAX_FOLLOWED;

  // Today: the followed skill that was trained the longest time ago.
  const plan = loadPlan();
  const trainable = followed.filter((id) => !focusBlocker(progress, plan, id));
  const todayId = suggestedSkill(progress, trainable);
  homeParts.today.hidden = followed.length === 0;
  homeParts.today.dataset.skill = todayId ?? "";
  if (!todayId) {
    homeParts.todayTitle.textContent = "No skill can be trained yet";
    homeParts.todayText.textContent = "Check your equipment in the plan settings, or add another skill.";
    homeParts.todayWeek.textContent = "";
    homeParts.todayStart.hidden = true;
    return;
  }
  const session = buildFocusSession(progress, plan, todayId);
  homeParts.todayStart.hidden = false;
  homeParts.todayTitle.textContent = `${plan.minutes} min · ${session.name}`;
  homeParts.todayText.textContent = session.items
    .filter((item) => item.type === "skill")
    .map((item) => getSkill(item.id).name)
    .join(" · ");
  homeParts.todayWeek.textContent = plan.ready ? `This week: ${sessionsThisWeek(plan)} of ${plan.daysPerWeek} sessions` : "";
}

function openFollowDialog() {
  followSelect.replaceChildren(
    ...SKILLS.filter((skill) => isGoalSkill(skill.id) && canFocus(skill.id) && !details.followedSkills.includes(skill.id)).map(
      (skill) => new Option(`Level ${skill.level} · ${skill.name}`, skill.id)
    )
  );
  followDialog.returnValue = "";
  followDialog.showModal();
}

followDialog.addEventListener("close", () => {
  if (followDialog.returnValue === "add" && followSelect.value) {
    changeFollowed(followSelect.value);
    renderHome();
  }
});

// The plan dialog: minutes, sessions per week and equipment.
let planDraft = loadPlan();

function renderPlanChoices() {
  for (const key of ["minutes", "daysPerWeek"]) {
    for (const button of planChoices[key].querySelectorAll("[data-value]")) {
      const active = Number(button.dataset.value) === planDraft[key];
      button.classList.toggle("is-active", active);
      button.setAttribute("role", "radio");
      button.setAttribute("aria-checked", String(active));
    }
  }
  for (const button of planChoices.equipment.querySelectorAll("[data-value]")) {
    const active = planDraft.equipment.includes(button.dataset.value);
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  }
}

// Resolves to true when the user saved the plan.
function openPlanDialog() {
  planDraft = loadPlan();
  renderPlanChoices();
  if (planGoal.options.length === 0) {
    const none = new Option("No goal", "");
    const goals = SKILLS.filter((skill) => isGoalSkill(skill.id) || skill.id === details.goalSkill);
    planGoal.append(none, ...goals.map((skill) => new Option(`Level ${skill.level} · ${skill.name}`, skill.id)));
  }
  planGoal.value = details.goalSkill;
  return new Promise((resolve) => {
    planDialog.addEventListener(
      "close",
      () => {
        const saved = planDialog.returnValue === "save";
        if (saved) {
          savePlan({ ...planDraft, ready: true });
          if (planGoal.value !== details.goalSkill) {
            changeDetails({ goalSkill: planGoal.value });
          }
        }
        renderHome();
        resolve(saved);
      },
      { once: true }
    );
    planDialog.returnValue = "";
    planDialog.showModal();
  });
}

// A session for one skill (Home goal card or skill sheet).
async function startFocus(skillId) {
  if (!loadPlan().ready && !(await openPlanDialog())) {
    return;
  }
  const progress = loadProgress();
  const plan = loadPlan();
  const blocker = focusBlocker(progress, plan, skillId);
  if (blocker) {
    const change = await confirmHint(`${getSkill(skillId).name} focus`, `${blocker} Change your equipment in the plan settings if you have it.`, {
      ok: "Plan settings",
      cancel: "Close",
    });
    if (change && (await openPlanDialog()) && !focusBlocker(loadProgress(), loadPlan(), skillId)) {
      planSession.open(buildFocusSession(loadProgress(), loadPlan(), skillId));
    }
    return;
  }
  planSession.open(buildFocusSession(progress, plan, skillId));
}

async function startToday() {
  if (!loadPlan().ready && !(await openPlanDialog())) {
    return;
  }
  planSession.open(todaySession());
}

const LEAVE_PLAN_TEXT = "Your finished sets are saved. This session does not count for the week.";
const LEAVE_PLAN_BUTTONS = { ok: "Leave", cancel: "Keep training" };

const planSession = createPlanSession(planParts, {
  speak,
  buzz: (pattern) => buzz(pattern),
  showScreen,
  confirmHint,
  beforeStart: () => (isSafetyHidden() ? true : showSafetyNotice()),
  runSkill: (item) => {
    openTraining(item.id, item);
    startTraining();
  },
  onEnd: () => {
    stopRest();
    stopEverything();
    allowScreenOff();
    workout = null;
    showTab(activeTab);
  },
});

// ---------- Welcome ----------

function finishWelcome(event) {
  event.preventDefault();
  const name = cleanName(nameInput.value);
  if (!name) {
    nameInput.focus();
    return;
  }
  userName = name;
  saveName(name); // If saving fails, the name is kept until the app is closed.
  markChanged("profile");
  showTab("home");
}

// ---------- Profile ----------

const isKnownSkill = (id) => Boolean(getSkill(id));
let details = loadDetails(isKnownSkill);

function renderAvatar() {
  const { avatarImg, avatarInitials, removePhoto } = profileParts;
  avatarImg.hidden = !details.photo;
  if (details.photo) {
    avatarImg.src = details.photo;
  } else {
    avatarImg.removeAttribute("src");
  }
  avatarInitials.hidden = Boolean(details.photo);
  avatarInitials.textContent = initials(userName) || "?";
  removePhoto.hidden = !details.photo;
}

function getLevelColor(level) {
  const skill = SKILLS.find((s) => s.level === level);
  return skill ? getSkillColors(skill.id).bright : "";
}

function renderProfile() {
  const progress = loadProgress();
  const level = currentLevel(progress);
  const numbers = overview(progress);
  const streak = getStreak(progress.practiceDays);

  renderAvatar();
  profileParts.name.textContent = userName;
  profileParts.level.textContent = level.completed ? "All levels completed" : `Level ${level.level} · ${level.name}`;
  profileParts.level.style.color = getLevelColor(level.level);

  const tiles = [
    ["Skills completed", numbers.skillsCompleted],
    ["Week streak", streak.weeks],
    ["Training days", numbers.trainingDays],
    ["Total reps", numbers.totalReps],
  ];
  profileParts.tiles.replaceChildren(
    ...tiles.map(([label, value]) => {
      const tile = document.createElement("div");
      tile.className = "stat-tile";
      tile.innerHTML = `<p class="stat-label"></p><p class="stat-value"></p>`;
      tile.querySelector(".stat-label").textContent = label;
      tile.querySelector(".stat-value").textContent = String(value);
      return tile;
    })
  );


  profileName.value = userName;
  profileParts.height.value = details.heightCm ?? "";
  profileParts.weight.value = details.weightKg ?? "";
  profileParts.year.value = details.birthYear ?? "";
  nameSaved.hidden = true;
}

function changeDetails(changes) {
  const result = updateDetails(changes, isKnownSkill);
  details = result.details;
  if ("photo" in changes || "goalSkill" in changes || "followedSkills" in changes) {
    markChanged("profile"); // body data is not synced
    requestSync();
  }
  return result.saved;
}

// Makes a small square photo (160 px) so it fits into the device storage.
function resizePhoto(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const size = 160;
      const side = Math.min(image.width, image.height);
      const photo = document.createElement("canvas");
      photo.width = size;
      photo.height = size;
      photo
        .getContext("2d")
        .drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(photo.toDataURL("image/jpeg", 0.8));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Not an image"));
    };
    image.src = url;
  });
}

async function changePhoto() {
  const file = profileParts.avatarInput.files?.[0];
  profileParts.avatarInput.value = "";
  if (!file) {
    return;
  }
  try {
    const photo = await resizePhoto(file);
    const saved = changeDetails({ photo });
    renderAvatar();
    if (!saved) {
      await confirmHint("Photo not saved", "There is not enough space on this device. The photo shows until you close the app.");
    }
  } catch (error) {
    await confirmHint("Could not use this photo", "Please pick a JPEG or PNG image.");
  }
}

// ---------- Settings ----------

const STRICTNESS_TEXT = {
  easy: "Reps count even if they are a little less deep. Good for getting started.",
  normal: "Reps need the full range. Form tips are given, but every full rep counts.",
  strict: "A rep only counts with good form, and hold time stops while your form breaks.",
};

function renderSettings() {
  for (const control of settingControls) {
    const value = settings[control.dataset.setting];
    if (control.type === "checkbox") {
      control.checked = value;
      continue;
    }
    for (const button of control.querySelectorAll("[data-value]")) {
      const active = button.dataset.value === String(value);
      button.classList.toggle("is-active", active);
      button.setAttribute("role", "radio");
      button.setAttribute("aria-checked", String(active));
    }
  }
  strictnessNote.textContent = STRICTNESS_TEXT[settings.strictness];
  renderReminders();
  helpSaved.hidden = true;
  voiceNote.hidden = true;
}

function changeSettings(changes) {
  settings = updateSettings(changes);
  markChanged("settings");
  requestSync();
  setVoiceOptions(settings);
  applyTheme(settings.appearance);
  renderSettings();
}

// Turns a data-value string back into the type of the default setting.
function settingValue(key, text) {
  return typeof DEFAULT_SETTINGS[key] === "number" ? Number(text) : text;
}

function showSettings() {
  renderSettings();
  showScreen("settings");
}

function saveProfileName(event) {
  event.preventDefault();
  const name = cleanName(profileName.value);
  if (!name) {
    profileName.focus();
    return;
  }
  const bodyFields = [
    [profileParts.height, BODY_LIMITS.heightCm, "Height", "cm"],
    [profileParts.weight, BODY_LIMITS.weightKg, "Weight", "kg"],
    [profileParts.year, BODY_LIMITS.birthYear, "Birth year", ""],
  ];
  for (const [input, { min, max }, label, unit] of bodyFields) {
    const value = Number(input.value);
    if (input.value !== "" && !(value >= min && value <= max)) {
      nameSaved.textContent = `${label} must be between ${min} and ${max}${unit ? ` ${unit}` : ""}.`;
      nameSaved.hidden = false;
      input.focus();
      return;
    }
  }
  if (name !== userName) {
    markChanged("profile");
  }
  userName = name;
  saveName(name);
  const saved = changeDetails({
    heightCm: profileParts.height.value,
    weightKg: profileParts.weight.value,
    birthYear: profileParts.year.value,
  });
  renderProfile();
  nameSaved.textContent = saved ? "Saved." : "Could not save on this device.";
  nameSaved.hidden = false;
}

function forget(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    // Storage blocked: nothing was stored either.
  }
  helpSaved.hidden = false;
}

async function resetProgress() {
  const ok = await confirmHint(
    "Reset all progress?",
    "All sets, goals, completed skills and your streak will be deleted. This cannot be undone."
  );
  if (ok) {
    saveProgress(createEmptyProgress());
    if (isSignedIn()) {
      resetCloudProgress().catch((error) => console.warn("Account progress not reset:", error));
    }
    showTab("home");
  }
}

// ---------- Browser storage for the safety notice ----------

function isSafetyHidden() {
  try {
    return localStorage.getItem(SAFETY_KEY) === "true";
  } catch (error) {
    return false;
  }
}

function hideSafetyForever() {
  try {
    localStorage.setItem(SAFETY_KEY, "true");
  } catch (error) {
    // Not saved, the notice will simply show again next time.
  }
}

// Shows the safety notice. Resolves to true if the user accepted it.
function showSafetyNotice() {
  return new Promise((resolve) => {
    safetyDialog.addEventListener(
      "close",
      () => {
        const choice = safetyDialog.returnValue;
        if (choice === "hide") {
          hideSafetyForever();
        }
        resolve(choice === "ok" || choice === "hide");
      },
      { once: true }
    );
    safetyDialog.returnValue = "";
    safetyDialog.showModal();
  });
}

// ---------- Hints (Continue / Cancel) ----------

// Only one hint can wait for an answer at a time. One shared "close"
// listener answers it, so an old dialog can never answer a newer one.
let resolveHint = null;
hintDialog.addEventListener("close", () => {
  const resolve = resolveHint;
  resolveHint = null;
  resolve?.(hintDialog.returnValue === "continue");
});

function confirmHint(title, text, { ok = "Continue", cancel = "Cancel" } = {}) {
  return new Promise((resolve) => {
    resolveHint?.(false);
    resolveHint = resolve;
    hintTitle.textContent = title;
    hintText.textContent = text;
    $("#hint-ok").textContent = ok;
    $("#hint-cancel").textContent = cancel;
    hintDialog.returnValue = "";
    hintDialog.showModal();
  });
}

// ---------- Skill sheet and skill choice ----------

let sheetSkill = null;

function openSkillSheet(skill, levelUnlocked, isCurrent = false) {
  sheetSkill = skill;
  fillSkillSheet(sheetParts, skill, levelUnlocked, isCurrent);
  // A locked skill can't be started: the steps before it come first.
  sheetStart.hidden = !isSkillUnlocked(loadProgress(), skill.id);
  sheetFocus.hidden = !canFocus(skill.id);
  // Only end goals can be followed; a followed step can still be removed.
  sheetFollow.hidden = !canFocus(skill.id) || (!isGoalSkill(skill.id) && !details.followedSkills.includes(skill.id));
  sheetFollow.textContent = details.followedSkills.includes(skill.id) ? "Remove from my skills" : "Add to my skills";
  const blocker = loadPlan().ready ? focusBlocker(loadProgress(), loadPlan(), skill.id) : null;
  sheetFocusNote.hidden = !blocker || sheetFocus.hidden;
  sheetFocusNote.textContent = blocker ? `Focus training: ${blocker}` : "";
  sheet.returnValue = "";
  sheet.showModal();
}

sheet.addEventListener("close", () => {
  if (sheet.returnValue === "start" && sheetSkill) {
    chooseSkill(sheetSkill);
  } else if (sheet.returnValue === "focus" && sheetSkill) {
    startFocus(sheetSkill.id);
  } else if (sheet.returnValue === "follow" && sheetSkill) {
    const { full } = changeFollowed(sheetSkill.id);
    if (full) {
      confirmHint("My skills is full", `You follow ${MAX_FOLLOWED} skills. Remove one on Home first.`, { ok: "OK", cancel: "Close" });
    }
    renderHome();
  }
});

// Tapping the dark area outside the sheet closes it.
sheet.addEventListener("click", (event) => {
  if (event.target === sheet) {
    sheet.close("cancel");
  }
});

// Any unlocked skill can be trained. Coach-only skills show a safety hint
// first; locked skills can't be started.
async function chooseSkill(skill) {
  if (skill.coachRequired) {
    const ok = await confirmHint(
      "Coach required",
      "This skill puts very high load on shoulders and elbows. Only train it with a qualified coach, proper equipment and assistance."
    );
    if (!ok) {
      return;
    }
  }

  if (!isSkillUnlocked(loadProgress(), skill.id)) {
    await confirmHint("Not unlocked yet", `Complete level ${skill.level - 1} first. Then this skill opens up.`, {
      ok: "OK",
      cancel: "Close",
    });
    return;
  }

  openTraining(skill.id);
}

// ---------- Training ----------

function setTrainingState(state) {
  trainingState = state;
  trainingIntro.hidden = state !== "intro";
  cameraBox.hidden = state !== "running";
  flipCameraButton.hidden = state !== "running" || !hasTwoCameras;
  restBox.hidden = state !== "rest";
  statsBox.hidden = state === "intro" || state === "rest";
  pauseButton.hidden = state === "intro" || state === "rest";
  finishButton.hidden = state === "intro" || state === "rest";
  pauseButton.textContent = state === "paused" ? "Resume" : "Pause";
}

function resetSet() {
  tracker = createTracker(exercise, { strictness: settings.strictness });
  guide = null;
  skipGuideButton.hidden = true;
  lastState = null;
  lastPartialAt = 0;
  lastAnnouncedHold = 0;
  message.textContent = "";
  angleText.textContent = "";
  feedbackText.textContent = "";
  repsText.textContent = "";
}

// planItem: the exercise of a training plan (sets, target, rest), or null.
function openTraining(skillId, planItem = null) {
  const skill = getSkill(skillId);
  currentSkillId = skillId;
  currentPlanItem = planItem;
  exercise = getExercise(skillId);
  trainingTitle.textContent = skill.name;
  skillCamera.textContent = CAMERA_VIEWS[skill.camera];
  skillCue.textContent = `“${skill.cue}”`;
  skillBeta.hidden = !skill.beta;
  // The guide is on by default until the user has finished it once for this skill.
  guideOption.hidden = !exercise.setup;
  guideToggle.checked = Boolean(exercise.setup) && guideStartsOn(settings.setupMode, loadGuideSeen().has(skillId));
  workout = null;
  renderWorkoutChoices();
  // In a training plan the plan sets the sets and rest.
  workoutCard.hidden = Boolean(planItem);
  resetSet();
  setTrainingState("intro");
  showScreen("training");
}

// ---------- Sets and rest ----------

function renderWorkoutChoices() {
  const { sets, restSeconds } = settings;
  const parts = workoutParts;
  parts.setsValue.textContent = String(sets);
  parts.restValue.textContent = formatClock(restSeconds);
  parts.setsDown.disabled = sets <= SETS_LIMITS.min;
  parts.setsUp.disabled = sets >= SETS_LIMITS.max;
  parts.restDown.disabled = restSeconds <= REST_LIMITS.min;
  parts.restUp.disabled = restSeconds >= REST_LIMITS.max;
  const isDefault = sets === DEFAULT_SETTINGS.sets && restSeconds === DEFAULT_SETTINGS.restSeconds;
  parts.reset.hidden = isDefault;
  parts.reset.textContent = `Back to default (${DEFAULT_SETTINGS.sets} sets · ${formatClock(DEFAULT_SETTINGS.restSeconds)})`;
}

function changeWorkoutChoice(changes) {
  settings = updateSettings(changes);
  markChanged("settings");
  renderWorkoutChoices();
}

workoutParts.setsDown.addEventListener("click", () => changeWorkoutChoice({ sets: stepValue(settings.sets, -1, SETS_LIMITS) }));
workoutParts.setsUp.addEventListener("click", () => changeWorkoutChoice({ sets: stepValue(settings.sets, 1, SETS_LIMITS) }));
workoutParts.restDown.addEventListener("click", () =>
  changeWorkoutChoice({ restSeconds: stepValue(settings.restSeconds, -1, REST_LIMITS) })
);
workoutParts.restUp.addEventListener("click", () =>
  changeWorkoutChoice({ restSeconds: stepValue(settings.restSeconds, 1, REST_LIMITS) })
);
workoutParts.reset.addEventListener("click", () =>
  changeWorkoutChoice({ sets: DEFAULT_SETTINGS.sets, restSeconds: DEFAULT_SETTINGS.restSeconds })
);

function showSetLabel() {
  const sets = workout && workout.sets > 1 ? `Set ${workout.currentSet} of ${workout.sets}` : "";
  const goal = currentPlanItem ? `Goal ${describeTarget(currentPlanItem).text}` : "";
  setLabel.textContent = [sets, goal].filter(Boolean).join(" · ");
}

const secondsWords = (n) => `${n} ${n === 1 ? "second" : "seconds"}`;

function describeAmount(result) {
  if (exercise.measure === "hold") {
    return `${result.seconds} s`;
  }
  return `${result.reps} ${result.reps === 1 ? "rep" : "reps"}`;
}

// The screen must stay on: the phone stands on the floor during the whole workout.
async function keepScreenOn() {
  try {
    wakeLock = (await navigator.wakeLock?.request("screen")) ?? null;
  } catch (error) {
    wakeLock = null; // Not supported or not allowed: the app still works.
  }
}

function allowScreenOff() {
  wakeLock?.release().catch(() => {});
  wakeLock = null;
}

function startRest(result) {
  const seconds = workout.restSeconds;
  rest = { endsAt: Date.now() + seconds * 1000, lastCallout: Infinity, timer: 0 };
  restNext.textContent = `Next: set ${workout.currentSet} of ${workout.sets}`;
  restLast.textContent = `Set ${workout.finishedSets}: ${describeAmount(result)} · ${result.score}% form`;
  setTrainingState("rest");
  const spokenAmount = exercise.measure === "hold" ? secondsWords(result.seconds) : describeAmount(result);
  speak(`Set ${workout.finishedSets} done. ${spokenAmount}. Rest ${describeRest(seconds)}.`, {
    priority: true,
  });
  tickRest();
  rest.timer = setInterval(tickRest, 250);
}

function stopRest() {
  if (rest) {
    clearInterval(rest.timer);
  }
  rest = null;
}

function tickRest() {
  if (!rest) {
    return;
  }
  const remaining = (rest.endsAt - Date.now()) / 1000;
  restClock.textContent = formatClock(remaining);

  if (remaining <= 0) {
    stopRest();
    buzz([200, 100, 200]);
    startNextSet();
    return;
  }

  // Say only the closest callout that was just reached (30, 10, 3, 2, 1).
  const reached = REST_CALLOUTS.filter((at) => remaining <= at && at < rest.lastCallout);
  if (reached.length > 0) {
    const at = Math.min(...reached);
    rest.lastCallout = at;
    speak(at >= 10 ? `${at} seconds.` : String(at), { priority: true });
  }
}

// ---------- Countdown and vibration ----------

function buzz(pattern) {
  if (settings.vibration) {
    navigator.vibrate?.(pattern); // Android browsers only; the store app will use the phone's haptics.
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Counts down before a set so there is time to get into position.
// Returns false when the training was paused or closed during the countdown.
async function runCountdown() {
  const seconds = settings.countdown;
  if (seconds === 0) {
    return true;
  }
  const token = ++countdownToken;
  countdownBox.hidden = false;
  for (let left = seconds; left > 0; left -= 1) {
    countdownBox.textContent = String(left);
    speak(String(left), { priority: true });
    buzz(40);
    await wait(1000);
    if (token !== countdownToken || trainingState !== "running") {
      return false;
    }
  }
  countdownBox.hidden = true;
  speak("Go!", { priority: true });
  buzz([80, 60, 80]);
  return true;
}

function cancelCountdown() {
  countdownToken += 1;
  countdownBox.hidden = true;
}

async function startNextSet() {
  resetSet();
  showSetLabel();
  const cameraStarted = await startCamera();
  if (!cameraStarted) {
    setTrainingState("paused");
    return;
  }
  setTrainingState("running");
  speak(`Set ${workout.currentSet}. Get into position.`, { priority: true });
  startAnalysis();
}

// The iOS app ships the WASM files and the model inside the app (see
// vite.config.mjs); the web app loads them from the internet.
const POSE_FILES = __NATIVE_APP__
  ? { wasm: "/mediapipe", model: "/mediapipe/pose_landmarker_lite.task" }
  : {
      wasm: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${__MEDIAPIPE_VERSION__}/wasm`,
      model:
        "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
    };

async function loadPoseModel() {
  const vision = await FilesetResolver.forVisionTasks(POSE_FILES.wasm);

  poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: POSE_FILES.model },
    runningMode: "VIDEO",
    numPoses: 1,
  });
}

async function startCamera() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: settings.camera },
      audio: false,
    });
    video.srcObject = stream;
    cameraBox.classList.toggle("is-mirrored", settings.camera === "user" && settings.mirror);
    // Device lists are only complete after camera access was allowed.
    checkCameras();
    return true;
  } catch (error) {
    message.textContent = "Could not access the camera. Please allow camera access.";
    return false;
  }
}

async function checkCameras() {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    hasTwoCameras = devices.filter((device) => device.kind === "videoinput").length > 1;
  } catch (error) {
    hasTwoCameras = false;
  }
  flipCameraButton.hidden = trainingState !== "running" || !hasTwoCameras;
}

// Switches between front and back camera while filming. The set keeps running.
async function flipCamera() {
  const previous = settings.camera;
  flipCameraButton.disabled = true;
  stopCamera();
  settings = updateSettings({ camera: previous === "user" ? "environment" : "user" });
  let started = await startCamera();
  if (!started) {
    // The other camera did not start: go back to the one that worked.
    settings = updateSettings({ camera: previous });
    started = await startCamera();
  }
  if (started) {
    message.textContent = "";
  }
  flipCameraButton.disabled = false;
}

flipCameraButton.addEventListener("click", flipCamera);

// Turns the camera fully off (the camera light goes out).
function stopCamera() {
  if (stream) {
    for (const track of stream.getTracks()) {
      track.stop();
    }
  }
  stream = null;
  video.srcObject = null;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function startAnalysis() {
  running = true;
  animationId = requestAnimationFrame(detectPose);
}

function stopAnalysis() {
  running = false;
  cancelAnimationFrame(animationId);
}

function stopEverything() {
  cancelCountdown();
  stopAnalysis();
  stopCamera();
  window.speechSynthesis.cancel();
}

// Shows and speaks feedback. Speaks only when the state changes.
function giveFeedback(state, text, spokenText) {
  feedbackText.textContent = text;
  // "Counts only": form tips are shown but not spoken. Position prompts are still spoken.
  const isFormTip = !state.startsWith("position:") && state !== "not_visible";
  if (settings.coachTalk === "counts" && isFormTip) {
    lastState = state;
    return;
  }
  if (state !== lastState) {
    const spoken = speak(spokenText);
    if (spoken) {
      lastState = state;
    }
  }
}

function drawSkeleton(landmarks) {
  // Draw the bones (lines between joints)
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  for (const connection of PoseLandmarker.POSE_CONNECTIONS) {
    const from = landmarks[connection.start];
    const to = landmarks[connection.end];
    ctx.beginPath();
    ctx.moveTo(from.x * canvas.width, from.y * canvas.height);
    ctx.lineTo(to.x * canvas.width, to.y * canvas.height);
    ctx.stroke();
  }

  // Draw the joints (dots)
  ctx.fillStyle = "#c6f432";
  for (const point of landmarks) {
    ctx.beginPath();
    ctx.arc(point.x * canvas.width, point.y * canvas.height, 5, 0, 2 * Math.PI);
    ctx.fill();
  }
}

// Shows reps or hold time and speaks counts.
function showProgress(result) {
  if (exercise.measure === "hold") {
    const seconds = result.holdSeconds;
    if (seconds > 0 && seconds % HOLD_ANNOUNCE_EVERY === 0 && seconds !== lastAnnouncedHold) {
      lastAnnouncedHold = seconds;
      speak(`${seconds} seconds`, { priority: true });
    }
    if (seconds === 0) {
      lastAnnouncedHold = 0;
    }
    repsText.textContent = `${seconds} s · best ${result.bestHoldSeconds} s`;
    return;
  }

  if (result.event === "rep") {
    speak(String(result.reps), { priority: true });
  } else if (result.event === "partial") {
    lastPartialAt = Date.now();
    if (settings.coachTalk === "full") {
      speak(exercise.rep.partialCue ?? "Use the full range.", { priority: true });
    }
  } else if (result.event === "rejected") {
    lastRejectedAt = Date.now();
    speak(settings.coachTalk === "full" ? "Not counted. Keep your form clean." : "Not counted.", { priority: true });
  }
  const depthHint =
    Date.now() - lastPartialAt < 3000 ? " · full range!" : Date.now() - lastRejectedAt < 3000 ? " · not counted (form)" : "";
  repsText.textContent = `${result.reps} ${result.reps === 1 ? "rep" : "reps"}${depthHint}`;
}

function runGuide(pose) {
  const step = guide.update(pose, performance.now());
  feedbackText.textContent = step.text;
  repsText.textContent = step.done ? "" : `Step ${step.step} of ${guide.total}`;
  if (step.isNew) {
    speak(step.spoken, { priority: true });
  }
  if (step.done) {
    endGuide();
  }
}

function detectPose() {
  if (!running) {
    return;
  }

  if (video.videoWidth > 0) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const result = poseLandmarker.detectForVideo(video, performance.now());
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Nobody in view yet: the guide still speaks its first step.
    if (guide && result.landmarks.length === 0) {
      runGuide({ visible: false });
    }

    for (const landmarks of result.landmarks) {
      if (settings.skeleton) {
        drawSkeleton(landmarks);
      }

      const pose = buildPose(landmarks, canvas.width, canvas.height);
      angleText.textContent = `Tracking ${pose.side.name} side · elbow ${Math.round(pose.m.elbow)}°`;

      // Guided setup first: one instruction at a time until the user is in position.
      if (guide) {
        runGuide(pose);
        continue;
      }

      const frame = tracker.update(pose, performance.now());
      giveFeedback(frame.state, frame.text, frame.spoken);
      if (frame.inPosition) {
        showProgress(frame);
      }
    }
  }
  animationId = requestAnimationFrame(detectPose);
}

async function startTraining() {
  // Show the safety notice first, unless the user chose to hide it
  // (a training plan shows it once at its start).
  if (!currentPlanItem && !isSafetyHidden()) {
    const accepted = await showSafetyNotice();
    if (!accepted) {
      return;
    }
  }

  const cameraStarted = await startCamera();
  if (!cameraStarted) {
    return;
  }
  workout = createWorkout(
    currentPlanItem
      ? { sets: currentPlanItem.sets, restSeconds: currentPlanItem.restSeconds }
      : { sets: settings.sets, restSeconds: settings.restSeconds }
  );
  progressSaveFailed = false;
  keepScreenOn();
  showSetLabel();
  setTrainingState("running");

  if (guideToggle.checked && exercise.setup) {
    guide = createGuide(exercise.setup);
    skipGuideButton.hidden = false;
  }

  try {
    if (!poseLandmarker) {
      message.textContent = "Loading your coach...";
      await loadPoseModel();
    }
    message.textContent = "";
    if (await runCountdown()) {
      startAnalysis();
    }
  } catch (error) {
    console.error(error);
    stopCamera();
    setTrainingState("intro");
    message.textContent = "Could not load the pose model.";
  }
}

// Pausing turns the camera off. The reps and statistics of the set are kept.
function pauseTraining() {
  stopEverything();
  message.textContent = "Paused. Tap Resume when you are ready.";
  setTrainingState("paused");
}

async function resumeTraining() {
  const cameraStarted = await startCamera();
  if (!cameraStarted) {
    return;
  }
  message.textContent = "";
  lastState = null;
  setTrainingState("running");
  if (await runCountdown()) {
    startAnalysis();
  }
}

// Leaving the training without "Finish set" does not save the set.
async function closeTraining() {
  if (planSession.isActive()) {
    const leave = await confirmHint("Leave training?", LEAVE_PLAN_TEXT, LEAVE_PLAN_BUTTONS);
    if (leave) planSession.leave();
    return;
  }
  const savedSets = workout?.finishedSets ?? 0;
  const setRunning = trainingState !== "intro" && trainingState !== "rest" && tracker.hasData();
  if (setRunning || savedSets > 0) {
    const parts = [];
    if (setRunning) parts.push("This set will not be saved.");
    if (savedSets > 0) parts.push(`Your ${savedSets} finished ${savedSets === 1 ? "set is" : "sets are"} saved.`);
    const leave = await confirmHint("Leave workout?", parts.join(" "));
    if (!leave) {
      return;
    }
  }
  stopRest();
  stopEverything();
  allowScreenOff();
  workout = null;
  showTab(activeTab);
}

// Ends the set: stops the camera, saves the set, then rests or shows the results.
function finishSet() {
  stopEverything();

  if (!tracker.hasData()) {
    if (workout && workout.finishedSets > 0) {
      showWorkoutResults(); // Ended early: show the sets that were done.
    } else {
      showEmptyResults();
    }
    return;
  }

  const result = tracker.summary();
  const update = recordSet(loadProgress(), currentSkillId, result);
  if (!saveProgress(update.progress)) {
    progressSaveFailed = true;
  }
  requestSync();
  workout.addSet(result, update);

  if (workout.isFinished()) {
    showWorkoutResults();
  } else {
    startRest(result);
  }
}

function fillResultsHeader(title) {
  resultsTitle.textContent = title;
  summarySkill.textContent = getSkill(currentSkillId).name;
  summaryErrors.replaceChildren();
  summarySets.replaceChildren();
  summaryProgress.textContent = "";
  summaryStreak.textContent = describeStreak(getStreak(loadProgress().practiceDays));
}

function addListItem(list, text) {
  const item = document.createElement("li");
  item.textContent = text;
  list.appendChild(item);
}

// In a training plan the next exercise follows instead of the results screen.
function continuePlan(summary) {
  stopRest();
  workout = null;
  currentPlanItem = null;
  planSession.skillFinished(summary);
}

function showEmptyResults() {
  if (planSession.isActive()) {
    continuePlan(null);
    return;
  }
  allowScreenOff();
  fillResultsHeader("Set finished");
  summaryAmountLabel.textContent = exercise.measure === "hold" ? "Best hold" : "Reps";
  summaryScoreLabel.textContent = "Form score";
  summaryReps.textContent = "–";
  summaryScore.textContent = "–";
  summarySetsCard.hidden = true;
  summaryNotesTitle.textContent = "Form notes";
  addListItem(summaryErrors, "No set recorded. Get into the starting position first, then finish your set.");
  workout = null;
  showScreen("results");
}

const NEWS_TEXT = {
  completed: "Skill completed! Well done.",
  goal: "Goal reached! Reach it again on another day to complete this skill.",
  practice: "Practice counted for this week.",
};

function showWorkoutResults() {
  if (planSession.isActive()) {
    continuePlan(workout.summary());
    return;
  }
  stopRest();
  allowScreenOff();
  const summary = workout.summary();
  const isHold = exercise.measure === "hold";
  const many = summary.sets.length > 1;

  fillResultsHeader(many ? "Workout finished" : "Set finished");
  summaryAmountLabel.textContent = isHold ? "Best hold" : many ? "Total reps" : "Reps";
  summaryReps.textContent = isHold ? `${summary.bestSeconds} s` : String(summary.totalReps);
  summaryScoreLabel.textContent = many ? "Avg. form" : "Form score";
  summaryScore.textContent = `${summary.averageScore}%`;

  summarySetsCard.hidden = !many;
  summary.sets.forEach((set, index) => {
    const item = document.createElement("li");
    item.className = "set-item";
    const name = document.createElement("span");
    name.className = "set-name";
    name.textContent = `Set ${index + 1}`;
    const value = document.createElement("span");
    value.className = "set-value";
    value.textContent = `${describeAmount(set)} · ${set.score}%`;
    item.append(name, value);
    summarySets.appendChild(item);
  });

  summaryNotesTitle.textContent = many ? "Form notes (last set)" : "Form notes";
  const notes = summary.errors.length === 0 ? ["No form issues found. Nice work!"] : summary.errors;
  for (const note of notes) {
    addListItem(summaryErrors, note);
  }

  summaryProgress.textContent = NEWS_TEXT[summary.news] ?? "";
  if (progressSaveFailed) {
    summaryProgress.textContent += " (Progress could not be saved in this browser.)";
  }

  showScreen("results");
  // Short sentences, so each one has a recording (see scripts/voice-lines.mjs).
  const amount = isHold
    ? `Best hold. ${secondsWords(summary.bestSeconds)}.`
    : `${many ? "In total. " : ""}${summary.totalReps} ${summary.totalReps === 1 ? "rep" : "reps"}.`;
  const completedText = summary.news === "completed" ? " Skill completed. Well done." : "";
  speak(
    `${many ? "Workout" : "Set"} finished. ${amount} ${many ? "Average form." : "Form score."} ${summary.averageScore} percent.${completedText}`,
    { priority: true }
  );
  workout = null;
}

// ---------- Events ----------

welcomeForm.addEventListener("submit", finishWelcome);
for (const tab of tabs) {
  tab.addEventListener("click", () => showTab(tab.dataset.tab));
}
skillSearch.addEventListener("input", () => {
  skillFilter = { ...skillFilter, query: skillSearch.value };
  renderSkillList(skillList, loadProgress(), skillFilter, openSkillSheet);
});
safetyLink.addEventListener("click", showSafetyNotice);
todayParts.start.addEventListener("click", startToday);
todayParts.change.addEventListener("click", openPlanDialog);
pathParts.change.addEventListener("click", openPlanDialog);
pathParts.focus.addEventListener("click", () => startFocus(details.goalSkill));
homeParts.mode.addEventListener("click", (event) => {
  const button = event.target.closest("[data-value]");
  if (button) changeHomeMode(button.dataset.value);
});
homeParts.add.addEventListener("click", openFollowDialog);
homeParts.todayStart.addEventListener("click", () => {
  if (homeParts.today.dataset.skill) startFocus(homeParts.today.dataset.skill);
});
homeParts.todayChange.addEventListener("click", openPlanDialog);
sweatParts.minutes.addEventListener("click", (event) => {
  const button = event.target.closest("[data-value]");
  if (button) {
    workoutMinutes = Number(button.dataset.value);
    renderWorkout();
  }
});
sweatParts.start.addEventListener("click", startWorkout);
sweatParts.change.addEventListener("click", async () => {
  await openPlanDialog();
  renderWorkout();
});
for (const key of ["minutes", "daysPerWeek"]) {
  planChoices[key].addEventListener("click", (event) => {
    const button = event.target.closest("[data-value]");
    if (button) {
      planDraft = { ...planDraft, [key]: Number(button.dataset.value) };
      renderPlanChoices();
    }
  });
}
planChoices.equipment.addEventListener("click", (event) => {
  const button = event.target.closest("[data-value]");
  if (!button) return;
  const item = button.dataset.value;
  const has = planDraft.equipment.includes(item);
  planDraft = { ...planDraft, equipment: has ? planDraft.equipment.filter((e) => e !== item) : [...planDraft.equipment, item] };
  renderPlanChoices();
});
startButton.addEventListener("click", startTraining);
closeTrainingButton.addEventListener("click", closeTraining);
pauseButton.addEventListener("click", () => {
  if (trainingState === "paused") {
    resumeTraining();
  } else {
    pauseTraining();
  }
});
finishButton.addEventListener("click", finishSet);
skipGuideButton.addEventListener("click", () => {
  window.speechSynthesis.cancel();
  endGuide();
  feedbackText.textContent = "";
  repsText.textContent = "";
});
newSetButton.addEventListener("click", () => openTraining(currentSkillId));
restAddButton.addEventListener("click", () => {
  if (rest) {
    rest.endsAt += 30000;
    rest.lastCallout = Infinity;
    tickRest();
  }
});
restSkipButton.addEventListener("click", () => {
  if (rest) {
    rest.endsAt = Date.now();
    tickRest();
  }
});
restEndButton.addEventListener("click", showWorkoutResults);
// The browser drops the wake lock when the app is in the background.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && workout && (!wakeLock || wakeLock.released)) {
    keepScreenOn();
  }
});
doneButton.addEventListener("click", () => {
  window.speechSynthesis.cancel();
  showTab(activeTab);
});

nameForm.addEventListener("submit", saveProfileName);
profileParts.avatarButton.addEventListener("click", () => profileParts.avatarInput.click());
profileParts.avatarInput.addEventListener("change", changePhoto);
profileParts.removePhoto.addEventListener("click", () => {
  changeDetails({ photo: "" });
  renderAvatar();
});
openSettingsButton.addEventListener("click", showSettings);
closeSettingsButton.addEventListener("click", () => showTab("profile"));
for (const control of settingControls) {
  const key = control.dataset.setting;
  if (control.type === "checkbox") {
    control.addEventListener("change", () => changeSettings({ [key]: control.checked }));
  } else {
    control.addEventListener("click", (event) => {
      const button = event.target.closest("[data-value]");
      if (button) {
        changeSettings({ [key]: settingValue(key, button.dataset.value) });
      }
    });
  }
}
// Shows that the button worked, and a hint when no sound starts.
testVoiceButton.addEventListener("click", () => {
  voiceNote.hidden = true;
  if (!settings.voice) {
    voiceNote.textContent = "Spoken coaching is off. Turn it on above to hear the coach.";
    voiceNote.hidden = false;
    return;
  }
  if (!window.speechSynthesis) {
    voiceNote.textContent = "This browser cannot speak. Try Safari or Chrome.";
    voiceNote.hidden = false;
    return;
  }
  let started = false;
  testVoiceButton.textContent = "Speaking…";
  const done = () => {
    testVoiceButton.textContent = "Test voice";
  };
  setTimeout(() => {
    if (started) return;
    done();
    voiceNote.textContent = "No sound? Turn off silent mode and turn the volume up, then try again.";
    voiceNote.hidden = false;
  }, 2500);
  speak("Ready when you are.", {
    priority: true,
    onStart: () => {
      started = true;
    },
    onEnd: done,
  });
});
resetGuidesButton.addEventListener("click", () => forget(GUIDE_SEEN_KEY));
resetSafetyButton.addEventListener("click", () => forget(SAFETY_KEY));
resetProgressButton.addEventListener("click", resetProgress);

// ---------- Reminders (iOS app only) ----------

const reminderParts = {
  section: $("#reminders-section"),
  toggle: $("#reminder-toggle"),
  options: $("#reminder-options"),
  days: $("#reminder-days"),
  time: $("#reminder-time"),
  note: $("#reminder-note"),
};
reminderParts.section.hidden = !__NATIVE_APP__;
// Monday first, like the calendar in the app
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

function renderReminders() {
  if (!__NATIVE_APP__) return;
  reminderParts.toggle.checked = settings.reminders;
  reminderParts.options.hidden = !settings.reminders;
  reminderParts.time.value = settings.reminderTime;
  reminderParts.days.innerHTML = WEEK_ORDER.map((day) => {
    const active = settings.reminderDays.includes(day);
    return `<button type="button" class="chip${active ? " is-active" : ""}" data-day="${day}" aria-pressed="${active}">${WEEKDAY_NAMES[day]}</button>`;
  }).join("");
}

// Plans the reminders of the next two weeks again. `ask` shows the iPhone
// permission question (only after the user turned reminders on).
async function refreshReminders({ ask = false } = {}) {
  if (!__NATIVE_APP__) return;
  try {
    const plan = loadPlan();
    const result = await syncReminders(
      settings,
      {
        trainedToday: loadProgress().practiceDays.includes(toBerlinDay(new Date())),
        sessionName: plan.ready ? DAY_TYPES[nextDayType(plan)].name : "",
      },
      { ask }
    );
    reminderParts.note.hidden = result !== "denied";
    reminderParts.note.textContent =
      "Notifications are turned off for this app. Turn them on in the iPhone settings under Notifications.";
  } catch (error) {
    console.warn("Reminders not scheduled:", error);
  }
}

function changeReminders(changes) {
  changeSettings(changes);
  refreshReminders({ ask: changes.reminders === true });
}

reminderParts.toggle.addEventListener("change", () => changeReminders({ reminders: reminderParts.toggle.checked }));
reminderParts.time.addEventListener("change", () => {
  if (reminderParts.time.value) changeReminders({ reminderTime: reminderParts.time.value });
});
reminderParts.days.addEventListener("click", (event) => {
  const button = event.target.closest("[data-day]");
  if (button) changeReminders({ reminderDays: toggleReminderDay(settings.reminderDays, Number(button.dataset.day)) });
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") refreshReminders();
});

// ---------- Start ----------

// Offline support and model cache for the installed app (see public/sw.js).
// Not in development, so the dev server always shows fresh files.
// The iOS app has its files inside the app and needs no service worker.
if ("serviceWorker" in navigator && import.meta.env.PROD && !__NATIVE_APP__) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((error) => {
    console.warn("Service worker not registered:", error);
  });
}

if (userName) {
  showTab("home");
} else {
  showScreen("welcome");
}

// ---------- Account (optional) ----------

function readLocalData() {
  return {
    progress: loadProgress(),
    settings,
    profile: toCloudProfile(userName, details),
    ...loadSyncState(),
  };
}

// Saves the merged data from a sync and redraws the open tab.
function applySyncedData(merged) {
  saveProgress(merged.progress);
  settings = updateSettings(merged.settings);
  setVoiceOptions(settings);
  applyTheme(settings.appearance);
  if (merged.profile.name) {
    userName = merged.profile.name;
    saveName(userName);
  }
  details = updateDetails(
    { photo: merged.profile.photo, goalSkill: merged.profile.goalSkill, followedSkills: merged.profile.followedSkills },
    isKnownSkill
  ).details;
  saveSyncState({
    settingsChangedAt: merged.settingsChangedAt,
    profileChangedAt: merged.profileChangedAt,
    lastSyncAt: new Date().toISOString(),
  });
  if (!screens.home.hidden) renderHome();
  if (!screens.stats.hidden) renderStats(statsParts, loadProgress(), statsState);
  if (!screens.profile.hidden) renderProfile();
  if (!screens.settings.hidden) renderSettings();
}

// The demo never signs in, so sample data can never reach a real account.
if (DEMO) {
  // "?demo&shots" leaves out the banner, for clean screenshots.
  if (!new URLSearchParams(location.search).has("shots")) {
    document.body.classList.add("is-demo");
    $("#demo-banner").hidden = false;
  }
} else {
  initAccount({ readLocal: readLocalData, writeLocal: applySyncedData, confirm: confirmHint });
}
