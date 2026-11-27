/* Jephthe Studio — interactions */

// Coordonnées du studio. Numéro WhatsApp au format international, sans + ni espaces.
const WHATSAPP_NUMBER = "2250171853476";
const WHATSAPP_LABEL = "+225 01 71 85 34 76";
const CONTACT_EMAIL = "lebejeanmarc21@gmail.com";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

$("#year").textContent = new Date().getFullYear();

/* ---------- Écran d'ouverture ---------- */
document.body.classList.add("is-loading");
window.addEventListener("load", () => {
  setTimeout(() => {
    $("#loader").classList.add("is-done");
    document.body.classList.remove("is-loading");
    document.body.classList.add("is-ready");
  }, reduceMotion ? 0 : 1300);
});

/* ---------- Curseur + boutons magnétiques ---------- */
const cursor = $("#cursor");
if (window.matchMedia("(hover: hover)").matches && !reduceMotion) {
  let x = 0, y = 0, cx = 0, cy = 0;
  window.addEventListener("mousemove", (e) => { x = e.clientX; y = e.clientY; cursor.classList.add("is-visible"); });
  (function follow() {
    cx += (x - cx) * 0.18; cy += (y - cy) * 0.18;
    cursor.style.transform = `translate(${cx}px, ${cy}px)`;
    requestAnimationFrame(follow);
  })();
  document.addEventListener("mouseover", (e) => {
    cursor.classList.toggle("is-hover", !!e.target.closest("a, button, .card, .chip, summary"));
  });

  $$(".magnetic").forEach((btn) => {
    btn.addEventListener("mousemove", (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
    });
    btn.addEventListener("mouseleave", () => { btn.style.transform = ""; });
  });
}

// Contour en dégradé des vignettes
$$(".card").forEach((card) => card.insertAdjacentHTML("beforeend", '<span class="card__ring" aria-hidden="true"></span>'));

// « N'Welly<br />Splash » → la 2e ligne en italique dégradé
const styleTitle = (html) => html.replace(/<br\s*\/?>(.*)$/, '<br /><em class="serif grad-text">$1</em>');
const plainTitle = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
$("#waText").textContent = WHATSAPP_LABEL;
$("#mailText").textContent = CONTACT_EMAIL;

/* ---------- Petit message de confirmation ---------- */
const toast = $("#toast");
let toastTimer;
function showToast(text) {
  toast.textContent = text;
  toast.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-on"), 1800);
}

/* ---------- Son de la vidéo d'accueil ---------- */
const heroVideo = $("#heroVideo");
const soundBtn = $("#soundBtn");
soundBtn.addEventListener("click", () => {
  heroVideo.muted = !heroVideo.muted;
  if (!heroVideo.muted) heroVideo.play().catch(() => {});
  soundBtn.setAttribute("aria-pressed", String(!heroVideo.muted));
  soundBtn.setAttribute("aria-label", heroVideo.muted ? "Activer le son" : "Couper le son");
});

/* ---------- Navigation : onglet actif selon la section visible ---------- */
const navLinks = $$("[data-nav]");
const navIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const id = e.target.dataset.section;
    navLinks.forEach((a) => a.classList.toggle("is-active", a.dataset.nav === id));
  });
}, { rootMargin: "-45% 0px -50% 0px" });
$$("[data-section]").forEach((s) => navIO.observe(s));

/* ---------- Rangées : barre de progression + vidéos au survol ---------- */
$$("[data-row]").forEach((row) => {
  const bar = row.nextElementSibling?.querySelector("span");
  const update = () => {
    if (!bar) return;
    const max = row.scrollWidth - row.clientWidth;
    const visible = row.clientWidth / row.scrollWidth;
    bar.style.width = `${Math.max(visible, 0.12) * 100}%`;
    const k = max > 0 ? row.scrollLeft / max : 0;
    bar.style.transform = `translateX(${k * (1 / Math.max(visible, 0.12) - 1) * 100}%)`;
  };
  row.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
});

$$(".card video").forEach((v) => {
  const card = v.closest(".card");
  card.addEventListener("mouseenter", () => { if (!reduceMotion) v.play().catch(() => {}); });
  card.addEventListener("mouseleave", () => { v.pause(); });
  card.addEventListener("focus", () => { if (!reduceMotion) v.play().catch(() => {}); });
  card.addEventListener("blur", () => v.pause());
});

