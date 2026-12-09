// Training reminders for the iOS app: local notifications on the chosen
// weekdays at the chosen time. No server: the phone schedules them itself.
// The next REMINDER_AHEAD days are scheduled again whenever the app opens,
// the settings change or a training ends, so a day you already trained on
// gets no reminder.

export const REMINDER_AHEAD = 14; // days scheduled in advance
export const DEFAULT_REMINDER_DAYS = [1, 3, 5]; // Monday, Wednesday, Friday (0 = Sunday)
export const DEFAULT_REMINDER_TIME = "18:00";
export const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function cleanReminderTime(value) {
  return typeof value === "string" && TIME_PATTERN.test(value) ? value : DEFAULT_REMINDER_TIME;
}

// Weekdays 0–6, each once, sorted. An empty or broken list gets the default.
export function cleanReminderDays(value) {
  if (!Array.isArray(value)) return [...DEFAULT_REMINDER_DAYS];
  const days = [...new Set(value.filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))].sort();
  return days.length ? days : [...DEFAULT_REMINDER_DAYS];
}

// Adds or removes a weekday. The last day cannot be removed.
export function toggleReminderDay(days, day) {
  if (!days.includes(day)) return cleanReminderDays([...days, day]);
  return days.length > 1 ? days.filter((other) => other !== day) : days;
}

// The reminder times of the next REMINDER_AHEAD days (local time of the phone).
// Times already past are left out, and today too if you trained today.
export function reminderDates(now, { reminderDays, reminderTime }, { trainedToday = false } = {}) {
  const [hours, minutes] = cleanReminderTime(reminderTime).split(":").map(Number);
  const days = cleanReminderDays(reminderDays);
  const dates = [];
  for (let offset = 0; offset < REMINDER_AHEAD; offset += 1) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, hours, minutes);
    if (!days.includes(date.getDay())) continue;
    if (date <= now) continue;
    if (offset === 0 && trainedToday) continue;
    dates.push(date);
  }
  return dates;
}

const MESSAGES = [
  "Time to train. Your next session is ready.",
  "A few minutes today keep your progress going.",
  "Your coach is ready when you are.",
  "Small sessions add up. Let's train.",
];

// One notification per date, with a changing text. Ids stay small and stable.
export function reminderNotifications(dates, sessionName = "") {
  return dates.map((date, index) => ({
    id: index + 1,
    title: sessionName ? `Today: ${sessionName}` : "Training time",
    body: MESSAGES[index % MESSAGES.length],
    schedule: { at: date, allowWhileIdle: true },
  }));
}
