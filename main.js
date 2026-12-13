// Shared script for every page: menu, copy email, repositories, and motion.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- Header and menu ---------- */
const header = $(".top");
const menuBtn = $(".menu-btn");
const nav = $("#nav");

function setMenu(open) {
  nav.classList.toggle("is-open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.textContent = open ? "Close" : "Menu";
}
menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); menuBtn.focus(); }
});

/* ---------- Copy email, footer year ---------- */
$$("[data-copy]").forEach((btn) => {
  const label = btn.textContent;
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.textContent = "Email copied";
    } catch {
      btn.textContent = "Copy failed, select the address instead";
    }
    setTimeout(() => { btn.textContent = label; }, 2200);
  });
});
$("#year").textContent = new Date().getFullYear();

/* ---------- Repositories (GitHub page) ---------- */
const LANG_COLORS = {
  JavaScript: "#e9c53a", TypeScript: "#3178c6", Python: "#3572a5",
  Java: "#b07219", "C++": "#f34b7d", HTML: "#e34c26", CSS: "#563d7c",
};
const repoList = $("#repos");
const repos = window.REPOS || [];

function formatMonth(iso) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}
function escapeHtml(s) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function renderRepos(filter = "all") {
  if (!repoList) return;
  const shown = repos.filter((r) => filter === "all" || r.cat === filter);
  repoList.innerHTML = shown.map((r, i) => `
    <li class="repo" style="--i:${i}">
      <h3><a href="${r.url}" target="_blank" rel="noopener">${escapeHtml(r.name)}</a></h3>
      <p>${escapeHtml(r.desc || "No description yet.")}</p>
      <div class="repo__meta">
        <span class="lang"><span class="lang__dot" style="--c:${LANG_COLORS[r.lang] || "#888"}"></span>${r.lang || "Other"}</span>
        <span>Updated ${formatMonth(r.updated)}</span>
        ${r.live ? `<a class="repo__live" href="${r.live}" target="_blank" rel="noopener">Live site</a>` : ""}
      </div>
    </li>`).join("");
  const count = $("#repoCount");
  if (count) count.textContent = `Showing ${shown.length} of ${repos.length} repositories`;
}

