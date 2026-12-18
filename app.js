"use strict";
/* Expiry Guard — local-first deadline tracker.
   No backend, no account, no tracking. Data lives in localStorage. */

const STORAGE_KEY = "expiry-guard-items-v1";
const DEMO_FLAG_KEY = "expiry-guard-demo-v1";
const TYPES = {
  trial: "Free trial",
  coupon: "Coupon",
  game: "Free game",
  subscription: "Subscription",
  other: "Other",
};
const DAY = 86400000;

let items = [];
let activeType = "all";
let undoSnapshot = null;
let toastTimer = null;

const $ = (id) => document.getElementById(id);
const els = {
  list: $("list"), empty: $("emptyState"), spotlightBody: $("spotlightBody"),
  statSaved: $("statSaved"), statRisk: $("statRisk"),
  statActive: $("statActive"), statClaimed: $("statClaimed"),
  search: $("searchInput"), status: $("statusFilter"), sort: $("sortSelect"),
  chips: $("typeChips"), demoBadge: $("demoBadge"),
  backdrop: $("modalBackdrop"), form: $("itemForm"), formError: $("formError"),
  toast: $("toast"), importFile: $("importFile"),
};

/* ---------- helpers ---------- */
function uid() {
  return (crypto.randomUUID ? crypto.randomUUID()
    : "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10));
}
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function money(n) {
  return "$" + Number(n || 0).toLocaleString("en-US",
    { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 });
}
function safeLink(link) {
  if (!link) return "";
  try {
    const u = new URL(link);
    return (u.protocol === "http:" || u.protocol === "https:") ? u.href : "";
  } catch { return ""; }
}
function fmtDate(iso) {
  const d = new Date(iso);
  return d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit" });
}
function effectiveStatus(item, now = Date.now()) {
  if (item.status === "claimed") return "claimed";
  return new Date(item.deadline).getTime() <= now ? "expired" : "active";
}
function urgency(item, now = Date.now()) {
  const left = new Date(item.deadline).getTime() - now;
  if (left <= DAY) return "critical";
  if (left <= 7 * DAY) return "soon";
  return "calm";
}
function humanLeft(item, now = Date.now()) {
  const ms = new Date(item.deadline).getTime() - now;
  const abs = Math.abs(ms);
  const mins = Math.round(abs / 60000);
  let text;
  if (mins < 60) text = mins + " min";
  else if (abs < DAY) {
    const h = Math.floor(abs / 3600000), m = Math.round((abs % 3600000) / 60000);
    text = h + "h" + (m ? " " + m + "m" : "");
  } else {
    const d = Math.floor(abs / DAY), h = Math.round((abs % DAY) / 3600000);
    text = d + (d === 1 ? " day" : " days") + (h && d < 7 ? " " + h + "h" : "");
  }
  return ms >= 0 ? text + " left" : text + " ago";
}
function toast(msg, undoable = false) {
  clearTimeout(toastTimer);
  els.toast.innerHTML = "<span>" + esc(msg) + "</span>" +
    (undoable ? '<button type="button" id="toastUndo">Undo</button>' : "");
  els.toast.hidden = false;
  const undoBtn = $("toastUndo");
  if (undoBtn) undoBtn.addEventListener("click", () => {
    if (undoSnapshot) { items = undoSnapshot; undoSnapshot = null; save(); render(); }
    els.toast.hidden = true;
  });
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, undoable ? 7000 : 3800);
}

