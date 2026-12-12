// Student budget tracker. State is saved in localStorage under "budget-tracker".
const KEY = "budget-tracker";
const CATEGORIES = {
  Rent: "#6366f1", Groceries: "#16a34a", "Eating out": "#f97316", Transport: "#0ea5e9",
  Tuition: "#8b5cf6", Subscriptions: "#ec4899", Fun: "#eab308", Other: "#64748b",
};
const INCOME_CATS = ["Job", "Co-op", "Scholarship", "Family", "Other income"];
const $ = id => document.getElementById(id);
const money = n => n.toLocaleString("en-CA", { style: "currency", currency: "CAD" });
const pad = n => String(n).padStart(2, "0");
const monthKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

let state = load();
let view = new Date();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.tx)) return s;
  } catch {}
  return sample();
}
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

function sample() {
  const m = monthKey(new Date());
  const tx = [
    ["Co-op paycheque", 2400, "Co-op", "income", "01"], ["Rent", 950, "Rent", "expense", "01"],
    ["Groceries", 86.4, "Groceries", "expense", "03"], ["Presto top-up", 60, "Transport", "expense", "04"],
    ["Spotify", 11.99, "Subscriptions", "expense", "05"], ["Sushi with friends", 42.5, "Eating out", "expense", "07"],
    ["Groceries", 71.2, "Groceries", "expense", "10"], ["Movie night", 24, "Fun", "expense", "11"],
  ].map(([desc, amount, category, kind, day], i) => ({ id: i + 1, desc, amount, category, kind, date: `${m}-${day}` }));
  return {
    tx, nextId: tx.length + 1,
    budgets: { Rent: 1000, Groceries: 300, "Eating out": 120, Transport: 100, Subscriptions: 30, Fun: 80, Tuition: 0, Other: 50 },
  };
}

function fillCategories() {
  const kind = document.querySelector("input[name=kind]:checked").value;
  const cats = kind === "income" ? INCOME_CATS : Object.keys(CATEGORIES);
  $("category").innerHTML = cats.map(c => `<option>${c}</option>`).join("");
}

function render() {
  const key = monthKey(view);
  $("month-label").textContent = view.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const tx = state.tx.filter(t => t.date.startsWith(key)).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const income = tx.filter(t => t.kind === "income").reduce((s, t) => s + t.amount, 0);
  const spent = tx.filter(t => t.kind === "expense").reduce((s, t) => s + t.amount, 0);
  $("income").textContent = money(income);
  $("spent").textContent = money(spent);
  $("left").textContent = money(income - spent);
  $("left").className = income - spent >= 0 ? "pos" : "neg";
  $("rate").textContent = income > 0 ? `${Math.round(((income - spent) / income) * 100)}%` : "–";

  const byCat = {};
  tx.filter(t => t.kind === "expense").forEach(t => (byCat[t.category] = (byCat[t.category] || 0) + t.amount));

  // Budgets
  $("budgets").innerHTML = Object.keys(CATEGORIES).filter(c => state.budgets[c] > 0 || byCat[c]).map(c => {
    const used = byCat[c] || 0, limit = state.budgets[c] || 0;
    const pct = limit ? Math.min(100, (used / limit) * 100) : 100;
    const over = limit && used > limit;
    return `<div class="budget"><div class="top"><span>${c}</span>
      <span class="${over ? "over" : ""}">${money(used)} / <span class="limit" data-c="${c}">${limit ? money(limit) : "set limit"}</span></span></div>
      <div class="bar"><div style="width:${pct}%;background:${over ? "var(--neg)" : CATEGORIES[c]}"></div></div></div>`;
  }).join("");

  // Table
  $("rows").innerHTML = tx.map(t => `<tr><td>${t.date.slice(5)}</td><td>${esc(t.desc)}</td><td>${t.category}</td>
    <td class="r ${t.kind === "income" ? "pos" : ""}">${t.kind === "income" ? "+" : "−"}${money(t.amount)}</td>
    <td><button data-del="${t.id}" aria-label="Delete">×</button></td></tr>`).join("");
  $("empty").hidden = tx.length > 0;

  drawChart(byCat, spent);
}

function drawChart(byCat, total) {
  const c = $("chart"), ctx = c.getContext("2d");
  const size = c.width, r = size / 2 - 10, cx = size / 2, cy = size / 2;
  ctx.clearRect(0, 0, size, size);
  const entries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  let a = -Math.PI / 2;
  if (!entries.length) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = "#e3e7eb"; ctx.fill();
  }
  entries.forEach(([cat, v]) => {
    const slice = (v / total) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a, a + slice); ctx.closePath();
    ctx.fillStyle = CATEGORIES[cat]; ctx.fill();
    a += slice;
  });
  // donut hole + total
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.6, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
  ctx.fillStyle = "#6b7684"; ctx.font = "14px system-ui"; ctx.textAlign = "center"; ctx.fillText("Spent", cx, cy - 8);
  ctx.fillStyle = "#1d2329"; ctx.font = "bold 22px system-ui"; ctx.fillText(money(total), cx, cy + 18);
  $("legend").innerHTML = entries.map(([cat, v]) =>
    `<li><i style="background:${CATEGORIES[cat]}"></i>${cat}<span>${money(v)} · ${Math.round((v / total) * 100)}%</span></li>`).join("");
}

const esc = s => s.replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

$("form").addEventListener("submit", e => {
  e.preventDefault();
  const amount = parseFloat($("amount").value);
  if (!(amount > 0)) return;
  state.tx.push({ id: state.nextId++, desc: $("desc").value.trim(), amount, category: $("category").value,
                  kind: document.querySelector("input[name=kind]:checked").value, date: $("date").value });
  save();
  const [y, m] = $("date").value.split("-").map(Number);
  view = new Date(y, m - 1, 1);
  $("desc").value = ""; $("amount").value = "";
  render();
});
document.querySelectorAll("input[name=kind]").forEach(r => r.addEventListener("change", fillCategories));
$("rows").addEventListener("click", e => {
  const id = Number(e.target.dataset.del);
  if (id) { state.tx = state.tx.filter(t => t.id !== id); save(); render(); }
});
$("budgets").addEventListener("click", e => {
  const c = e.target.dataset.c;
  if (!c) return;
  const v = prompt(`Monthly limit for ${c} ($):`, state.budgets[c] || "");
  if (v !== null && !isNaN(parseFloat(v))) { state.budgets[c] = Math.max(0, parseFloat(v)); save(); render(); }
});
$("prev").onclick = () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); };
$("next").onclick = () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); };
$("csv").onclick = () => {
  const rows = [["date", "description", "category", "type", "amount"],
    ...state.tx.map(t => [t.date, `"${t.desc.replace(/"/g, '""')}"`, t.category, t.kind, t.amount.toFixed(2)])];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([rows.map(r => r.join(",")).join("\n")], { type: "text/csv" }));
  a.download = "budget.csv"; a.click();
};

const t = new Date();
$("date").value = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
fillCategories();
render();
