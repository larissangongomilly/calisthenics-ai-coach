// Runs a training plan session (see plan.js): the overview, the drills with
// their timer, the "next up" screen before each camera exercise and the
// summary. The camera exercises themselves run in the normal training screen
// (main.js), which reports back with skillFinished().
import { getDrill } from "./drills.js";
import { getSkillColors, renderFigure } from "./figures.js";
import { addSession, estimateMinutes, loadPlan, savePlan, sessionsThisWeek } from "./plan.js";
import { cameraSentence } from "./setups.js";
import { getSkill } from "./skills.js";
import { formatClock } from "./workout.js";

const BLOCK_NAMES = { warmup: "Warm-up", skill: "Skill practice", support: "Support", workout: "Workout", strength: "Strength", stretch: "Stretching" };
const FIRST_SETUP_SECONDS = 20; // time to place the phone before the first camera exercise
const AFTER_DRILL_SECONDS = 15;

// "8 reps" / "20 s" (shown) and "8 reps." / "20 seconds." (spoken)
export function describeTarget(item) {
  const skill = getSkill(item.id);
  const n = item.target;
  if (skill.measure === "hold") {
    return { text: `${n} s`, spoken: `${n} ${n === 1 ? "second" : "seconds"}.` };
  }
  return { text: `${n} ${n === 1 ? "rep" : "reps"}`, spoken: `${n} ${n === 1 ? "rep" : "reps"}.` };
}

// What the coach says before a camera exercise. Short sentences, so each one
// has a recording (see scripts/voice-lines.mjs).
export function nextUpSentences(item, sameCamera) {
  const skill = getSkill(item.id);
  return [
    "Next up.",
    `${skill.name}.`,
    `${item.sets} ${item.sets === 1 ? "set" : "sets"}.`,
    describeTarget(item).spoken,
    sameCamera ? "Phone stays where it is." : cameraSentence(item.id),
  ];
}

