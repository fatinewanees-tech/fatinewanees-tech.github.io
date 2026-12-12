(function () {
  const KEY = "site-settings";
  const DEFAULTS = { accent: "#1d4e89", mode: "light", font: "system", bg: "plain", track: "lofi", volume: 0.4, music: false };
  const SWATCHES = { Navy: "#1d4e89", Teal: "#0f766e", Emerald: "#15803d", Crimson: "#b91c1c", Purple: "#6d28d9", Amber: "#b45309", Slate: "#334155" };
  const FONTS = {
    system: { label: "System", css: 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif' },
    inter: { label: "Inter", css: '"Inter",sans-serif', g: "Inter:wght@400;600;700" },
    poppins: { label: "Poppins", css: '"Poppins",sans-serif', g: "Poppins:wght@400;600;700" },
    merriweather: { label: "Merriweather (serif)", css: '"Merriweather",Georgia,serif', g: "Merriweather:wght@400;700" },
    playfair: { label: "Playfair Display (serif)", css: '"Playfair Display",Georgia,serif', g: "Playfair+Display:wght@400;600;700" },
    mono: { label: "JetBrains Mono", css: '"JetBrains Mono",ui-monospace,monospace', g: "JetBrains+Mono:wght@400;600;700" },
  };

  let s;
  try { s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { s = { ...DEFAULTS }; }
  const save = () => localStorage.setItem(KEY, JSON.stringify(s));
  const $ = id => document.getElementById(id);
  const root = document.documentElement;

  // ---------- Projects ----------
  const esc = v => String(v).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const cats = ["All", ...new Set(PROJECTS.map(p => p.category).filter(Boolean))];
  let filter = "All";
  function renderProjects() {
    $("filters").innerHTML = cats.length > 2
      ? cats.map(c => `<button class="${c === filter ? "on" : ""}" data-c="${esc(c)}">${esc(c)}</button>`).join("") : "";
    $("project-list").innerHTML = PROJECTS.filter(p => filter === "All" || p.category === filter).map(p => `
      <article class="card">
        ${p.image ? `<a href="${esc(p.repo)}"><img src="${esc(p.image)}" alt="${esc(p.title)} screenshot" loading="lazy"></a>` : ""}
        <div class="body">
          ${p.category ? `<span class="category">${esc(p.category)}</span>` : ""}
          <h3>${esc(p.title)}</h3>
          <p class="tagline">${esc(p.tagline)}</p>
          <p>${esc(p.description)}</p>
          <ul>${p.highlights.map(h => `<li>${esc(h)}</li>`).join("")}</ul>
          <p class="chips">${p.tags.map(t => `<span>${esc(t)}</span>`).join("")}</p>
          <p class="actions">
            <a class="btn" href="${esc(p.repo)}">View code</a>
            ${p.demo ? `<a class="btn ghost" href="${esc(p.demo)}">Live demo</a>` : ""}
          </p>
        </div>
      </article>`).join("");
  }
  $("filters").addEventListener("click", e => { if (e.target.dataset.c) { filter = e.target.dataset.c; renderProjects(); } });
  renderProjects();

  // ---------- Settings ----------
  function apply() {
    root.style.setProperty("--accent", s.accent);
    root.dataset.mode = s.mode;
    root.dataset.bg = s.bg;
    const f = FONTS[s.font] || FONTS.system;
    $("font-link").href = f.g ? `https://fonts.googleapis.com/css2?family=${f.g}&display=swap` : "";
    root.style.setProperty("--font", f.css);
    document.querySelectorAll("#swatches button").forEach(b => b.classList.toggle("on", b.dataset.v.toLowerCase() === s.accent.toLowerCase()));
    document.querySelectorAll("#mode button").forEach(b => b.classList.toggle("on", b.dataset.v === s.mode));
    $("accent-custom").value = s.accent;
    $("font").value = s.font; $("bg").value = s.bg; $("track").value = s.track; $("volume").value = s.volume;
    const on = SiteMusic.playing;
    $("music-toggle").textContent = on ? "Pause" : "Play";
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

  function toggleMusic() {
    SiteMusic.playing ? SiteMusic.stop() : SiteMusic.play();
    set("music", SiteMusic.playing);
  }
  $("music-toggle").addEventListener("click", toggleMusic);
  $("music-btn").addEventListener("click", toggleMusic);

  $("settings-btn").addEventListener("click", () => {
    const p = $("settings"); p.hidden = !p.hidden;
    $("settings-btn").setAttribute("aria-expanded", String(!p.hidden));
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") $("settings").hidden = true; });
  $("reset").addEventListener("click", () => { SiteMusic.stop(); s = { ...DEFAULTS }; save(); SiteMusic.setTrack(s.track); SiteMusic.setVolume(s.volume); apply(); });

  // Browsers block audio until the visitor interacts, so a saved "music on" resumes on the first click anywhere.
  if (s.music) {
    const resume = () => { if (!SiteMusic.playing && s.music) { SiteMusic.play(); apply(); } };
    document.addEventListener("pointerdown", resume, { once: true });
  }
  apply();
})();
