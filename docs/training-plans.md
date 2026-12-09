# Training plans

Concept for guided training sessions of 10 to 60 minutes. Decided with Larissa on 2026-12-09.
Rules and numbers live in `src/plan.js` and `src/drills.js`. Not reviewed by calisthenics experts.

## Goals
- Starting a session takes one tap: the home screen shows **today's session** ("Today: 15 min · Balance and push").
- Sessions fit the user: their level, their progress, their equipment and the time they have.
- The phone moves as little as possible: exercises are **grouped by camera position**.

## Phases
1. **Training plans and today's session** (this document)
2. **Goal path:** "Your way to the handstand: 3 of 7 steps". The skill block of a session then trains the next step on the way (see below).
3. **Reminders:** only in the native app (App Store / Google Play), not in the web app.

## Plan settings (asked once, changeable on the Today card)
- **Minutes per session:** 10, 15, 20, 30 or 60 (default 15)
- **Days per week:** 2 to 5 (default 3)
- **Equipment:** pull-up bar, parallettes or dip bars, rings, bench. The floor and a wall are always there.

## A session
| Minutes | Warm-up | Skill practice | Strength | Stretching |
|---|---|---|---|---|
| 10 | 2 min | – | 6 min | 2 min |
| 15 | 3 min | 4 min | 6 min | 2 min |
| 20 | 3 min | 5 min | 9 min | 3 min |
| 30 | 5 min | 8 min | 12 min | 5 min |
| 60 | 10 min | 15 min | 25 min | 10 min |

- **Warm-up and stretching** are drills without the camera: a timer and a spoken instruction ("Circle your wrists in both directions."). Wrists and shoulders come first on balance and push days.
- **Skill practice** comes early, while the user is fresh: the next open skill of the day's family, with several short sets.
- **Strength** fills the rest of the time with exercises of the day's families: open skills of the unlocked levels first, then completed skills as strength work.
- Times are estimates: sets × (work + rest) plus a short setup per exercise.

## Day types (rotate from session to session)
| Day | Skill practice | Strength |
|---|---|---|
| A · Balance and push | balance (headstands, crow, handstands, elbow levers) | push and core |
| B · Pull and core | pull (needs a bar or rings) | pull and core |
| C · Full body | balance | core, legs and push |

- 2 days per week: A and B take turns. 3 to 5 days: A, B, C.
- Without a bar or rings, day B becomes **Push and core**.

## Targets
- An open skill: one more rep (or two more seconds) than the user's best, at least the practice minimum, at most the goal.
- A completed skill: its goal.
- Sets: 2 for sessions up to 15 minutes, 3 from 20 minutes. Rest: 45 s (10–15 min), 60 s (20–30 min), 90 s (60 min).
- Skills that need a coach or a pole are never part of a plan.

## Running a session
1. The plan screen shows all blocks and exercises. Start.
2. Drills run one after another with a timer and a spoken instruction. Skip is always possible.
3. Before each camera exercise a short "Next up" screen says what comes and where the phone goes. If the camera position stays the same, it says so. This pause is also the rest between exercises.
4. Each camera exercise runs like a normal workout (sets, rest, live feedback) and is saved to the progress.
5. At the end: a summary of all exercises. The session counts for the week.

## Goal path (phase 2)
The user picks a goal skill in the plan settings. Only **end goals** can be picked (and followed in "My skills"), for example push-up, pull-up, elbow lever, dragon flag, tripod headstand or free handstand: `GOAL_SKILLS` in `src/goal-path.js`. Steps on the way (tucked, assisted, wall, one-leg, negative, advanced tuck and straddle versions, and exercises like the pike push-up) are trained on the way, but are no goal of their own. Home then shows **"Your way to the Free handstand: 3 of 7 steps"**, one dot per step and the next step.

- **Steps:** every skill lists its direct steps before it (`STEPS_BEFORE` in `src/goal-path.js`, common progressions, not reviewed by experts). The way to a goal is the goal, its steps before, their steps before, and so on, sorted by level and path order.
- **Next step:** the first step that is not completed. A step unlocks early when its steps before are completed (see docs/skill-path.md). If it is still locked (only skills without steps before), Home says "unlocks with level N" and the plan practices the usual skill of the day.
- **Training plan:** the skill practice block of every session trains the next step, if the user has the equipment for it. Strength and stretching stay as before.
- **Profile:** the goal card counts the same steps.

Example, free handstand: Classic push-up, Hollow body hold, Tripod headstand (tucked), Pike push-up, Tripod headstand, Wall handstand, Free handstand.

## Focus training (training for one skill)
A session for one skill, started with "Focus training" on the goal card or in any skill sheet. It uses the minutes and the equipment of the plan and counts for the week. Built by `buildFocusSession` in `src/plan.js`.

| Block | What |
| --- | --- |
| Warm-up | as in the plan, shoulders first for pull skills, wrists first for the others |
| Skill practice | the next step on the way to the skill, with more time than in a normal session (up to 6 sets, 8 in 60 minutes) |
| Support | the other unlocked steps on the way (open ones first, then completed ones to keep them), then other skills of the same family, then core skills, then, only for beginners with very few skills, other open skills |
| Stretching | the stretches for the skill first: wrists and shoulders for balance and push, shoulders for pull, hips for core and legs |

No focus session when:
- the skill needs equipment the user does not have: "Needs a pull-up bar." (the hint opens the plan settings),
- no step on the way can be trained yet: "Unlocks with level 3." (only the pistol squat for beginners),
- the skill is coach-only (the button is hidden).

## Home modes: Path and My skills
Home has a switch at the top. The choice is a setting (`homeMode`, synced with the account).

- **Path** (step by step, like Duolingo): the level path, the "Today" card with the full-body plan (days A, B, C) and the goal card.
- **My skills** (training by skill): up to 3 followed skills, each with its own way there (dots, next step), "Train" (focus training) and "Remove". The "Today" card suggests a focus session for the followed skill whose way was trained the longest time ago (`suggestedSkill` in `src/my-skills.js`); skills that need missing equipment are left out.
- Skills are added with "Add a skill" on Home or "Add to my skills" in any skill sheet. The goal of the path becomes the first followed skill when the user opens "My skills" for the first time.
- **One progress for both modes:** every set is saved once (progress.js) and counts everywhere: path, My skills, stats, streak and badges. Switching the mode only changes the view, so nothing is lost or needs to be copied.

## Training tab: workouts with the skills you can do
The bottom tab "Training" (before: "Skills") is for getting sweaty, not for learning. Learning happens on Home (Path and My skills).

- **Workout:** pick 10, 15, 20, 30 or 60 minutes (default: the plan's minutes). Warm-up, then the skills the user has **completed**, then stretching. Built by `buildWorkout` in `src/plan.js`.
- **Exercises:** push, pull, core, legs and balance in turn, the hardest first, grouped by camera view. Equipment from the plan settings.
- **Target:** 80 % of the best set, at least the skill's goal. **Rests** are shorter than in the plan: 30 s (up to 15 min), 45 s (up to 30 min), 60 s.
- **Beginners** (fewer than 3 completed skills) get the easiest open skills too, so there is always something to train; the card says so.
- Workouts count for the week.
- **All skills:** the search and the level filter stay below the workout card, to train any single skill.
