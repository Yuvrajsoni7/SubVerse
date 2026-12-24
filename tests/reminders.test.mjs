import test from "node:test";
import assert from "node:assert/strict";
import { dateInZone, dueReminders } from "../supabase/functions/_shared/reminders.mjs";

const now = new Date("2027-02-26T12:00:00Z");
const plan = { id: "plan-1", name: "Music", status: "active", interval: "month", renewal: "2027-01-31", autoRenew: "on" };
const workspace = (plans = [plan], reminders = {}) => ({
  plans,
  settings: { reminders: { enabled: true, timezone: "UTC", lead: 3, custom: [], ...reminders } },
});

test("resolves dates in the configured time zone", () => {
  assert.equal(dateInZone(new Date("2027-02-26T22:00:00Z"), "Asia/Kolkata"), "2027-02-27");
  assert.equal(dateInZone(now, "invalid-zone"), "2027-02-26");
});

test("schedules month-end renewals without drifting from the original day", () => {
  const events = dueReminders(workspace(), now);
  assert.equal(events[0]?.key, "renewal:plan-1:2027-02-28");
  const march = dueReminders(workspace(), new Date("2027-03-29T12:00:00Z"));
  assert.equal(march[0]?.key, "renewal:plan-1:2027-03-31");
});

test("respects opt-in, status, and manual renewal dates", () => {
  assert.deepEqual(dueReminders(workspace([plan], { enabled: false }), now), []);
  assert.deepEqual(dueReminders(workspace([{ ...plan, status: "paused" }]), now), []);
  assert.deepEqual(dueReminders(workspace([{ ...plan, autoRenew: "off" }]), now), []);
  assert.equal(dueReminders(workspace([{ ...plan, autoRenew: "off", renewal: "2027-02-28" }]), now).length, 1);
});

test("custom reminders are sent only on their selected date", () => {
  const custom = [{ id: "one", message: "Check plan", date: "2027-02-26" },
    { id: "two", message: "Tomorrow", date: "2027-02-27" }];
  const events = dueReminders(workspace([], { custom }), now);
  assert.deepEqual(events.map((event) => event.key), ["custom:one:2027-02-26"]);
});

test("ignores invalid dates and intervals", () => {
  assert.deepEqual(dueReminders(workspace([
    { ...plan, renewal: "2027-02-30" }, { ...plan, interval: "unknown" },
  ]), now), []);
});
