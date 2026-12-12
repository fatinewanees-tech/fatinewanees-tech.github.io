// Password strength estimate: character-pool entropy, minus penalties for patterns attackers try first.
const $ = id => document.getElementById(id);
const KEYBOARD_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890"];
const LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };
const ATTACKS = [
  ["Online, rate-limited (100/hour)", 100 / 3600],
  ["Online, no rate limit (10/sec)", 10],
  ["Offline, slow hash like bcrypt (10k/sec)", 1e4],
  ["Offline, fast hash on GPUs (10B/sec)", 1e10],
];

function analyze(pw) {
  const findings = [];
  if (!pw) return { bits: 0, findings };
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/\d/.test(pw)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) pool += 33;
  let bits = pw.length * Math.log2(pool);

  const lower = pw.toLowerCase();
  const unleet = [...lower].map(c => LEET[c] || c).join("");
  // strip trailing "123!" style suffixes, then undo leetspeak
  const core = [...lower.replace(/[\d!@#$%^&*._-]+$/, "")].map(c => LEET[c] || c).join("");
  // Leetspeak swaps (P@ssw0rd) are the first thing cracking tools try, so they add almost nothing.
  const swaps = [...lower].filter((c, i) => LEET[c] && /[a-z]/.test(lower[i - 1] || "") && /[a-z]/.test(lower[i + 1] || "")).length;
  if (swaps && /[a-z]{3,}/.test(core)) bits -= swaps * (Math.log2(pool) - 1);

  if (COMMON.has(lower)) { bits = Math.min(bits, 4); findings.push(["bad", "This is one of the most common passwords. It would be guessed instantly."]); }
  else if (COMMON.has(unleet) || COMMON.has(core)) { bits = Math.min(bits, 12); findings.push(["bad", "A common password with small changes (like 0 for o, or 123 on the end). Attackers try these first."]); }

  const words = WORDS.filter(w => unleet.includes(w));
  if (words.length && pw.length < 16) { bits -= 4 * Math.min(words.length, 3); findings.push(["warn", `Contains dictionary words (${words.slice(0, 3).join(", ")}). That's fine in a long passphrase, risky in a short password.`]); }

  for (const row of KEYBOARD_ROWS) {
    for (let i = 0; i + 4 <= row.length; i++) {
      const walk = row.slice(i, i + 4);
      if (lower.includes(walk) || lower.includes([...walk].reverse().join(""))) {
        bits -= 10; findings.push(["bad", `Keyboard pattern "${walk}".`]); i = row.length;
      }
    }
  }
  if (/(.)\1{2,}/.test(pw)) { bits -= 8; findings.push(["warn", "Repeated characters (like aaa or 111)."]); }
  if (/(?:0123|1234|2345|3456|4567|5678|6789|abcd|bcde|cdef)/i.test(pw)) { bits -= 8; findings.push(["warn", "Sequential characters (like 1234 or abcd)."]); }
  if (/(19|20)\d{2}/.test(pw)) { bits -= 6; findings.push(["warn", "Looks like it contains a year, which is easy to guess (birthdays, grad years)."]); }

  if (pw.length < 8) findings.push(["bad", "Shorter than 8 characters."]);
  else if (pw.length >= 14) findings.push(["good", `Good length (${pw.length} characters). Length matters more than symbols.`]);
  if (pool >= 62 && pw.length >= 10) findings.push(["good", "Mixes several character types."]);
  if (!findings.some(f => f[0] !== "good") && pw.length >= 12) findings.push(["good", "No common patterns found."]);

  return { bits: Math.min(128, Math.max(0, bits)), findings };
}

function human(seconds) {
  if (seconds < 1) return "instantly";
  const units = [["year", 31557600], ["day", 86400], ["hour", 3600], ["minute", 60], ["second", 1]];
  if (seconds > 31557600 * 1e6) return "millions of years+";
  for (const [name, s] of units) {
    if (seconds >= s) { const n = Math.floor(seconds / s); return `${n.toLocaleString()} ${name}${n > 1 ? "s" : ""}`; }
  }
}

const LEVELS = [
  [28, "Very weak", "#ef4444"], [36, "Weak", "#f97316"], [60, "Fair", "#eab308"], [80, "Strong", "#22c55e"], [Infinity, "Very strong", "#22d3ee"],
];

function update() {
  const pw = $("pw").value;
  const { bits, findings } = analyze(pw);
  const [, label, color] = LEVELS.find(([max]) => bits < max);
  $("bar").style.width = pw ? `${Math.min(100, (bits / 100) * 100)}%` : "0";
  $("bar").style.background = color;
  $("label").textContent = pw ? label : "Start typing";
  $("label").style.color = pw ? color : "";
  $("entropy").textContent = pw ? `≈ ${Math.round(bits)} bits of entropy` : "";
  const guesses = Math.pow(2, bits) / 2; // on average an attacker searches half the space
  $("times").innerHTML = ATTACKS.map(([name, rate]) => `<tr><td>${name}</td><td>${pw ? human(guesses / rate) : "–"}</td></tr>`).join("");
  $("findings").innerHTML = findings.length
    ? findings.map(([k, t]) => `<li class="${k}">${t}</li>`).join("")
    : `<li class="muted">Nothing yet.</li>`;
  $("pwned-result").textContent = "";
}

// Have I Been Pwned range API: send only the first 5 hex chars of the SHA-1 hash.
async function checkPwned() {
  const pw = $("pw").value;
  if (!pw) return;
  const out = $("pwned-result");
  out.textContent = "Checking...";
  try {
    const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(pw));
    const hash = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    const res = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`);
    const line = (await res.text()).split("\n").find(l => l.startsWith(hash.slice(5)));
    const count = line ? parseInt(line.split(":")[1]) : 0;
    out.innerHTML = count
      ? `<span style="color:#f87171">Found in ${count.toLocaleString()} breaches. Don't use it.</span>`
      : `<span style="color:#4ade80">Not found in known breaches.</span>`;
  } catch {
    out.textContent = "Couldn't reach the breach database (are you offline?).";
  }
}

function passphrase(n) {
  const rnd = new Uint32Array(n + 1);
  crypto.getRandomValues(rnd);
  const words = [...rnd.slice(0, n)].map(r => WORDS[r % WORDS.length]);
  const i = rnd[n] % n;
  words[i] = words[i][0].toUpperCase() + words[i].slice(1);
  return words.join("-") + "-" + (rnd[n] % 90 + 10);
}
function regen() { $("phrase").textContent = passphrase(+$("words").value); }

$("pw").addEventListener("input", update);
$("show").onclick = () => {
  const hidden = $("pw").type === "password";
  $("pw").type = hidden ? "text" : "password";
  $("show").textContent = hidden ? "hide" : "show";
};
$("pwned").onclick = checkPwned;
$("regen").onclick = regen;
$("words").oninput = e => { $("words-n").textContent = e.target.value; regen(); };
$("copy").onclick = async () => {
  await navigator.clipboard.writeText($("phrase").textContent);
  $("copy").textContent = "Copied"; setTimeout(() => ($("copy").textContent = "Copy"), 1200);
};
$("phrase").onclick = () => { $("pw").value = $("phrase").textContent; update(); };
regen(); update();
