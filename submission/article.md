# Expiry Guard: Stop Losing Money to Deadlines You Forgot

**Category: #daily-life-enhancement**

## The problem: deadlines are quietly expensive

Every month, ordinary people leak money through deadlines they never saw coming. A free trial quietly converts into a paid subscription because cancelling slipped your mind for one day. A $15 grocery voucher expires in your inbox. A free game — yours forever if you claim it this week — rotates away at midnight. None of these losses feel dramatic on their own, which is exactly why they keep happening. The information exists somewhere: an email, a receipt, a banner you dismissed. It just never lives in one place, sorted by how urgently it needs you.

I know this leak personally. I track free game claims, trial offers, and subscription renewals across a dozen services, and I still got caught by a trial renewing at full price the morning after I meant to cancel it. The tools I tried were either full-blown to-do apps where a deadline is just another checkbox, or calendar events that fire once and vanish. I wanted something built around one question: **what expires next, what is it worth, and what do I do about it?**

## What I built

Expiry Guard is a single-page web app that tracks every money deadline in your life: free trials, coupons and vouchers, free game claims, and subscription renewals. Each entry has a name, a type, a deadline, the value at stake, a link to the claim or cancel page, and a note for future-you.

The home screen leads with a live countdown spotlight for your next deadline — days, hours, minutes, seconds, ticking — because urgency you can see is urgency you act on. Below it, four numbers tell the story: how much you have saved by claiming in time, how much is at risk in the next seven days, how many deadlines are active, and how many you have handled. Entries group themselves into *Due within 24 hours*, *This week*, *Later*, *Claimed & handled*, and *Expired*, each card showing a time-remaining bar so you can feel a window closing. When you claim something, one tap moves it to the saved column and adds its value to your total. When you miss something, it stays visible under *Expired* — a small, honest monument to the leak, and motivation for next time.

Two features turn tracking into action. **Calendar export** generates an `.ics` file where every active deadline becomes an event with reminders one day and one hour before, importable into Google Calendar, Apple Calendar, or Outlook. **JSON import/export** means your data is never locked in: back it up, move it, or share a starter list with family. Search, type filters, status filters, and sorting by urgency, value, or deadline keep a long list manageable.

## The "aha" moment

My aha moment came from the demo data. Early versions opened on an empty screen with a polite "add your first item" message — technically correct, emotionally dead. Then I seeded the app with deadlines relative to *today*: a free game expiring in five hours, a trial ending tomorrow, a coupon already expired last week. Suddenly the first screen told a story and the value proposition explained itself in three seconds, no tutorial needed. It also forced me to design the expired and claimed states properly from day one, instead of bolting them on later. A demo that always looks alive is not a trick; it is the fastest honest explanation of what the product does.

A second, quieter aha: status should be *derived*, not stored. An entry is active, claimed, or expired based on the clock and one user action. Computing that at render time meant no stale states, no background jobs, and no bug where yesterday's "active" trial is still smiling at you after it renewed.

## A tip that helped

Keep the whole app dependency-free until it hurts. Expiry Guard is three files — `index.html`, `styles.css`, `app.js` — with no framework, no build step, and no backend. That constraint paid off everywhere: the page loads instantly, there is nothing to break in a build pipeline, and deploying to AWS Amplify is a static publish of the repository root. The `amplify.yml` in the repo declares exactly that: no build commands, publish the three files. Amplify's GitHub integration then redeploys on every push, so the live URL judges visit is always the latest commit. The AWS Amplify skill from the Agent Toolkit (`aws agent-toolkit add-skill --skill-name aws-amplify`) is the documented path for having an AI coding agent drive this same deployment, which fits how this project was built: with an agent, checking its work at every step.

## What I learned, and what I'd do differently

I learned that "local-first" is a feature you have to design, not just a storage choice. Because data lives in `localStorage`, I had to take import validation seriously — every imported entry is sanitised field by field, links are restricted to http(s), and all user text is escaped before rendering. I also learned that undo beats confirmation dialogs: deleting an entry shows a toast with an Undo button, which is faster and friendlier than asking "are you sure?" every time.

If I built it again, I would add optional Amplify-backed sync (authentication plus a small data API) so deadlines follow you across devices, while keeping the local-first mode as the default. I would also add browser notifications for the final hour. But I would not add accounts by default: the current version asks for nothing — no sign-up, no email — and that zero-friction start is a big part of why it works.

## What it costs to run

**$0.** Expiry Guard is static files hosted on the AWS Amplify free tier. There is no backend, no database, no API calls, and no third-party services, so there is nothing metered to pay for at hackathon scale. The only conceivable future cost is standard Amplify Hosting bandwidth if the app became genuinely popular — a good problem, and one the free tier absorbs for a long time.

Deadlines will keep being quiet. Expiry Guard just makes sure you hear them in time.

---

*Submission placeholders to fill before publishing: live Amplify URL, public GitHub repository link, demo video link.*
