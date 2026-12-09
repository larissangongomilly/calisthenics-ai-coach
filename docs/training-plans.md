# Training plans

Concept for guided training sessions of 10 to 60 minutes. Decided with Larissa on 2026-12-09.
Rules and numbers live in `src/plan.js` and `src/drills.js`. Not reviewed by calisthenics experts.

## Goals
- Starting a session takes one tap: the home screen shows **today's session** ("Today: 15 min · Balance and push").
- Sessions fit the user: their level, their progress, their equipment and the time they have.
- The phone moves as little as possible: exercises are **grouped by camera position**.

## Phases
1. **Training plans and today's session** (this document)
2. **Goal path:** "Your way to the handstand: 4 of 9 steps". The skill block of a session then trains the next step on the way.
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