/* ---------- Visionneuse ---------- */
const viewer = $("#viewer"), viewerMedia = $("#viewerMedia"), viewerTitle = $("#viewerTitle");
let lastFocus = null;
function openViewer(type, src, title, poster) {
  lastFocus = document.activeElement;
  viewerMedia.innerHTML = type === "video"
    ? `<video src="${src}" ${poster ? `poster="${poster}"` : ""} controls autoplay playsinline></video>`
    : `<img src="${src}" alt="${title}" />`;
  viewerTitle.textContent = title;
  viewer.hidden = false;
  document.body.style.overflow = "hidden";
  heroVideo.pause();
  $("#viewerClose").focus();
}
function closeViewer() {
  viewer.hidden = true;
  viewerMedia.innerHTML = "";
  document.body.style.overflow = "";
  if (!reduceMotion) heroVideo.play().catch(() => {});
  lastFocus?.focus();
}
$("#viewerClose").addEventListener("click", closeViewer);
viewer.addEventListener("click", (e) => { if (e.target === viewer) closeViewer(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !viewer.hidden) closeViewer(); });

/* ---------- Films IA : le film cliqué se lit en grand dans l'accueil ---------- */
const filmCards = $$(".card--film");
function playFilm(card) {
  filmCards.forEach((c) => c.classList.toggle("is-playing", c === card));
  $("#nowPlaying").textContent = `En lecture : ${card.dataset.title}`;
  heroVideo.poster = card.dataset.poster;
  heroVideo.style.objectPosition = card.dataset.pos || "50% 50%";
  heroVideo.src = card.dataset.video;
  heroVideo.currentTime = 0;
  heroVideo.play().catch(() => {});
  const hero = $(".hero");
  hero.classList.remove("is-switching");
  void hero.offsetWidth;
  hero.classList.add("is-switching");
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
}
filmCards.forEach((card) => card.addEventListener("click", () => playFilm(card)));

/* ---------- Images : la vignette cliquée s'affiche en grand ---------- */
const images = [
  { src: "assets/splash-cocktail.jpg", alt: "Canette N'Welly sous une explosion de jus", title: "N'Welly<br />Splash", desc: "Packshot boisson : explosion de jus et de mousse, gouttes figées, lumière studio." },
  { src: "assets/frozen-can.jpg", alt: "Canette givrée dans la neige", title: "N'Welly<br />Frozen", desc: "Givre épais, glaçons cristallins et vapeur froide : la fraîcheur rendue visible." },
  { src: "assets/smoke-can.jpg", alt: "Canette dans la glace pilée et la fumée", title: "Ice<br />Smoke", desc: "Macro dans la glace pilée, gouttes de condensation et fumée enveloppante." },
  { src: "assets/pour.jpg", alt: "Jus versé dans un verre de glaçons", title: "N'Welly<br />Pour", desc: "Image lifestyle : le jus versé, les éclaboussures figées, un bokeh doré." },
  { src: "assets/burger-cola.jpg", alt: "Burger grillé et bouteille givrée", title: "Street<br />Food", desc: "Food design : burger grillé fumant et boisson givrée sur un comptoir de rue." },
];
const galImage = $("#galImage");
const imageCards = $$(".card--image");
let current = 0;

function showImage(i, scroll) {
  current = (i + images.length) % images.length;
  const it = images[current];
  galImage.src = it.src;
  galImage.alt = it.alt;
  galImage.classList.remove("is-new");
  void galImage.offsetWidth;
  galImage.classList.add("is-new");
  $("#galCount").textContent = `${current + 1} / ${images.length}`;
  imageCards.forEach((c, j) => c.classList.toggle("is-current", j === current));
  if (scroll) $(".gallery__stage").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
}
imageCards.forEach((card) => card.addEventListener("click", () => showImage(+card.dataset.index, true)));
$("#galPrev").addEventListener("click", () => showImage(current - 1));
$("#galNext").addEventListener("click", () => showImage(current + 1));
const openCurrent = () => openViewer("image", images[current].src, plainTitle(images[current].title));
$("#galOpen").addEventListener("click", openCurrent);
$("#galFrame").addEventListener("click", openCurrent);

/* ---------- Boutons qui pré-remplissent le devis ---------- */
function preselect(need, text) {
  setNeed(need);
  if (text) $("#quoteForm").projet.value = text;
}
$("#galSimilar").addEventListener("click", () => {
  preselect("images", `Je voudrais un projet dans l'esprit de « ${plainTitle(images[current].title)} ».`);
});
$("#socialCta").addEventListener("click", () => preselect("social"));

