// Schedules the training reminders as local notifications in the iOS app.
// In the web app this does nothing (the plugin is not even loaded).
import { reminderDates, reminderNotifications } from "./reminders.js";

// Returns "web", "off", "denied" or "scheduled".
export async function syncReminders(settings, { trainedToday = false, sessionName = "" } = {}, { ask = false } = {}) {
  if (!__NATIVE_APP__) return "web";
  const { LocalNotifications } = await import("@capacitor/local-notifications");

  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) {
    await LocalNotifications.cancel({ notifications: pending.notifications.map(({ id }) => ({ id })) });
  }
  if (!settings.reminders) return "off";

  let permission = await LocalNotifications.checkPermissions();
  if (permission.display !== "granted" && ask) {
    permission = await LocalNotifications.requestPermissions();
  }
  if (permission.display !== "granted") return "denied";

  const dates = reminderDates(new Date(), settings, { trainedToday });
  await LocalNotifications.schedule({ notifications: reminderNotifications(dates, sessionName) });
  return "scheduled";
}
