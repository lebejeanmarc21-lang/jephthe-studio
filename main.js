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

$$(".card[data-src]").forEach((card) => card.addEventListener("click", () => {
  openViewer(card.dataset.media, card.dataset.src, card.dataset.title);
}));

/* ---------- Vitrines (films et images) ---------- */
$$("[data-showcase]").forEach((sc) => {
  const items = JSON.parse($("[data-sc-items]", sc).textContent);
  const frame = $("[data-sc-frame]", sc);
  const title = $("[data-sc-title]", sc);
  const desc = $("[data-sc-desc]", sc);
  const count = $("[data-sc-count]", sc);
  let i = 0;

  const render = () => {
    const it = items[i];
    frame.innerHTML = it.type === "video"
      ? `<video src="${it.src}" poster="${it.poster || ""}" muted loop playsinline ${reduceMotion ? "" : "autoplay"}></video>`
      : `<img src="${it.src}" alt="${it.alt || ""}" />`;
    title.innerHTML = styleTitle(it.title);
    desc.textContent = it.desc;
    count.textContent = `${i + 1} / ${items.length}`;
  };
  $("[data-sc-prev]", sc).addEventListener("click", () => { i = (i - 1 + items.length) % items.length; render(); });
  $("[data-sc-next]", sc).addEventListener("click", () => { i = (i + 1) % items.length; render(); });
  $("[data-sc-open]", sc).addEventListener("click", () => {
    const it = items[i];
    openViewer(it.type, it.src, plainTitle(it.title), it.poster);
  });
  // « Un projet similaire » pré-remplit le formulaire
  $("[data-similar]", sc).addEventListener("click", () => {
    const it = items[i];
    const projet = $("#quoteForm").projet;
    projet.value = `Je voudrais un projet dans l'esprit de « ${plainTitle(it.title)} ».`;
    const want = it.type === "video" ? "Vidéo IA" : "Images IA";
    $$('[data-name="besoin"] .chip').forEach((c) => c.classList.toggle("is-on", c.textContent === want));
  });

  // Les vidéos de la vitrine ne tournent que lorsqu'elle est visible
  new IntersectionObserver(([e]) => {
    const v = $("video", frame);
    if (!v) return;
    if (e.isIntersecting && !reduceMotion) v.play().catch(() => {}); else v.pause();
  }, { threshold: 0.3 }).observe(frame);

  render();
});

/* ---------- Devis ---------- */
$$(".chips").forEach((group) => {
  const multi = group.hasAttribute("data-multi");
  $$(".chip", group).forEach((chip) => chip.addEventListener("click", () => {
    if (multi) { chip.classList.toggle("is-on"); return; }
    $$(".chip", group).forEach((c) => c.classList.toggle("is-on", c === chip));
  }));
});

const form = $("#quoteForm");
const picked = (name) => $$(`[data-name="${name}"] .chip.is-on`).map((c) => c.textContent).join(", ") || "—";

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const msg = [
    "Bonjour Jephthe Studio,",
    "",
    `Nom / entreprise : ${form.nom.value.trim() || "—"}`,
    `Contact : ${form.tel.value.trim() || "—"}`,
    `Besoin : ${picked("besoin")}`,
    `Format : ${picked("format")}`,
    `Durée : ${form.duree.value}`,
    `Délai : ${form.delai.value}`,
    `Diffusion : ${form.diffusion.value}`,
    "",
    `Projet : ${form.projet.value.trim() || "—"}`,
  ].join("\n");
  $("#readyMsg").textContent = msg;
  $("#sendWa").href = WHATSAPP_NUMBER
    ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`
    : `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Demande de devis")}&body=${encodeURIComponent(msg)}`;
  $("#ready").hidden = false;
  $("#ready").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
});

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
  $$(".showcase__text, .showcase__media, .services .row, .quote__form, .quote__contact, .faq, .banner, .finale > *").forEach((el) => {
    el.classList.add("js-reveal");
    io.observe(el);
  });
}
