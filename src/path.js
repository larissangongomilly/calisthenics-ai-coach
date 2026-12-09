// Works out which levels are unlocked and how far the user is in each level.
// Rules: level 1 is always unlocked. A level is completed when all of its
// skills are completed, and that unlocks the next level. See docs/skill-path.md.
// A skill added to a level later (addedAt) does not lock the next level again
// for users who had completed all the other skills of the level before that day.
// A skill in a locked level is unlocked early when all of its steps before
// (steps-before.js) are completed, so a goal path never gets stuck on a level.
import { LEVELS, RULES, getSkillsForLevel } from "./skills.js";
import { STEPS_BEFORE } from "./steps-before.js";

export function getSkillPath(progress) {
  const levels = [];
  let previousCompleted = true;

  for (const { level, name } of LEVELS) {
    const skills = getSkillsForLevel(level).map((skill) => {
      const entry = progress.skills[skill.id];
      return {
        ...skill,
        completed: Boolean(entry?.completedAt),
        practiced: Boolean(entry?.lastPracticedAt),
        bestReps: entry?.bestReps ?? 0,
        bestSeconds: entry?.bestSeconds ?? 0,
        bestScore: entry?.bestScore ?? 0,
        completedAt: entry?.completedAt ?? null,
        history: entry?.history ?? [],
        goalDays: entry?.goalDays ?? [],
      };
    });

    const doneCount = skills.filter((s) => s.completed).length;
    const unlocked = level <= RULES.firstUnlockedLevel || previousCompleted;
    const completed = doneCount === skills.length;
    const passed = skills.every((s) => s.completed || completedBeforeAdded(s, skills));

    levels.push({ level, name, unlocked, completed, doneCount, total: skills.length, skills });
    previousCompleted = unlocked && passed;
  }

  // Each skill: unlocked with its level, or early when its steps before are done.
  const completed = new Set(levels.flatMap((l) => l.skills.filter((s) => s.completed).map((s) => s.id)));
  for (const level of levels) {
    for (const skill of level.skills) {
      const before = STEPS_BEFORE[skill.id] ?? [];
      skill.unlocked = level.unlocked || (before.length > 0 && before.every((id) => completed.has(id)));
    }
  }

  return levels;
}

// True when the skill can be trained: its level is unlocked or its steps before are done.
export function isSkillUnlocked(progress, skillId) {
  return getSkillPath(progress).some((level) => level.skills.some((skill) => skill.id === skillId && skill.unlocked));
}

// True when a later added skill should not block its level: every skill that
// was there before it had been completed before the day it was added.
function completedBeforeAdded(skill, skills) {
  if (!skill.addedAt) return false;
  const older = skills.filter((s) => s !== skill && (!s.addedAt || s.addedAt < skill.addedAt));
  return older.every((s) => s.completedAt && s.completedAt.slice(0, 10) < skill.addedAt);
}

export function isLevelUnlocked(progress, level) {
  return getSkillPath(progress).some((l) => l.level === level && l.unlocked);
}
