(function () {
  const KEY = "site-settings";
  const DEFAULTS = { accent: "#22d3ee", mode: "dark", font: "space", bg: "grid", track: "lofi", volume: 0.4, music: false };
  const SWATCHES = { Cyan: "#22d3ee", Lime: "#a3e635", Violet: "#a78bfa", Amber: "#fbbf24", Rose: "#fb7185", Blue: "#60a5fa", Mint: "#34d399" };
  const FONTS = {
    space: { label: "Space Grotesk", css: '"Space Grotesk",system-ui,sans-serif', g: "Space+Grotesk:wght@400;500;700" },
    inter: { label: "Inter", css: '"Inter",system-ui,sans-serif', g: "Inter:wght@400;500;700" },
    mono: { label: "JetBrains Mono", css: '"JetBrains Mono",ui-monospace,monospace', g: "" },
    plex: { label: "IBM Plex Sans", css: '"IBM Plex Sans",system-ui,sans-serif', g: "IBM+Plex+Sans:wght@400;500;700" },
    sora: { label: "Sora", css: '"Sora",system-ui,sans-serif', g: "Sora:wght@400;500;700" },
    serif: { label: "Fraunces (serif)", css: '"Fraunces",Georgia,serif', g: "Fraunces:wght@400;500;700" },
    system: { label: "System", css: 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', g: "" },
  };

  let s;
  try { s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { s = { ...DEFAULTS }; }
  if (!FONTS[s.font]) s.font = DEFAULTS.font;
  const save = () => localStorage.setItem(KEY, JSON.stringify(s));
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const esc = v => String(v).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---------- Projects ----------
  const host = url => url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const links = p => `<div class="links"><a href="${esc(p.repo)}">source ↗</a>${p.demo ? `<a href="${esc(p.demo)}">live demo ↗</a>` : ""}</div>`;
  $("featured").innerHTML = PROJECTS.filter(p => p.featured).map(p => `
    <article class="feature reveal">
      <div class="shot"><div class="bar"><i></i><i></i><i></i><em>${esc(host(p.repo).split("/").pop())}</em></div>
        <img src="${esc(p.image)}" alt="${esc(p.title)} screenshot" loading="lazy"></div>
      <div class="info">
        <span class="kicker">${esc(p.category)}</span>
        <h3>${esc(p.title)}</h3>
        <p class="tagline">${esc(p.tagline)}</p>
        <p class="desc">${esc(p.description)}</p>
        <ul>${p.highlights.map(h => `<li>${esc(h)}</li>`).join("")}</ul>
        <p class="chips">${p.tags.map(t => `<span>${esc(t)}</span>`).join("")}</p>
        ${links(p)}
      </div>
    </article>`).join("");
  $("side-list").innerHTML = PROJECTS.filter(p => !p.featured).map(p => `
    <article class="mini reveal">
      <a href="${esc(p.demo || p.repo)}"><img src="${esc(p.image)}" alt="${esc(p.title)} screenshot" loading="lazy"></a>
      <div class="in">
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.tagline)}</p>
        <p class="chips">${p.tags.map(t => `<span>${esc(t)}</span>`).join("")}</p>
        ${links(p)}
      </div>
    </article>`).join("");

  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.12 }) : null;
  document.querySelectorAll(".reveal, .label, .about").forEach(el => { el.classList.add("reveal"); io ? io.observe(el) : el.classList.add("in"); });

  // ---------- Typed prompt ----------
  const lines = ["whoami", "cat interests.txt  # cloud, security, finance", "ls ./projects", "echo \"open to summer 2027 internships\""];
  let li = 0, ci = 0, del = false;
  (function type() {
    const t = lines[li];
    $("typed").textContent = t.slice(0, ci);
    if (!del && ci < t.length) { ci++; return setTimeout(type, 55 + Math.random() * 50); }
    if (!del) { del = true; return setTimeout(type, 1800); }
    if (ci > 0) { ci--; return setTimeout(type, 22); }
    del = false; li = (li + 1) % lines.length; setTimeout(type, 300);
  })();

  // ---------- Settings ----------
  function apply() {
    root.style.setProperty("--accent", s.accent);
    root.dataset.mode = s.mode;
    root.dataset.bg = s.bg;
    const f = FONTS[s.font];
    $("font-link").href = f.g ? `https://fonts.googleapis.com/css2?family=${f.g}&display=swap` : "";
    root.style.setProperty("--font", f.css);
    document.querySelectorAll("#swatches button").forEach(b => b.classList.toggle("on", b.dataset.v.toLowerCase() === s.accent.toLowerCase()));
    document.querySelectorAll("#mode button").forEach(b => b.classList.toggle("on", b.dataset.v === s.mode));
    $("accent-custom").value = s.accent;
    $("font").value = s.font; $("bg").value = s.bg; $("track").value = s.track; $("volume").value = s.volume;
    const on = SiteMusic.playing;
    $("music-toggle").textContent = on ? "pause" : "play";
    $("music-btn").classList.toggle("playing", on);
    $("music-btn").setAttribute("aria-label", on ? "Pause background music" : "Play background music");
  }

  $("swatches").innerHTML = Object.entries(SWATCHES)
    .map(([n, c]) => `<button data-v="${c}" title="${n}" aria-label="${n}" style="background:${c}"></button>`).join("");
  $("font").innerHTML = Object.entries(FONTS).map(([k, f]) => `<option value="${k}">${f.label}</option>`).join("");
  $("track").innerHTML = Object.entries(SiteMusic.tracks).map(([k, n]) => `<option value="${k}">${n}</option>`).join("");
  SiteMusic.setTrack(s.track);
  SiteMusic.setVolume(+s.volume);

  const set = (k, v) => { s[k] = v; save(); apply(); };
  $("swatches").addEventListener("click", e => e.target.dataset.v && set("accent", e.target.dataset.v));
  $("accent-custom").addEventListener("input", e => set("accent", e.target.value));
  $("mode").addEventListener("click", e => e.target.dataset.v && set("mode", e.target.dataset.v));
  $("font").addEventListener("change", e => set("font", e.target.value));
  $("bg").addEventListener("change", e => set("bg", e.target.value));
  $("track").addEventListener("change", e => { SiteMusic.setTrack(e.target.value); set("track", e.target.value); });
  $("volume").addEventListener("input", e => { SiteMusic.setVolume(+e.target.value); set("volume", +e.target.value); });

  function toggleMusic() { SiteMusic.playing ? SiteMusic.stop() : SiteMusic.play(); set("music", SiteMusic.playing); }
  $("music-toggle").addEventListener("click", toggleMusic);
  $("music-btn").addEventListener("click", toggleMusic);

  const panel = $("settings");
  const showPanel = open => { panel.hidden = !open; $("settings-btn").setAttribute("aria-expanded", String(open)); };
  $("settings-btn").addEventListener("click", () => showPanel(panel.hidden));
  $("open-settings").addEventListener("click", e => { e.preventDefault(); showPanel(true); });
  $("close-settings").addEventListener("click", () => showPanel(false));
  document.addEventListener("keydown", e => { if (e.key === "Escape") showPanel(false); });
  $("reset").addEventListener("click", () => {
    SiteMusic.stop(); s = { ...DEFAULTS }; save(); SiteMusic.setTrack(s.track); SiteMusic.setVolume(s.volume); apply();
  });

  // Browsers block audio until the visitor interacts, so a saved "music on" resumes on the first click.
  if (s.music) document.addEventListener("pointerdown", () => { if (!SiteMusic.playing && s.music) { SiteMusic.play(); apply(); } }, { once: true });
  apply();
})();
