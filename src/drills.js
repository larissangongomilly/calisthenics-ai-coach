// Warm-up and stretching drills for the training plans (see docs/training-plans.md).
// They run with a timer and a spoken instruction, without the camera.
// Not reviewed by calisthenics experts.

// id -> { name, kind, seconds, cue }
// kind: "warmup" or "stretch". cue: what the coach says (one or two sentences).
export const DRILLS = {
  // Warm-up
  "jumping-jacks": { name: "Jumping jacks", kind: "warmup", seconds: 30, cue: "Jump your feet wide and clap your hands over your head." },
  "wrist-circles": { name: "Wrist circles", kind: "warmup", seconds: 30, cue: "Interlace your fingers and circle your wrists in both directions." },
  "wrist-rocks": { name: "Wrist rocks", kind: "warmup", seconds: 30, cue: "Hands on the floor, fingers forward. Rock gently forward and back." },
  "arm-circles": { name: "Arm circles", kind: "warmup", seconds: 30, cue: "Make big circles with your straight arms, forward and back." },
  "scapula-push-ups": { name: "Scapula push-ups", kind: "warmup", seconds: 30, cue: "In a plank, let your chest sink between your shoulder blades, then push the floor away." },
  "cat-cow": { name: "Cat cow", kind: "warmup", seconds: 30, cue: "On hands and knees, round your back up, then let it sag gently." },
  "hip-circles": { name: "Hip circles", kind: "warmup", seconds: 30, cue: "Stand tall, hands on your hips, and make big circles with your hips." },
  "deep-squat": { name: "Deep squat", kind: "warmup", seconds: 30, cue: "Sit in a deep squat, heels down and chest up." },
  "leg-swings": { name: "Leg swings", kind: "warmup", seconds: 30, cue: "Hold on to something and swing one leg forward and back. Switch legs halfway." },

  // Stretching
  "pike-stretch": { name: "Pike stretch", kind: "stretch", seconds: 45, cue: "Sit with straight legs together and reach toward your toes." },
  "wrist-stretch": { name: "Wrist stretch", kind: "stretch", seconds: 30, cue: "Kneel, place the backs of your hands on the floor and lean back gently." },
  "childs-pose": { name: "Child's pose", kind: "stretch", seconds: 45, cue: "Kneel, sit back on your heels and reach your arms forward." },
  "shoulder-stretch": { name: "Shoulder stretch", kind: "stretch", seconds: 30, cue: "Pull one arm across your chest. Switch arms halfway." },
  "hip-flexor-stretch": { name: "Hip flexor stretch", kind: "stretch", seconds: 45, cue: "Lunge with one knee on the floor and push your hips forward. Switch sides halfway." },
  cobra: { name: "Cobra", kind: "stretch", seconds: 30, cue: "Lie on your belly and press your chest up gently." },
  "deep-breaths": { name: "Deep breaths", kind: "stretch", seconds: 30, cue: "Lie on your back and take slow, deep breaths." },
};

export function getDrill(id) {
  return DRILLS[id] ?? null;
}
