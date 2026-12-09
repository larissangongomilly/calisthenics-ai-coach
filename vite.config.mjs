// Vite configuration.
// `npm run dev`       → normal dev server on this computer (http://localhost:5173)
// `npm run dev:phone` → dev server in the local Wi-Fi with HTTPS, so a phone can
//                       open it and use the camera (browsers only allow the camera
//                       on HTTPS or localhost). Uses a self-signed certificate, so
//                       the phone shows a warning once that has to be accepted.
// `npm run build`     → production build in `dist/` (hosted on Cloudflare Pages)
// `npm run preview`   → serves the production build locally
// `npm run build:app` → build for the iOS app (mode "app"): the MediaPipe WASM
//                       files and the pose model go inside the app, so it
//                       works without internet
import { copyFileSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { defineConfig } from "vite";
import basicSsl from "@vitejs/plugin-basic-ssl";

// The MediaPipe WASM files come from a CDN. They must match the installed
// package version, and a fixed address lets the service worker cache them.
const mediapipe = JSON.parse(
  readFileSync(new URL("./node_modules/@mediapipe/tasks-vision/package.json", import.meta.url), "utf8")
);

// Copies the MediaPipe files into the app build (mode "app" only).
function bundleMediapipe() {
  return {
    name: "bundle-mediapipe",
    apply: "build",
    closeBundle() {
      const wasmDir = new URL("./node_modules/@mediapipe/tasks-vision/wasm/", import.meta.url);
      const outDir = new URL("./dist/mediapipe/", import.meta.url);
      mkdirSync(outDir, { recursive: true });
      for (const file of readdirSync(wasmDir)) copyFileSync(new URL(file, wasmDir), new URL(file, outDir));
      copyFileSync(
        new URL("./.cache/pose_landmarker_lite.task", import.meta.url),
        new URL("pose_landmarker_lite.task", outDir)
      );
    },
  };
}

export default defineConfig(({ mode }) => ({
  // The app is served from the root of its domain. Set BASE_PATH if a host
  // serves it from a sub folder instead (for example "/my-app/").
  base: process.env.BASE_PATH ?? "/",
  define: {
    __MEDIAPIPE_VERSION__: JSON.stringify(mediapipe.version),
    __NATIVE_APP__: JSON.stringify(mode === "app"),
  },
  plugins: mode === "phone" ? [basicSsl()] : mode === "app" ? [bundleMediapipe()] : [],
  server: {
    port: 5173,
    host: mode === "phone" ? true : "localhost",
  },
}));