/* ---------- Devis ---------- */
$$('.chips:not([data-name="besoin"])').forEach((group) => {
  const multi = group.hasAttribute("data-multi");
  $$(".chip", group).forEach((chip) => chip.addEventListener("click", () => {
    if (multi) { chip.classList.toggle("is-on"); return; }
    $$(".chip", group).forEach((c) => c.classList.toggle("is-on", c === chip));
  }));
});

const form = $("#quoteForm");

// Un seul besoin à la fois : il affiche ses propres questions
const projectHints = {
  video: "Votre produit, le message à faire passer, l'ambiance, des références que vous aimez…",
  images: "Ce que les images doivent montrer, l'ambiance, les couleurs, des exemples que vous aimez…",
  social: "Votre activité, vos objectifs (notoriété, ventes, abonnés…), vos comptes actuels…",
  packshot: "Votre produit, la mise en scène souhaitée, le style de votre marque…",
  formation: "Ce que vous voulez savoir faire après la formation, vos outils actuels…",
  autre: "Décrivez librement votre besoin, nous revenons vers vous avec une proposition…",
};
const needChips = $$('[data-name="besoin"] .chip');
function setNeed(need) {
  needChips.forEach((c) => {
    const on = c.dataset.need === need;
    c.classList.toggle("is-on", on);
    c.setAttribute("aria-checked", String(on));
    c.setAttribute("role", "radio");
  });
  $$(".need").forEach((block) => { block.hidden = block.dataset.for !== need; });
  form.projet.placeholder = projectHints[need];
}
needChips.forEach((c) => c.addEventListener("click", () => setNeed(c.dataset.need)));
setNeed("video");

// Réponses du bloc affiché, dans l'ordre du formulaire
function needAnswers() {
  const block = $(`.need[data-for="${$('[data-name="besoin"] .chip.is-on').dataset.need}"]`);
  if (!block) return [];
  return $$(".chips, select", block).map((el) => el.matches("select")
    ? `${el.dataset.label} : ${el.value}`
    : `${el.dataset.name} : ${$$(".chip.is-on", el).map((c) => c.textContent).join(", ") || "—"}`);
}

function buildMessage() {
  const projet = form.projet.value.trim();
  return [
    "Bonjour Jephthe Studio, je souhaite un devis.",
    "",
    `Nom : ${form.nom.value.trim() || "—"}`,
    `Contact : ${form.tel.value.trim() || "—"}`,
    `Besoin : ${$('[data-name="besoin"] .chip.is-on').textContent}`,
    ...needAnswers(),
    ...(projet ? ["", `Projet : ${projet}`] : []),
  ].join("\n");
}

function prepareMessage() {
  const msg = buildMessage();
  $("#readyMsg").textContent = msg;
  // wa.me ouvre la conversation WhatsApp du studio avec le message déjà écrit
  $("#sendWa").href = WHATSAPP_NUMBER
    ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`
    : `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Demande de devis")}&body=${encodeURIComponent(msg)}`;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  prepareMessage();
  $("#ready").hidden = false;
  $("#ready").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
});

// Si le client modifie le formulaire après coup, le message prêt se met à jour
const refreshReady = () => { if (!$("#ready").hidden) prepareMessage(); };
form.addEventListener("input", refreshReady);
form.addEventListener("change", refreshReady);
form.addEventListener("click", (e) => { if (e.target.closest(".chip")) refreshReady(); });

/* ---------- Boutons « Copier » ---------- */
async function copy(text) {
  try { await navigator.clipboard.writeText(text); showToast("Copié"); }
  catch { showToast("Copie impossible"); }
}
$$("[data-copy-text]").forEach((b) => b.addEventListener("click", () => copy($("#" + b.dataset.copyText).textContent)));
$$("[data-copy-target]").forEach((b) => b.addEventListener("click", () => copy($("#" + b.dataset.copyTarget).textContent)));

/* ---------- Apparition au scroll ---------- */
if (!reduceMotion) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  $$(".gallery__text, .gallery__media, .social__head, .pillar, .social__cta, .references .display, .logo, .quote__form, .quote__contact, .faq, .finale > *").forEach((el) => {
    el.classList.add("js-reveal");
    io.observe(el);
  });
}
