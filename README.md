# Calisthenics AI Coach

An AI coach that watches your form through the camera and **talks you through every rep, live**. It counts reps, times holds, scores your form and guides you along a skill path from your first push-up to elite skills.

- **Try it:** [calisthenics-ai-coach.pages.dev](https://calisthenics-ai-coach.pages.dev) (best on a phone, allow camera access)
- **Private:** the camera image is analyzed on your device. **No images or video ever leave it.**
- **Web and iOS:** runs in the browser, and as an iOS app with training reminders

<p>
  <img src="docs/screenshots/welcome.jpg" alt="Welcome screen asking for your name" width="200" />
  &nbsp;
  <img src="docs/screenshots/home.jpg" alt="Home in Path mode: today's 20 minute session and the way to the free handstand, 4 of 7 steps" width="200" />
  &nbsp;
  <img src="docs/screenshots/my-skills.jpg" alt="Home in My skills mode: today's L-sit focus session and the followed skills with their steps" width="200" />
</p>
<p>
  <img src="docs/screenshots/training.jpg" alt="Training tab: a 20 minute workout with the skills you can do, and all skills below" width="200" />
  &nbsp;
  <img src="docs/screenshots/stats.jpg" alt="Stats tab with sets per week split by level and a training calendar" width="200" />
  &nbsp;
  <img src="docs/screenshots/profile.jpg" alt="Profile with level and overview numbers" width="200" />
</p>
<p>
  <img src="docs/screenshots/light.jpg" alt="My skills in light mode" width="200" />
</p>

<sub>Screenshots from the iOS app with generated sample data for a user called Alex after 11 weeks of training. The app itself has no sample data.</sub>

## Contents
[Features](#features) · [Status](#status) · [Getting started](#getting-started) · [How it works](#how-it-works) · [Limitations](#limitations) · [Safety](#safety) · [About](#about) · [License](#license)

## Features

### Coach
- **Live feedback while you train**, spoken and on screen, in a calm and encouraging tone
- **Rep counting and hold timer**, including partial reps that miss the full range
- **Form score and summary** after each set, with your most common errors
- **Guided setup:** the coach talks you into the starting position, from placing the camera to the first hold
- **Hands-free sets:** choose sets (1 to 10) and rest (15 s to 10 min); a spoken countdown starts the next set by itself, and the screen stays on

### Training
- **Skill path:** 7 levels and 56 skills, from the push-up to the iron cross, drawn as a road of outline figures. A level opens when the one before is done (a skill opens early once its steps before are done); locked skills can't be started
- **Two Home modes:**
  - **Path:** step by step through the levels, with a goal skill and your way to it ("3 of 7 steps")
  - **My skills:** up to 3 goals you follow, each with its own way there
- **Only real goals to pick:** goals are end skills like the pull-up, elbow lever or free handstand. Steps on the way (tucked, assisted, wall, one-leg …) are trained on the way, not picked
- **Training plans:** sessions of 10 to 60 minutes with warm-up, skill practice, strength and stretching, made from your unlocked skills and your equipment. **Focus training** builds a session for one skill
- **Training tab:** quick workouts with the skills you can already do, and a list of all skills with search and level filter
- **Coach warning** for high-risk skills (hefesto, iron cross, one-arm muscle-up, maltese, victorian)

### Progress
- **Stats:** sets per week by level, a training calendar, a progress curve per skill and personal bests
- **Profile:** photo, level, skills completed, week streak, training days, total reps and optional body data
- **Optional account:** sign in with a 6-digit email code (no password) to sync between devices. Data is stored by Supabase in the EU (Frankfurt). The app works fully without an account

### App
- **iOS app** (Capacitor, installed from Xcode): everything built in, works without internet, **training reminders** on chosen weekdays and time, skipped on days you already trained. See [docs/ios-app.md](docs/ios-app.md)
- **Works offline** once loaded, also on the web
- **Dark and light mode** ("Graphite and lime" and "Light and lime"), following the phone or fixed

<details>
<summary><b>All settings</b></summary>

- **Appearance:** system, dark or light
- **Training:** countdown before each set (off, 3, 5 or 10 s), guided setup (first time, always or never), strictness (easy, normal or strict)
- **Camera:** front or back (also while filming), body lines on the video, mirror the front camera
- **Coach:** voice on/off, counts and form tips or counts only, vibration
- **Reminders** (iOS app): on/off, weekdays and time
- **Help and data:** show guides and the safety notice again, reset progress

</details>

## Status
| Part | State |
|------|-------|
| Push-up | Tested (side view): plank check, knee push-ups ignored, hip sag, high hips, depth |
| Other 55 skills | **Beta:** rules follow the [technique guide](docs/technique-guide.md), not tested with real people yet |
| Skill path, plans, stats | Working, stored on the device |
| Account and sync | Built (Supabase, EU), needs a Supabase project to run |
| iOS app with reminders | Built, installed from Xcode (not in the App Store) |
| Android, App Store release | Planned |

## Getting started
You need [Node.js](https://nodejs.org/) 20 or newer.

```bash
git clone https://github.com/larissangongomilly/calisthenics-ai-coach.git
cd calisthenics-ai-coach
npm install
npm run dev
```

Open the address Vite shows (usually `http://localhost:5173`) and allow camera access.

| Command | What it does |
|---------|--------------|
| `npm run dev` | Dev server on your computer |
| `npm run dev:phone` | Dev server for your phone on the same Wi-Fi (HTTPS, accept the certificate warning once) |
| `npm test` | 116 automated tests (Node's test runner, no extra packages) |
| `npm run build` | Web build in `dist/`; Cloudflare Pages deploys it on every push to `main` |
| `npm run build:app` | iOS build, then open `ios/App/App.xcodeproj` in Xcode ([guide](docs/ios-app.md)) |

The camera only works on `localhost` or over HTTPS. Place the phone so your whole body is visible; each skill card says how to film.

<details>
<summary><b>Set up accounts (optional)</b></summary>

Without these steps the app runs fully offline and hides the account section.

1. Create a Supabase project (region: Frankfurt) and run [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql) in its SQL editor. It creates one table with row level security (every user only reads and changes their own row) and a `delete_account()` function for in-app account deletion.
2. In Authentication → Emails, add `{{ .Token }}` to the "Magic Link" and "Confirm signup" templates, so the email contains the 6-digit code.
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon key (Project Settings → API). For the website, add the same two variables in the Cloudflare Pages settings.

</details>

<details>
<summary><b>Voice, icon and sample data</b></summary>

- **Coach voice:** the recordings in `public/voice/` come from `scripts/make-voice.py` (setup at the top of the file). After changing a spoken sentence, run it again; it records only new lines. `npm test` fails while a line has no recording.
- **App icon:** `node scripts/make-icon.mjs` writes the SVGs to `public/icons/`. The PNG sizes were made on macOS (`qlmanage -t -s 512`, then `sips -z`).
- **Sample data:** on the dev server, open the app with `?demo` to see a sample user (used for the screenshots). Nothing is saved or synced. The live app and the iOS app have no sample data.

</details>

## How it works
1. **MediaPipe Pose Landmarker** finds 33 body points in every video frame, on the device.
2. `src/pose.js` turns them into joint angles (elbow, hip, knee, body line, tilt).
3. `src/exercises.js` holds the rules for each skill: starting position, form checks, rep or hold logic.
4. `src/tracker.js` runs those rules during a set and builds the summary.
5. The coach speaks with recorded lines; anything without a recording uses the built-in voice.

**Tech stack:** Vite and plain JavaScript (no framework) · mobile-first CSS with themes on CSS variables · [MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) · voice recorded with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0) and played with Web Audio · hand-written SVG charts and figures · [Capacitor](https://capacitorjs.com) for iOS · optional [Supabase](https://supabase.com) (EU) · Cloudflare Pages

**Docs:**
- [Product decisions](docs/decisions.md)
- [Skill path, progress and streak rules](docs/skill-path.md)
- [Training plans](docs/training-plans.md)
- [Technique guide for all skills](docs/technique-guide.md)
- [Push-up form](docs/pushup-form.md)
- [iOS app](docs/ios-app.md)

## Limitations
- **Beta rules:** only the push-up is tested. Feedback for other skills may be wrong.
- **One camera, 2D only:** no depth, muscle tension or hand pressure. It can't tell whether you face up or down (front lever vs. back lever).
- **Visibility:** feedback stops when joints are hidden. Loose clothes, low light or a cut-off body make it worse.
- **Screen on:** needs a recent browser (iOS 16.4+, current Chrome). On older ones, set the phone's auto-lock higher.
- **Local progress:** without an account, progress is lost when you clear browser data or switch devices.
- **Reset with several devices:** another signed-in device keeps its copy and adds it back on its next sync.
- **Preliminary content:** levels and criteria are not reviewed by calisthenics experts.
- **English only** for now.

## Safety
This app gives **general guidance only. It does not replace a coach, trainer or doctor.**
Warm up first, use a stable surface or bar, and stop right away if you feel pain, dizziness or lose control. Advanced skills on rings, one-arm skills and the hefesto need proper equipment, step-by-step assistance and a qualified coach.

## About
This is my own project. **The idea and every product decision come from me:**

- **Concept:** a coach that gives live feedback during the exercise, not after it, and a skill path from the first push-up to elite skills
- **Training content:** the 7 levels, the 56 skills, their order, goals and safety warnings
- **Design:** the app layout, the outline figures, the colors (dark and light mode) and the logo
- **Privacy:** pose detection only on the device, no video upload, body data never leaves the phone, an optional account in the EU with in-app deletion
- **Product details:** settings and defaults, stats, badges, the sample data for screenshots, and what the coach says and when

I wrote the requirements, reviewed every change, tested the app on my own devices and decided what goes in. The code was written with AI assistance (Claude).

## License
Copyright © 2026 Larissa. **All rights reserved.**

You may **look at the code**, for example as part of my portfolio. That is the only permission given. Without my written permission you may **not**:

- copy or reuse the code, in whole or in part
- change it or build on it (no modified versions)
- share, publish or sell it, or use it in your own apps or products

This is not an open source project, and no open source license applies. If you want to use something from it, please ask me first.

Third-party libraries (such as MediaPipe) keep their own licenses.