/* ---------- demo data (relative to today, so it always looks alive) ---------- */
function demoItems() {
  const now = Date.now();
  const at = (hours) => new Date(now + hours * 3600000).toISOString();
  const ago = (hours) => new Date(now - hours * 3600000).toISOString();
  return [
    { id: uid(), name: "Epic free game of the week", type: "game", deadline: at(5),
      value: 24.99, link: "https://store.epicgames.com/en-US/free-games",
      note: "Claim it to your library before the weekly rotation — free forever once claimed.",
      status: "active", createdAt: ago(72) },
    { id: uid(), name: "Music streaming free trial ends", type: "trial", deadline: at(30),
      value: 11.99, link: "", note: "Cancel before it renews, or keep it on purpose — not by accident.",
      status: "active", createdAt: ago(24 * 28) },
    { id: uid(), name: "$15 grocery voucher", type: "coupon", deadline: at(24 * 3),
      value: 15, link: "", note: "Minimum spend $60. Screenshot is in the photos app.",
      status: "active", createdAt: ago(24 * 4) },
    { id: uid(), name: "Cloud storage plan renews", type: "subscription", deadline: at(24 * 6),
      value: 99.99, link: "", note: "Annual plan. Check usage before paying for another year.",
      status: "active", createdAt: ago(24 * 300) },
    { id: uid(), name: "Steam winter sale wishlist deals", type: "game", deadline: at(24 * 12),
      value: 42, link: "https://store.steampowered.com/", note: "Three wishlist games at their lowest price yet.",
      status: "active", createdAt: ago(24 * 2) },
    { id: uid(), name: "Photo editor trial — cancelled in time", type: "trial", deadline: ago(24 * 2),
      value: 20.99, link: "", note: "Cancelled on day 6 of 7. This is money that stayed in the bank.",
      status: "claimed", createdAt: ago(24 * 9) },
    { id: uid(), name: "Birthday coffee coupon", type: "coupon", deadline: ago(24 * 5),
      value: 6.5, link: "", note: "Forgot this one. Exactly the kind of leak Expiry Guard exists to plug.",
      status: "active", createdAt: ago(24 * 20) },
  ];
}

/* ---------- storage ---------- */
function sanitize(raw) {
  if (!raw || typeof raw !== "object") return null;
  const name = String(raw.name || "").trim().slice(0, 120);
  const deadline = new Date(raw.deadline);
  if (!name || isNaN(deadline)) return null;
  const value = Math.max(0, Number(raw.value) || 0);
  return {
    id: String(raw.id || uid()),
    name,
    type: TYPES[raw.type] ? raw.type : "other",
    deadline: deadline.toISOString(),
    value,
    link: safeLink(String(raw.link || "").trim()),
    note: String(raw.note || "").slice(0, 400),
    status: raw.status === "claimed" ? "claimed" : "active",
    createdAt: isNaN(new Date(raw.createdAt)) ? new Date().toISOString() : new Date(raw.createdAt).toISOString(),
  };
}
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      items = demoItems();
      localStorage.setItem(DEMO_FLAG_KEY, "1");
      save();
      return;
    }
    const parsed = JSON.parse(raw);
    items = (Array.isArray(parsed) ? parsed : []).map(sanitize).filter(Boolean);
  } catch (err) {
    console.error("Expiry Guard: could not load saved data", err);
    items = demoItems();
    toast("Saved data was unreadable, so demo data was loaded instead.");
  }
}
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }
  catch (err) { console.error(err); toast("Could not save — browser storage may be full or blocked."); }
}

/* ---------- rendering ---------- */
function visibleItems(now) {
  const q = els.search.value.trim().toLowerCase();
  const statusWanted = els.status.value;
  let out = items.filter((it) => {
    if (activeType !== "all" && it.type !== activeType) return false;
    if (statusWanted !== "all" && effectiveStatus(it, now) !== statusWanted) return false;
    if (q && !(it.name + " " + it.note + " " + TYPES[it.type]).toLowerCase().includes(q)) return false;
    return true;
  });
  const byDeadline = (a, b) => new Date(a.deadline) - new Date(b.deadline);
  switch (els.sort.value) {
    case "value": out.sort((a, b) => b.value - a.value || byDeadline(a, b)); break;
    case "name": out.sort((a, b) => a.name.localeCompare(b.name)); break;
    case "deadline": out.sort(byDeadline); break;
    default: // urgency: active soonest first, then claimed, then expired most-recent
      out.sort((a, b) => {
        const rank = (x) => ({ active: 0, claimed: 1, expired: 2 }[effectiveStatus(x, now)]);
        return rank(a) - rank(b) || byDeadline(a, b);
      });
  }
  return out;
}
function groupOf(item, now) {
  const st = effectiveStatus(item, now);
  if (st === "claimed") return "Claimed & handled";
  if (st === "expired") return "Expired";
  const left = new Date(item.deadline).getTime() - now;
  if (left <= DAY) return "Due within 24 hours";
  if (left <= 7 * DAY) return "This week";
  return "Later";
}
const GROUP_ORDER = ["Due within 24 hours", "This week", "Later", "Claimed & handled", "Expired"];