if (repoList) {
  renderRepos();
  $$(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      $$(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      renderRepos(chip.dataset.filter);
    });
  });
  // Cursor spotlight on repo cards
  if (finePointer) {
    repoList.addEventListener("pointermove", (e) => {
      const card = e.target.closest(".repo");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  }
}

// Language bar
const langTrack = $("#langTrack");
if (langTrack && repos.length) {
  const counts = {};
  repos.forEach((r) => { counts[r.lang] = (counts[r.lang] || 0) + 1; });
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  langTrack.innerHTML = entries.map(([lang, n], i) =>
    `<span style="--w:${(n / repos.length * 100).toFixed(2)}%;--c:${LANG_COLORS[lang] || "#888"};--i:${i}" title="${lang}: ${n}"></span>`).join("");
  $("#langLegend").innerHTML = entries.map(([lang, n]) =>
    `<li><span class="lang__dot" style="--c:${LANG_COLORS[lang] || "#888"}"></span>${lang} <b>${Math.round(n / repos.length * 100)}%</b></li>`).join("");
}

/* ---------- Motion ---------- */

// Split big titles into letters so they rise one by one.
let charIndex = 0;
$$(".hero__name .ln, .page-title .ln").forEach((line) => {
  const text = line.textContent;
  line.textContent = "";
  line.setAttribute("aria-hidden", "true");
  for (const ch of text) {
    const span = document.createElement("span");
    span.className = "ch";
    span.textContent = ch === " " ? " " : ch;
    span.style.setProperty("--i", charIndex++);
    line.append(span);
  }
});

// Split the contact heading into words.
const contactTitle = $("#contact-title");
if (contactTitle) {
  const text = contactTitle.textContent.trim();
  contactTitle.setAttribute("aria-label", text);
  contactTitle.innerHTML = text.split(/\s+/)
    .map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`)
    .join(" ");
}

// Rotating word in the hero role line.
const rotator = $(".rotator__word");
const roles = ["web apps", "data projects", "ML experiments", "tools people use"];
if (rotator && !reduceMotion) {
  let r = 0;
  setInterval(() => {
    if (document.hidden) return;
    rotator.classList.remove("is-in");
    rotator.classList.add("is-out");
    setTimeout(() => {
      r = (r + 1) % roles.length;
      rotator.textContent = roles[r];
      rotator.classList.remove("is-out");
      rotator.classList.add("is-in");
    }, 420);
  }, 2600);
}

// Count numbers up from zero.
function countUp(el) {
  const end = Number(el.dataset.count);
  const suffix = el.dataset.suffix || "";
  if (reduceMotion) { el.textContent = end + suffix; return; }
  const start = performance.now();
  const dur = 1400;
  const step = (now) => {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 4);
    el.textContent = Math.round(end * eased) + (t === 1 ? suffix : "");
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
if (!reduceMotion) $$("[data-count]").forEach((el) => { el.textContent = "0"; });

// Mark elements to reveal on scroll, with a small stagger inside each group.
const groups = [
  ".section__head > *", ".project__shot", ".project__body", ".about__text > *",
  ".skills > div", ".contact__lead", ".contact__mail", ".socials", ".stats > div",
  ".langbar", ".filters", ".repos", ".edu", ".faq details", ".next", ".more", ".page-lead", ".crumb",
];
groups.forEach((sel) => {
  $$(sel).forEach((el, i) => {
    el.setAttribute("data-r", "");
    const d = sel === ".skills > div" ? i % 3 : sel.startsWith(".project") ? i % 2 : sel === ".stats > div" ? i : Math.min(i, 4);
    el.style.setProperty("--d", d);
  });
});

const revealTargets = $$("[data-r], .timeline li, #contact-title");
// Clipped elements never count as "visible" to IntersectionObserver, so watch an
// unclipped parent (the project card) and reveal everything inside it together.
const triggers = new Map();
revealTargets.forEach((el) => {
  const trigger = el.closest(".project") || el;
  if (!triggers.has(trigger)) triggers.set(trigger, []);
  triggers.get(trigger).push(el);
});
function reveal(trigger) {
  triggers.get(trigger)?.forEach((el) => {
    el.classList.add("is-in");
    $$("[data-count]", el).forEach(countUp);
  });
  triggers.delete(trigger);
}
let io = null;
if ("IntersectionObserver" in window && !reduceMotion) {
  io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -10% 0px", threshold: 0.05 });
  triggers.forEach((_, trigger) => io.observe(trigger));
} else {
  [...triggers.keys()].forEach(reveal);
}
// Backup for fast jumps: anything already above the bottom of the screen is revealed.
function revealPassed() {
  triggers.forEach((_, trigger) => {
    if (trigger.getBoundingClientRect().top < innerHeight * 0.95) { reveal(trigger); io?.unobserve(trigger); }
  });
}

// Scroll-linked: progress bar, header border, timeline line, hero card parallax.
const progress = $(".progress");
const timeline = $(".timeline");
const heroCard = $(".hero__card");
let ticking = false;
function onFrame() {
  ticking = false;
  header.classList.toggle("is-scrolled", scrollY > 8);
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.setProperty("--p", max > 0 ? (scrollY / max).toFixed(4) : 0);
  if (reduceMotion) return;
  if (timeline) {
    const r = timeline.getBoundingClientRect();
    const t = (innerHeight * 0.75 - r.top) / r.height;
    timeline.style.setProperty("--tp", Math.min(1, Math.max(0, t)).toFixed(3));
  }
  if (triggers.size) revealPassed();
  if (heroCard && scrollY < innerHeight && innerWidth > 900) heroCard.style.translate = `0 ${(scrollY * -0.08).toFixed(1)}px`;
}
window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } }, { passive: true });
window.addEventListener("load", onFrame);
onFrame();

// Gentle 3D tilt on project screenshots, following the cursor.
if (finePointer && !reduceMotion) {
  $$(".project").forEach((card) => {
    const shot = $(".project__shot", card);
    card.addEventListener("pointermove", (e) => {
      const r = shot.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      shot.style.setProperty("--ry", `${(x * 6).toFixed(2)}deg`);
      shot.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`);
    });
    card.addEventListener("pointerleave", () => {
      shot.style.setProperty("--ry", "0deg");
      shot.style.setProperty("--rx", "0deg");
    });
  });
}
