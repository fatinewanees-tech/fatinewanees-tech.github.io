// Editable calendar. Events live in localStorage under "calendar-events".
const KEY = "calendar-events";
const COLORS = ["#4f46e5", "#0891b2", "#16a34a", "#ea580c", "#dc2626", "#db2777", "#7c3aed", "#475569"];
const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, "0");
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

let events = load();
let view = new Date(); view.setDate(1);
let editing = null, color = COLORS[0], query = "";

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { return seed(); }
}
function save() { localStorage.setItem(KEY, JSON.stringify(events)); }
function seed() {
  const t = new Date(), d = n => iso(new Date(t.getFullYear(), t.getMonth(), n));
  return [
    { id: uid(), title: "Welcome! Click me to edit", date: iso(t), time: "", color: COLORS[0], notes: "Delete these samples whenever you like.", repeat: "none" },
    { id: uid(), title: "Gym", date: d(2), time: "07:00", color: COLORS[2], notes: "", repeat: "weekly" },
    { id: uid(), title: "Rent due", date: d(1), time: "", color: COLORS[4], notes: "", repeat: "monthly" },
  ];
}

// Does event e happen on date d? Handles repeating events.
function occursOn(e, d) {
  const start = parse(e.date);
  if (d < start) return false;
  switch (e.repeat) {
    case "weekly": return d.getDay() === start.getDay();
    case "monthly": return d.getDate() === start.getDate();
    case "yearly": return d.getDate() === start.getDate() && d.getMonth() === start.getMonth();
    default: return iso(d) === e.date;
  }
}

function render() {
  $("title").textContent = view.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const first = new Date(view); first.setDate(1 - first.getDay());
  const today = iso(new Date());
  const grid = $("grid"); grid.innerHTML = "";
  for (let i = 0; i < 42; i++) {
    const d = new Date(first); d.setDate(first.getDate() + i);
    const key = iso(d);
    const cell = document.createElement("div");
    cell.className = "day" + (d.getMonth() !== view.getMonth() ? " other" : "") + (key === today ? " today" : "");
    cell.dataset.date = key;
    cell.innerHTML = `<div class="num">${d.getDate()}</div>`;
    const todays = events.filter(e => occursOn(e, d)).sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
    todays.slice(0, 3).forEach(e => {
      const el = document.createElement("div");
      const match = !query || (e.title + " " + e.notes).toLowerCase().includes(query);
      el.className = "ev" + (match ? "" : " dim");
      el.style.background = e.color;
      el.draggable = true;
      el.title = e.title + (e.notes ? "\n" + e.notes : "");
      el.innerHTML = (e.time ? `<span class="t">${e.time}</span>` : "") + escapeHtml(e.title);
      el.addEventListener("click", ev => { ev.stopPropagation(); openDialog(e); });
      el.addEventListener("dragstart", ev => ev.dataTransfer.setData("text/plain", e.id));
      cell.appendChild(el);
    });
    if (todays.length > 3) cell.insertAdjacentHTML("beforeend", `<div class="more">+${todays.length - 3} more</div>`);
    cell.addEventListener("click", () => openDialog(null, key));
    cell.addEventListener("dragover", ev => { ev.preventDefault(); cell.classList.add("drop"); });
    cell.addEventListener("dragleave", () => cell.classList.remove("drop"));
    cell.addEventListener("drop", ev => {
      ev.preventDefault(); cell.classList.remove("drop");
      const e = events.find(x => x.id === ev.dataTransfer.getData("text/plain"));
      if (e) { e.date = key; save(); render(); }
    });
    grid.appendChild(cell);
  }
}

function escapeHtml(s) { return s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

function openDialog(e, date) {
  editing = e;
  $("dlg-title").textContent = e ? "Edit event" : "New event";
  $("f-title").value = e ? e.title : "";
  $("f-date").value = e ? e.date : date;
  $("f-time").value = e ? e.time : "";
  $("f-repeat").value = e ? e.repeat || "none" : "none";
  $("f-notes").value = e ? e.notes : "";
  color = e ? e.color : COLORS[0];
  $("delete").style.visibility = e ? "visible" : "hidden";
  drawColors();
  $("dlg").showModal();
  $("f-title").focus();
}

function drawColors() {
  $("f-colors").innerHTML = COLORS.map(c => `<button type="button" data-c="${c}" class="${c === color ? "on" : ""}" style="background:${c}" aria-label="color ${c}"></button>`).join("");
}
$("f-colors").addEventListener("click", ev => { if (ev.target.dataset.c) { color = ev.target.dataset.c; drawColors(); } });

$("form").addEventListener("submit", ev => {
  ev.preventDefault();
  const data = { title: $("f-title").value.trim(), date: $("f-date").value, time: $("f-time").value,
                 repeat: $("f-repeat").value, notes: $("f-notes").value.trim(), color };
  if (!data.title || !data.date) return;
  if (editing) Object.assign(editing, data); else events.push({ id: uid(), ...data });
  save(); render(); $("dlg").close();
});
$("delete").addEventListener("click", () => { events = events.filter(e => e !== editing); save(); render(); $("dlg").close(); });
$("cancel").addEventListener("click", () => $("dlg").close());

$("prev").onclick = () => { view.setMonth(view.getMonth() - 1); render(); };
$("next").onclick = () => { view.setMonth(view.getMonth() + 1); render(); };
$("today").onclick = () => { view = new Date(); view.setDate(1); render(); };
$("search").oninput = ev => { query = ev.target.value.trim().toLowerCase(); render(); };
document.addEventListener("keydown", ev => {
  if ($("dlg").open || ev.target.tagName === "INPUT") return;
  if (ev.key === "ArrowLeft") $("prev").click();
  if (ev.key === "ArrowRight") $("next").click();
  if (ev.key === "t") $("today").click();
});

// Theme
if (localStorage.getItem("calendar-theme") === "dark") document.documentElement.classList.add("dark");
$("theme").onclick = () => {
  const dark = document.documentElement.classList.toggle("dark");
  localStorage.setItem("calendar-theme", dark ? "dark" : "light");
};

// Export / backup / restore
function download(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
$("backup").onclick = () => download("calendar-backup.json", JSON.stringify(events, null, 2), "application/json");
$("restore").onchange = async ev => {
  try {
    const data = JSON.parse(await ev.target.files[0].text());
    if (!Array.isArray(data)) throw new Error();
    events = data; save(); render();
  } catch { alert("That file isn't a calendar backup."); }
  ev.target.value = "";
};
$("export-ics").onclick = () => {
  const esc = s => s.replace(/[\\,;]/g, m => "\\" + m).replace(/\n/g, "\\n");
  const rule = { weekly: "WEEKLY", monthly: "MONTHLY", yearly: "YEARLY" };
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//calendar//EN"];
  events.forEach(e => {
    const d = e.date.replace(/-/g, "");
    lines.push("BEGIN:VEVENT", `UID:${e.id}`, `SUMMARY:${esc(e.title)}`);
    if (e.time) lines.push(`DTSTART:${d}T${e.time.replace(":", "")}00`);
    else lines.push(`DTSTART;VALUE=DATE:${d}`);
    if (rule[e.repeat]) lines.push(`RRULE:FREQ=${rule[e.repeat]}`);
    if (e.notes) lines.push(`DESCRIPTION:${esc(e.notes)}`);
    lines.push("END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  download("calendar.ics", lines.join("\r\n"), "text/calendar");
};

$("weekdays").innerHTML = [...Array(7)].map((_, i) =>
  `<div>${new Date(2023, 0, 1 + i).toLocaleDateString(undefined, { weekday: "short" })}</div>`).join("");
render();
