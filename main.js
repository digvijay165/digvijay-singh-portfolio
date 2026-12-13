// Small enhancements: mobile menu, header border on scroll, copy email, footer year.
const header = document.querySelector(".top");
const menuBtn = document.querySelector(".menu-btn");
const nav = document.getElementById("nav");

function setMenu(open) {
  nav.classList.toggle("is-open", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.textContent = open ? "Close" : "Menu";
}

menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
nav.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("is-open")) { setMenu(false); menuBtn.focus(); }
});

const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

document.querySelectorAll("[data-copy]").forEach((btn) => {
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

document.getElementById("year").textContent = new Date().getFullYear();

/* ---------- Motion ---------- */
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Split the hero name into letters so they can rise one by one.
let charIndex = 0;
document.querySelectorAll(".hero__name .ln").forEach((line) => {
  const text = line.textContent;
  line.textContent = "";
  line.setAttribute("aria-hidden", "true");
  for (const ch of text) {
    const span = document.createElement("span");
    span.className = "ch";
    span.textContent = ch;
    span.style.setProperty("--i", charIndex++);
    line.append(span);
  }
});

// Split the contact heading into words.
const contactTitle = document.getElementById("contact-title");
if (contactTitle) {
  const words = contactTitle.textContent.trim().split(/\s+/);
  contactTitle.setAttribute("aria-label", contactTitle.textContent.trim());
  contactTitle.innerHTML = words
    .map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`)
    .join(" ");
}

// Rotating word in the hero role line.
const rotator = document.querySelector(".rotator__word");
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

// Mark elements to reveal on scroll, with a small stagger inside each group.
const groups = [
  [".section__head > *"],
  [".project__shot", ".project__body"],
  [".small-head", ".minor li"],
  [".about__text > *"],
  [".skills > div"],
  [".contact__lead", ".contact__mail", ".socials"],
];
groups.forEach((selectors) => {
  selectors.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el, i) => {
      el.setAttribute("data-r", "");
      el.style.setProperty("--d", sel === ".skills > div" ? i % 3 : sel.includes("project") ? i % 2 : i);
    });
  });
});

const revealTargets = document.querySelectorAll("[data-r], .timeline li, #contact-title");
// Clipped elements never count as "visible" to IntersectionObserver, so watch an
// unclipped parent (the project card) and reveal everything inside it together.
const triggers = new Map();
revealTargets.forEach((el) => {
  const trigger = el.closest(".project") || el;
  if (!triggers.has(trigger)) triggers.set(trigger, []);
  triggers.get(trigger).push(el);
});
function reveal(trigger) {
  triggers.get(trigger)?.forEach((el) => el.classList.add("is-in"));
  triggers.delete(trigger);
}
let io = null;
if ("IntersectionObserver" in window && !reduceMotion) {
  io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.08 });
  triggers.forEach((_, trigger) => io.observe(trigger));
} else {
  [...triggers.keys()].forEach(reveal);
}
// Backup for fast jumps (nav links, Page Down): anything already above the
// bottom of the screen is revealed, so nothing is ever left hidden.
function revealPassed() {
  triggers.forEach((_, trigger) => {
    if (trigger.getBoundingClientRect().top < innerHeight * 0.95) { reveal(trigger); io?.unobserve(trigger); }
  });
}

// Scroll-linked: progress bar, timeline line, gentle parallax on the hero card.
const progress = document.querySelector(".progress");
const timeline = document.querySelector(".timeline");
const heroCard = document.querySelector(".hero__card");
let ticking = false;
function onFrame() {
  ticking = false;
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.setProperty("--p", max > 0 ? (scrollY / max).toFixed(4) : 0);
  if (timeline) {
    const r = timeline.getBoundingClientRect();
    const t = (innerHeight * 0.75 - r.top) / r.height;
    timeline.style.setProperty("--tp", Math.min(1, Math.max(0, t)).toFixed(3));
  }
  if (triggers.size) revealPassed();
  if (heroCard && scrollY < innerHeight && innerWidth > 900) heroCard.style.translate = `0 ${(scrollY * -0.08).toFixed(1)}px`;
}
if (!reduceMotion) {
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } }, { passive: true });
  onFrame();
}

// Highlight the section in view in the nav.
const navLinks = [...document.querySelectorAll('.nav a[href^="#"]')];
const sections = navLinks.map((a) => document.querySelector(a.getAttribute("href")));
if ("IntersectionObserver" in window) {
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => a.toggleAttribute("aria-current", a.getAttribute("href") === `#${e.target.id}`));
      navLinks.forEach((a) => { if (a.hasAttribute("aria-current")) a.setAttribute("aria-current", "true"); });
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach((s) => s && spy.observe(s));
}
