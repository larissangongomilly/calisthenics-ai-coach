// "My skills": the skills a user follows in the Home mode "My skills"
// (up to MAX_FOLLOWED). The list lives in the profile details (profile.js),
// the progress is the same as everywhere else.
import { MAX_FOLLOWED } from "./profile.js";
import { goalPath } from "./goal-path.js";

// Adds or removes a skill. full: true when the list was full and nothing was added.
export function toggleFollow(list, skillId) {
  if (list.includes(skillId)) {
    return { list: list.filter((id) => id !== skillId), full: false };
  }
  if (list.length >= MAX_FOLLOWED) {
    return { list, full: true };
  }
  return { list: [...list, skillId], full: false };
}

// The followed skill to train today: the one whose way was practiced the
// longest time ago (never practiced comes first). Completed ones come last.
export function suggestedSkill(progress, followed) {
  let best = null;
  for (const id of followed) {
    const path = goalPath(progress, id);
    if (!path) continue;
    const last = path.steps.reduce((latest, step) => {
      const day = progress.skills[step.id]?.lastPracticedAt ?? "";
      return day > latest ? day : latest;
    }, "");
    const key = `${path.completed ? 1 : 0}|${last}`;
    if (!best || key < best.key) {
      best = { id, key };
    }
  }
  return best?.id ?? null;
}