function cardHTML(item, now) {
  const st = effectiveStatus(item, now);
  const urg = urgency(item, now);
  const total = new Date(item.deadline) - new Date(item.createdAt);
  const left = new Date(item.deadline) - now;
  const pct = total > 0 ? Math.max(0, Math.min(100, (left / total) * 100)) : 0;
  const link = safeLink(item.link);
  return `<article class="card urgency-${urg} is-${st}" data-id="${esc(item.id)}">
    <div class="card-top">
      <span class="type-tag type-${item.type}">${esc(TYPES[item.type])}</span>
      ${st !== "active" ? `<span class="status-pill status-${st}">${st}</span>` : ""}
      <span class="card-value">${item.value ? money(item.value) : ""}</span>
    </div>
    <h3>${esc(item.name)}</h3>
    ${item.note ? `<p class="card-note">${esc(item.note)}</p>` : ""}
    <div class="card-when">
      <span class="when-big">${st === "claimed" ? "Handled ✓" : esc(humanLeft(item, now))}</span>
      <span class="when-date">${esc(fmtDate(item.deadline))}</span>
    </div>
    ${st === "active" ? `<div class="timebar" role="img" aria-label="${Math.round(pct)}% of the time window remaining"><i style="width:${pct.toFixed(1)}%"></i></div>` : ""}
    <div class="card-actions">
      ${st === "active" ? `<button class="mini-btn claim" data-action="claim" type="button">✓ Mark claimed</button>` : ""}
      ${st === "claimed" ? `<button class="mini-btn" data-action="reopen" type="button">Reopen</button>` : ""}
      ${link ? `<a class="mini-btn" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Open link ↗</a>` : ""}
      <span class="spacer"></span>
      <button class="mini-btn" data-action="edit" type="button">Edit</button>
      <button class="mini-btn danger" data-action="delete" type="button">Delete</button>
    </div>
  </article>`;
}

function renderSpotlight(now) {
  const next = items
    .filter((it) => effectiveStatus(it, now) === "active")
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))[0];
  if (!next) {
    els.spotlightBody.innerHTML =
      `<p class="spotlight-name">All clear 🎉</p>
       <p class="spotlight-empty">No active deadlines. Add the next trial, coupon or claim before it sneaks up on you.</p>`;
    return;
  }
  const ms = Math.max(0, new Date(next.deadline) - now);
  const d = Math.floor(ms / DAY), h = Math.floor((ms % DAY) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000);
  const unit = (n, lab) => `<div class="unit"><span class="num">${String(n).padStart(2, "0")}</span><span class="lab">${lab}</span></div>`;
  const link = safeLink(next.link);
  els.spotlightBody.innerHTML = `
    <p class="spotlight-name">${esc(next.name)}</p>
    <p class="spotlight-meta">${esc(TYPES[next.type])} · ${esc(fmtDate(next.deadline))}${next.value ? " · " + money(next.value) + " at stake" : ""}</p>
    <div class="countdown" aria-label="Time remaining">${unit(d, "days")}${unit(h, "hours")}${unit(m, "mins")}${unit(s, "secs")}</div>
    ${link ? `<a class="btn btn-primary" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Claim / act now ↗</a>` : ""}`;
}

function renderStats(now) {
  const claimed = items.filter((it) => effectiveStatus(it, now) === "claimed");
  const active = items.filter((it) => effectiveStatus(it, now) === "active");
  const atRisk = active.filter((it) => new Date(it.deadline) - now <= 7 * DAY);
  els.statSaved.textContent = money(claimed.reduce((s, it) => s + it.value, 0));
  els.statRisk.textContent = money(atRisk.reduce((s, it) => s + it.value, 0));
  els.statActive.textContent = active.length;
  els.statClaimed.textContent = claimed.length;
}

