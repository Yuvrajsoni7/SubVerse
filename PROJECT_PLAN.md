# SubVerse product and build plan

## Product idea

SubVerse is a user-managed subscription organizer. People enter and update their own plan details; the app turns those records into a clear overview of recurring costs, categories, renewal dates, and reminders. The product does not depend on importing subscriptions from provider accounts.

## User-entered plan details

- Service name and plan/tier.
- Price and billing interval (monthly, quarterly, or yearly).
- Category and current status.
- Start date, next billing date, and optional access end date.
- Auto-renewal setting, including an explicit unknown option.
- Reminder lead time and preferred delivery channel.
- Optional payment method label and notes.

Users should be able to add, view, edit, archive, and correct their records. Required fields should stay minimal; optional details can be completed later.

## Product outcomes

- A dashboard with estimated monthly and yearly spend, renewal schedule, category breakdowns, and upcoming reminders.
- A searchable, filterable plan list with useful detail pages and payment history.
- User-configured renewal and expiry reminders. Email and in-app reminders are the initial channels; SMS can follow after explicit opt-in and provider/cost decisions.
- Clear indication that the current demo uses fictional sample records and session-only changes.
- Analytics that explain how totals were calculated, especially how quarterly and yearly plans are normalized.

## Implementation stages

Work one reviewable stage at a time and summarize it before starting the next.

1. **Product foundation** — align the brief and data concepts with user-entered plans. (Complete.)
2. **Game-themed frontend** — landing page, readable visual system, dashboard, and demo interactions. (Complete for the current demo: user-managed copy, expanded plan entry, recurrence-aware spend totals, category breakdown, and larger text. Persistent storage and real reminders are not part of this stage.)
3. **Plan management** — complete add, edit, detail, archive, status, date validation, and reminder-preference flows.
4. **Backend and persistence** — define API contracts, authentication, user-scoped records, and durable CRUD storage.
5. **Analytics** — calculate recurrence-normalized totals and useful category and timeline summaries, while handling currencies deliberately.
6. **Reminder delivery** — build a scheduler, user preferences, delivery logs, timezone-aware timing, retry/error states, and opt-in email notifications; evaluate SMS separately.
7. **History and polish** — payment/price history, exports, accessibility, privacy controls, account deletion, and release operations.

## Technical principles

- Frontend data shapes should anticipate the API while the UI uses clearly labeled fictional data.
- Keep plan records separate from payment events and reminder delivery records.
- Store currency, billing interval, dates, timezone, status, and reminder preference as structured fields.
- Calculate monthly equivalents as monthly price, quarterly price divided by three, or yearly price divided by twelve. Explain estimates in the interface.
- Do not send reminders without a verified destination and the user's chosen channel and schedule. Record delivery outcomes so missed or failed notifications are visible.
- Minimize personal data. A payment method label is optional metadata; do not store card credentials or provider passwords.
- Keep the pixel-art game personality in illustration, animation, sound, and accents while using large, high-contrast text for product information.

## Current frontend milestone

The landing page, animated pixel-art scene, demo dashboard, manual plan entry, category summary, search/filter, and add/remove interactions are implemented. Data and changes remain in browser memory. Reminder channel and timing are captured as preferences only: there is no scheduler, destination verification, persistence, email, or SMS delivery yet. Demo sample values are fictional. Do not enter card credentials or account passwords.

## Stage completion standard

- One clear user outcome works end to end within the stage.
- Plan details and calculated estimates are transparent and correct for supported cases.
- Text, controls, focus states, and feedback remain usable on mobile and desktop.
- Demo/sample data and temporary behavior are labeled clearly.
- The stage is summarized before the next is started.
