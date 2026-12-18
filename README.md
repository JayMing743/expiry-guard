# Expiry Guard 🛡️

**Deadlines are quietly expensive.** A forgotten free trial renews at full price. A coupon dies in your inbox. A free game vanishes at midnight. Expiry Guard keeps every money deadline — free trials, coupons, free game claims, subscription renewals — in one place, sorted by urgency, counted down live, and exportable to your calendar.

Built for the AWS Amplify **“Amplify Your Ideas”** hackathon, category **#daily-life-enhancement**.

## Features

- **Track anything with a deadline** — name, type (free trial / coupon / free game / subscription / other), deadline, value at stake, claim/cancel link, and a note.
- **Urgency-first view** — entries group into *Due within 24 hours*, *This week*, *Later*, *Claimed & handled*, and *Expired*, with a live countdown spotlight for the next deadline and a time-remaining bar on every card.
- **Money stats** — how much you've saved by claiming in time, and how much is at risk in the next 7 days.
- **Claimed / expired states** — mark entries claimed (with the savings added up), reopen them, or let them expire visibly so the leak is obvious.
- **Search, filter, sort** — by text, type, and status; sort by urgency, value, deadline, or name.
- **Calendar export (.ics)** — every active deadline becomes a calendar event with 1-day and 1-hour reminders, importable into Google Calendar, Apple Calendar, Outlook, etc.
- **JSON import/export** — back up or move your data; imports are validated and sanitised, with undo.
- **Demo data** — relative to today, so the app always opens alive. Edit or delete anything; restore the demo anytime.
- **Private by design** — no account, no backend, no analytics. Data lives in your browser's `localStorage` on your device only.
- **Polished & responsive** — dark, calm UI that works from phone to desktop, with keyboard support (Esc closes dialogs), visible focus states, and reduced-motion support.

## Run locally

No build step, no dependencies. Either open `index.html` directly, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

Syntax-check the JavaScript with:

```bash
node --check app.js
```

## Deploy on AWS Amplify (free tier)

Expiry Guard is a pure static site (`index.html` + `styles.css` + `app.js`), so it fits Amplify Hosting's free tier with **$0 running cost** for a hackathon-scale audience.

**Option A — Amplify console + GitHub (recommended for the hackathon submission):**

1. Push this folder to a public GitHub repository.
2. In the [AWS Amplify console](https://console.aws.amazon.com/amplify/), choose **Create new app → Host web app**, connect GitHub, and pick the repository and branch.
3. Amplify detects `amplify.yml` in the repo root. It declares no build step and publishes `index.html`, `styles.css`, and `app.js` as-is — accept the defaults and deploy.
4. Amplify gives you a public `*.amplifyapp.com` URL. Every push to the branch redeploys automatically.

**Option B — manual deploy:** In the Amplify console, create an app with **Deploy without Git provider** and drag-and-drop a zip containing `index.html`, `styles.css`, and `app.js`.

**Option C — with the AWS Amplify skill (Agent Toolkit):** Install the official skill and let your AI coding agent drive the deployment:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify
```

Then ask the agent to deploy this static site to Amplify Hosting on the free tier. (Requires the AWS CLI; see the [Agent Toolkit for AWS docs](https://docs.aws.amazon.com/agent-toolkit/latest/userguide/quick-start.html).)

## Architecture

```
index.html   Page structure and dialogs
styles.css   All styling (dark theme, responsive, no framework)
app.js       All logic: state, rendering, storage, import/export, .ics generation
amplify.yml  Amplify Hosting build spec (no build step, publish root files)
```

- **State**: a single array of deadline objects, persisted to `localStorage` under `expiry-guard-items-v1`. Every mutation saves and re-renders.
- **Derived status**: an entry is *active*, *claimed* (user-marked), or *expired* (deadline passed while active) — computed at render time, never stored stale.
- **Safety**: all user text is HTML-escaped before rendering; links are restricted to `http(s)`; imported JSON is validated field-by-field.
- **Live updates**: the spotlight countdown ticks every second; the full list refreshes every minute so “time left” labels stay honest.

## Cost

**$0.** Static files on the Amplify free tier; no backend, no database, no API calls, no third-party services. If the app outgrows the free tier's bandwidth, the only cost would be standard Amplify Hosting data transfer — the app itself needs nothing paid.

## License

MIT