function render() {
  const now = Date.now();
  renderStats(now);
  renderSpotlight(now);
  els.demoBadge.hidden = localStorage.getItem(DEMO_FLAG_KEY) !== "1";

  const visible = visibleItems(now);
  if (!visible.length) {
    els.list.innerHTML = "";
    const filtering = els.search.value.trim() || activeType !== "all" || els.status.value !== "all";
    els.empty.innerHTML = items.length && filtering
      ? `<span class="empty-icon">🔍</span><h2>Nothing matches</h2>
         <p>No deadlines fit the current search and filters. Try widening them — the deadline you’re looking for may be hiding under “All”.</p>
         <button class="btn btn-ghost" id="clearFiltersBtn" type="button">Clear search &amp; filters</button>`
      : `<span class="empty-icon">🛡️</span><h2>No deadlines yet</h2>
         <p>Add your first free trial, coupon, free game claim or renewal — future-you says thanks.</p>
         <button class="btn btn-primary" id="emptyAddBtn" type="button">＋ Track a deadline</button>`;
    els.empty.hidden = false;
    const clear = $("clearFiltersBtn"), add = $("emptyAddBtn");
    if (clear) clear.addEventListener("click", clearFilters);
    if (add) add.addEventListener("click", () => openModal());
    return;
  }
  els.empty.hidden = true;

  const groups = new Map(GROUP_ORDER.map((g) => [g, []]));
  visible.forEach((it) => groups.get(groupOf(it, now)).push(it));
  els.list.innerHTML = GROUP_ORDER
    .filter((g) => groups.get(g).length)
    .map((g) => `<h2 class="group-title">${esc(g)}<span class="count">${groups.get(g).length}</span></h2>
      <div class="cards">${groups.get(g).map((it) => cardHTML(it, now)).join("")}</div>`)
    .join("");
}
function clearFilters() {
  els.search.value = ""; els.status.value = "all"; activeType = "all";
  buildChips(); render();
}
function buildChips() {
  const defs = [["all", "All types"], ...Object.entries(TYPES)];
  els.chips.innerHTML = defs.map(([key, label]) =>
    `<button class="chip" type="button" data-type="${key}" aria-pressed="${activeType === key}">${esc(label)}</button>`).join("");
}

/* ---------- add / edit ---------- */
function toLocalInput(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function openModal(item = null) {
  els.form.reset();
  els.formError.hidden = true;
  $("modalTitle").textContent = item ? "Edit deadline" : "Track a deadline";
  $("saveBtn").textContent = item ? "Save changes" : "Save deadline";
  $("fId").value = item ? item.id : "";
  if (item) {
    $("fName").value = item.name;
    $("fType").value = item.type;
    $("fDeadline").value = toLocalInput(item.deadline);
    $("fValue").value = item.value || "";
    $("fLink").value = item.link || "";
    $("fNote").value = item.note || "";
  } else {
    const d = new Date(Date.now() + 7 * DAY);
    $("fDeadline").value = toLocalInput(d.toISOString());
  }
  els.backdrop.hidden = false;
  $("fName").focus();
}
function closeModal() { els.backdrop.hidden = true; }
function formFail(msg) {
  els.formError.textContent = msg;
  els.formError.hidden = false;
}
els.form.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("fName").value.trim();
  const deadlineRaw = $("fDeadline").value;
  const deadline = new Date(deadlineRaw);
  const value = $("fValue").value === "" ? 0 : Number($("fValue").value);
  let link = $("fLink").value.trim();
  if (link && !/^https?:\/\//i.test(link)) link = "https://" + link;

  if (!name) return formFail("Give the deadline a name — future-you needs to recognise it.");
  if (!deadlineRaw || isNaN(deadline)) return formFail("Pick a valid deadline date and time.");
  if (isNaN(value) || value < 0) return formFail("Value at stake must be zero or more.");
  if (link && !safeLink(link)) return formFail("That link doesn’t look like a valid http(s) URL.");

  const id = $("fId").value;
  const data = { name, type: $("fType").value, deadline: deadline.toISOString(),
    value, link: safeLink(link), note: $("fNote").value.trim() };
  if (id) {
    const idx = items.findIndex((it) => it.id === id);
    if (idx === -1) return formFail("This entry no longer exists. Close and try again.");
    items[idx] = { ...items[idx], ...data };
    toast("Deadline updated.");
  } else {
    items.push({ id: uid(), status: "active", createdAt: new Date().toISOString(), ...data });
    toast("Deadline tracked. We’ll keep an eye on it.");
  }
  localStorage.removeItem(DEMO_FLAG_KEY);
  save(); closeModal(); render();
});

/* ---------- card actions ---------- */
els.list.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const card = e.target.closest("[data-id]");
  const item = items.find((it) => it.id === card?.dataset.id);
  if (!item) return;
  const action = btn.dataset.action;
  if (action === "edit") openModal(item);
  if (action === "claim") {
    item.status = "claimed"; save(); render();
    toast(item.value ? `Claimed — ${money(item.value)} kept. Nice.` : "Marked as claimed.");
  }
  if (action === "reopen") { item.status = "active"; save(); render(); toast("Reopened."); }
  if (action === "delete") {
    undoSnapshot = [...items];
    items = items.filter((it) => it.id !== item.id);
    save(); render();
    toast(`Deleted “${item.name}”.`, true);
  }
});