export function createPlanSession(parts, { speak, buzz, showScreen, confirmHint, beforeStart, runSkill, onEnd }) {
  let session = null; // { items, name, minutes }
  let index = -1;
  let results = []; // { id, summary } per camera exercise
  let clock = null; // { remaining, onEnd, timer, paused }
  let lastCamera = null;

  function stopClock() {
    if (clock) clearInterval(clock.timer);
    clock = null;
  }

  // Runs a countdown on the step screen. Says 3, 2, 1 at the end.
  function runClock(seconds, done) {
    stopClock();
    const current = { remaining: seconds, done, paused: false, timer: 0 };
    clock = current;
    parts.stepClock.textContent = formatClock(seconds);
    parts.stepPause.textContent = "Pause";
    current.timer = setInterval(() => {
      if (current.paused) return;
      current.remaining -= 1;
      parts.stepClock.textContent = formatClock(current.remaining);
      if (current.remaining > 0 && current.remaining <= 3) {
        speak(String(current.remaining), { priority: true });
      }
      if (current.remaining <= 0) {
        stopClock();
        buzz([200, 100, 200]);
        done();
      }
    }, 1000);
  }

  function nextLabel() {
    const next = session.items[index + 1];
    if (!next) return "Last one";
    return `Next: ${next.type === "drill" ? getDrill(next.id).name : getSkill(next.id).name}`;
  }

  function showStep({ label, name, text, camera = null, figure = null, skipText }) {
    parts.overview.hidden = true;
    parts.done.hidden = true;
    parts.step.hidden = false;
    parts.stepLabel.textContent = label;
    parts.stepName.textContent = name;
    parts.stepText.textContent = text;
    parts.stepCamera.hidden = !camera;
    parts.stepCamera.textContent = camera ?? "";
    parts.stepFigure.hidden = !figure;
    parts.stepFigure.innerHTML = figure ?? "";
    parts.stepNext.textContent = nextLabel();
    parts.stepSkip.textContent = skipText;
    showScreen("plan");
  }

  function position() {
    return `${index + 1} of ${session.items.length}`;
  }

  function showDrill(item) {
    const drill = getDrill(item.id);
    showStep({
      label: `${BLOCK_NAMES[item.block]} · ${position()}`,
      name: drill.name,
      text: drill.cue,
      skipText: "Skip",
    });
    speak(`${drill.name}. ${drill.cue}`, { priority: true });
    runClock(item.seconds, next);
  }

  function showNextUp(item) {
    const skill = getSkill(item.id);
    const previous = session.items[index - 1];
    const sameCamera = lastCamera === skill.camera;
    const target = describeTarget(item);
    showStep({
      label: `${BLOCK_NAMES[item.block]} · ${position()}`,
      name: skill.name,
      text: `${item.sets} ${item.sets === 1 ? "set" : "sets"} · ${target.text} each`,
      camera: sameCamera ? "Your phone stays where it is." : cameraSentence(item.id),
      figure: renderFigure(item.id, getSkillColors(item.id).bright, "var(--bg)"),
      skipText: "Start now",
    });
    speak(nextUpSentences(item, sameCamera).join(" "), { priority: true });
    const seconds = lastCamera === null ? FIRST_SETUP_SECONDS : previous?.type === "skill" ? item.restSeconds : AFTER_DRILL_SECONDS;
    runClock(seconds, () => {
      lastCamera = skill.camera;
      runSkill(item);
    });
  }

  function next() {
    index += 1;
    const item = session.items[index];
    if (!item) {
      finish();
    } else if (item.type === "drill") {
      showDrill(item);
    } else {
      showNextUp(item);
    }
  }

  function finish() {
    stopClock();
    const plan = savePlan(addSession(loadPlan()));
    parts.overview.hidden = true;
    parts.step.hidden = true;
    parts.done.hidden = false;
    parts.title.textContent = session.name;
    parts.doneMeta.textContent = `${session.minutes} min · ${results.length} ${results.length === 1 ? "exercise" : "exercises"} with the camera`;
    parts.doneList.replaceChildren();
    for (const { id, summary } of results) {
      const skill = getSkill(id);
      const amount = !summary
        ? "skipped"
        : skill.measure === "hold"
          ? `best ${summary.bestSeconds} s · ${summary.averageScore}%`
          : `${summary.totalReps} reps · ${summary.averageScore}%`;
      parts.doneList.appendChild(row(skill.name, amount));
    }
    const done = sessionsThisWeek(plan);
    parts.doneWeek.textContent = `This week: ${done} of ${plan.daysPerWeek} sessions`;
    showScreen("plan");
    speak("Training finished. Well done.", { priority: true });
    session = null;
  }

  function row(name, value) {
    const item = document.createElement("li");
    item.className = "set-item";
    const left = document.createElement("span");
    left.className = "set-name";
    left.textContent = name;
    const right = document.createElement("span");
    right.className = "set-value";
    right.textContent = value;
    item.append(left, right);
    return item;
  }

  function renderOverview() {
    parts.title.textContent = session.name;
    parts.meta.textContent = `About ${estimateMinutes(session)} min · ${session.items.length} exercises`;
    parts.blocks.replaceChildren();
    for (const block of Object.keys(BLOCK_NAMES)) {
      const items = session.items.filter((item) => item.block === block);
      if (items.length === 0) continue;
      const wrap = document.createElement("div");
      wrap.className = "plan-block";
      const title = document.createElement("h3");
      title.className = "plan-block-title";
      title.textContent = BLOCK_NAMES[block];
      const list = document.createElement("ol");
      list.className = "set-list";
      for (const item of items) {
        if (item.type === "drill") {
          list.appendChild(row(getDrill(item.id).name, formatClock(item.seconds)));
        } else {
          list.appendChild(row(getSkill(item.id).name, `${item.sets} × ${describeTarget(item).text}`));
        }
      }
      wrap.append(title, list);
      parts.blocks.appendChild(wrap);
    }
    parts.overview.hidden = false;
    parts.step.hidden = true;
    parts.done.hidden = true;
  }

  async function exit() {
    if (session && index >= 0) {
      const leave = await confirmHint("Leave training?", "Your finished sets are saved. This session does not count for the week.", {
        ok: "Leave",
        cancel: "Keep training",
      });
      if (!leave) return false;
    }
    stopClock();
    session = null;
    onEnd();
    return true;
  }

  parts.start.addEventListener("click", async () => {
    if (!session || !(await beforeStart())) return;
    index = -1;
    results = [];
    lastCamera = null;
    next();
  });
  parts.stepSkip.addEventListener("click", () => {
    if (!clock) return;
    const { done } = clock;
    stopClock();
    done();
  });
  parts.stepPause.addEventListener("click", () => {
    if (!clock) return;
    clock.paused = !clock.paused;
    parts.stepPause.textContent = clock.paused ? "Resume" : "Pause";
  });
  parts.close.addEventListener("click", exit);
  parts.doneButton.addEventListener("click", () => {
    session = null;
    onEnd();
  });

  return {
    // Shows the overview of a session built by buildSession().
    open(built) {
      stopClock();
      session = built;
      index = -1;
      renderOverview();
      showScreen("plan");
    },
    // True while a session runs (also while one of its camera exercises runs).
    isActive() {
      return Boolean(session) && index >= 0;
    },
    currentItem() {
      return session && index >= 0 ? session.items[index] : null;
    },
    // The camera exercise ended. summary: workout summary, or null when nothing was recorded.
    skillFinished(summary) {
      results.push({ id: session.items[index].id, summary });
      next();
    },
    // Leaving from the training screen (the user already confirmed).
    leave() {
      stopClock();
      session = null;
      onEnd();
    },
  };
}
