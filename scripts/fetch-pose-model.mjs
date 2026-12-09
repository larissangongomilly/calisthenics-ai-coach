// Downloads the MediaPipe pose model once, so the iOS app can ship it inside
// the app and work without internet. The web app keeps loading it from Google.
// Usage: node scripts/fetch-pose-model.mjs
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

export const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
export const MODEL_FILE = new URL("../.cache/pose_landmarker_lite.task", import.meta.url);

if (existsSync(MODEL_FILE)) {
  console.log("Pose model already downloaded.");
} else {
  mkdirSync(new URL("../.cache/", import.meta.url), { recursive: true });
  const response = await fetch(MODEL_URL);
  if (!response.ok) throw new Error(`Model download failed: ${response.status}`);
  writeFileSync(MODEL_FILE, Buffer.from(await response.arrayBuffer()));
  console.log("Pose model downloaded.");
}
