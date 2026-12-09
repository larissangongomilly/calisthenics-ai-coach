import test from "node:test";
import assert from "node:assert/strict";
import {
  REMINDER_AHEAD,
  cleanReminderDays,
  cleanReminderTime,
  reminderDates,
  reminderNotifications,
  toggleReminderDay,
} from "../src/reminders.js";
import { cleanSettings } from "../src/settings.js";

test("reminder settings are cleaned", () => {
  assert.equal(cleanReminderTime("07:30"), "07:30");
  assert.equal(cleanReminderTime("24:00"), "18:00");
  assert.equal(cleanReminderTime(7), "18:00");
  assert.deepEqual(cleanReminderDays([5, 1, 1, 9, "2"]), [1, 5]);
  assert.deepEqual(cleanReminderDays([]), [1, 3, 5]);
  const settings = cleanSettings({ reminders: "yes", reminderDays: [0, 6] });
  assert.equal(settings.reminders, false);
  assert.deepEqual(settings.reminderDays, [0, 6]);
  assert.equal(settings.reminderTime, "18:00");
});

test("weekdays toggle on and off, but one always stays", () => {
  assert.deepEqual(toggleReminderDay([1, 3], 5), [1, 3, 5]);
  assert.deepEqual(toggleReminderDay([1, 3], 3), [1]);
  assert.deepEqual(toggleReminderDay([1], 1), [1]);
});

test("reminders fall on the chosen weekdays at the chosen time", () => {
  // Monday 9 December 2030, 10:00 local time
  const now = new Date(2030, 11, 9, 10, 0);
  const dates = reminderDates(now, { reminderDays: [1, 3, 5], reminderTime: "18:30" });
  assert.equal(dates.length, 6); // two weeks, three days each
  for (const date of dates) {
    assert.ok([1, 3, 5].includes(date.getDay()));
    assert.equal(date.getHours(), 18);
    assert.equal(date.getMinutes(), 30);
    assert.ok(date > now);
    assert.ok(date - now < REMINDER_AHEAD * 24 * 60 * 60 * 1000);
  }
  assert.equal(dates[0].getDate(), 9); // today is a Monday and 18:30 is still ahead
});

test("no reminder today when the time is past or you already trained", () => {
  const evening = new Date(2030, 11, 9, 19, 0);
  const settings = { reminderDays: [1, 3, 5], reminderTime: "18:30" };
  assert.equal(reminderDates(evening, settings)[0].getDate(), 11);
  const morning = new Date(2030, 11, 9, 8, 0);
  assert.equal(reminderDates(morning, settings, { trainedToday: true })[0].getDate(), 11);
});

test("notifications get stable ids, a title and changing texts", () => {
  const dates = reminderDates(new Date(2030, 11, 9, 10, 0), { reminderDays: [1, 3, 5], reminderTime: "18:00" });
  const list = reminderNotifications(dates, "Pull and core");
  assert.deepEqual(list.map((item) => item.id), [1, 2, 3, 4, 5, 6]);
  assert.equal(list[0].title, "Today: Pull and core");
  assert.notEqual(list[0].body, list[1].body);
  assert.equal(reminderNotifications(dates)[0].title, "Training time");
});