/* ---------- import / export ---------- */
function download(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function exportJSON() {
  download("expiry-guard-export.json",
    JSON.stringify({ app: "Expiry Guard", exportedAt: new Date().toISOString(), items }, null, 2),
    "application/json");
  toast(`Exported ${items.length} deadline${items.length === 1 ? "" : "s"} as JSON.`);
}
async function importJSON(file) {
  try {
    const parsed = JSON.parse(await file.text());
    const rawList = Array.isArray(parsed) ? parsed : parsed.items;
    if (!Array.isArray(rawList)) throw new Error("not a list");
    const incoming = rawList.map(sanitize).filter(Boolean);
    if (!incoming.length) throw new Error("no valid entries");
    const known = new Set(items.map((it) => it.id));
    incoming.forEach((it) => { if (known.has(it.id)) it.id = uid(); });
    undoSnapshot = [...items];
    items = [...items, ...incoming];
    localStorage.removeItem(DEMO_FLAG_KEY);
    save(); render();
    toast(`Imported ${incoming.length} deadline${incoming.length === 1 ? "" : "s"}.`, true);
  } catch (err) {
    console.error(err);
    toast("Import failed — that file isn’t a valid Expiry Guard JSON export.");
  }
}
function icsEscape(s) {
  return String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;")
    .replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}
function icsDate(d) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}
function exportICS() {
  const now = Date.now();
  const active = items.filter((it) => effectiveStatus(it, now) === "active");
  if (!active.length) { toast("No active deadlines to put on a calendar."); return; }
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Expiry Guard//Deadlines//EN",
    "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  active.forEach((it) => {
    const end = new Date(it.deadline);
    const start = new Date(end.getTime() - 30 * 60000);
    const desc = [TYPES[it.type], it.value ? money(it.value) + " at stake" : "", it.note, it.link]
      .filter(Boolean).join("\n");
    lines.push("BEGIN:VEVENT",
      "UID:" + it.id + "@expiry-guard",
      "DTSTAMP:" + icsDate(new Date()),
      "DTSTART:" + icsDate(start),
      "DTEND:" + icsDate(end),
      "SUMMARY:" + icsEscape("⏰ " + it.name + " — deadline"),
      "DESCRIPTION:" + icsEscape(desc),
      ...(it.link ? ["URL:" + it.link] : []),
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY",
      "DESCRIPTION:" + icsEscape(it.name + " expires tomorrow"), "END:VALARM",
      "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY",
      "DESCRIPTION:" + icsEscape(it.name + " expires in 1 hour"), "END:VALARM",
      "END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  download("expiry-guard-deadlines.ics", lines.join("\r\n"), "text/calendar");
  toast(`Calendar file ready — ${active.length} deadline${active.length === 1 ? "" : "s"} with 1-day and 1-hour reminders.`);
}

/* ---------- wiring ---------- */
$("addBtnTop").addEventListener("click", () => openModal());
$("addBtnHero").addEventListener("click", () => openModal());
$("modalClose").addEventListener("click", closeModal);
$("cancelBtn").addEventListener("click", closeModal);
els.backdrop.addEventListener("click", (e) => { if (e.target === els.backdrop) closeModal(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !els.backdrop.hidden) closeModal();
});
els.search.addEventListener("input", render);
els.status.addEventListener("change", render);
els.sort.addEventListener("change", render);
els.chips.addEventListener("click", (e) => {
  const chip = e.target.closest("[data-type]");
  if (!chip) return;
  activeType = chip.dataset.type;
  buildChips(); render();
});
$("exportBtn").addEventListener("click", exportJSON);
$("icsBtn").addEventListener("click", exportICS);
$("icsBtnHero").addEventListener("click", exportICS);
$("importBtn").addEventListener("click", () => els.importFile.click());
els.importFile.addEventListener("change", () => {
  if (els.importFile.files[0]) importJSON(els.importFile.files[0]);
  els.importFile.value = "";
});
$("demoBtn").addEventListener("click", () => {
  undoSnapshot = [...items];
  items = demoItems();
  localStorage.setItem(DEMO_FLAG_KEY, "1");
  save(); render();
  toast("Demo data restored.", true);
});

load();
buildChips();
render();
/* Live countdown: refresh the spotlight every second, the full list every minute
   (so "x left" labels and expiry states stay honest without churn). */
setInterval(() => renderSpotlight(Date.now()), 1000);
setInterval(render, 60000);
