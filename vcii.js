const menuButton = document.querySelector('.menu-button');
const navLinks = document.querySelector('.nav-links');
const siteHead = document.querySelector('.site-head');

const syncNavDepth = () => siteHead?.classList.toggle('scrolled', window.scrollY > 24);
syncNavDepth();
window.addEventListener('scroll', syncNavDepth, { passive: true });

if (menuButton && navLinks) {
  menuButton.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    menuButton.setAttribute('aria-expanded', String(open));
  });

  navLinks.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      document.body.classList.remove('menu-open');
      menuButton.setAttribute('aria-expanded', 'false');
    }
  });
}

// Scroll reveal, kept in page order: when a block reveals, every block above it reveals too (fast scrolls and
// anchor jumps used to leave earlier blocks blank or fade them in after later ones). Blocks revealing together
// stagger 70 ms apart. The margin starts the fade just before a block enters the viewport, so it never arrives late.
const reveals = [...document.querySelectorAll('.reveal')];
const showUpTo = (index) => {
  let n = 0;
  for (let i = 0; i <= index; i += 1) {
    const node = reveals[i];
    if (node.classList.contains('in')) continue;
    node.style.transitionDelay = `${Math.min(n, 4) * 70}ms`;
    node.classList.add('in');
    revealObserver.unobserve(node);
    n += 1;
  }
};
const revealObserver = new IntersectionObserver((entries) => {
  const hit = entries.filter((e) => e.isIntersecting).map((e) => reveals.indexOf(e.target));
  if (hit.length) showUpTo(Math.max(...hit));
}, { threshold: 0, rootMargin: '0px 0px 12% 0px' });
reveals.forEach((node) => revealObserver.observe(node));
// Anything already scrolled past on load (anchor links, restored scroll) shows at once.
const firstBelow = reveals.findIndex((n) => n.getBoundingClientRect().top > window.innerHeight);
if (firstBelow > 0) showUpTo(firstBelow - 1);
else if (firstBelow === -1 && reveals.length) showUpTo(reveals.length - 1);

const interestLinks = document.querySelectorAll('[data-interest]');
const interestSelect = document.querySelector('#interest');
interestLinks.forEach((link) => link.addEventListener('click', () => {
  if (interestSelect) interestSelect.value = link.dataset.interest;
}));

const inquiryForm = document.querySelector('#inquiry-form');
if (inquiryForm) {
  inquiryForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const f = new FormData(inquiryForm);
    const interestLabel = inquiryForm.querySelector('#interest')?.selectedOptions[0]?.textContent || f.get('interest');
    const subject = `VCII inquiry: ${interestLabel} from ${f.get('name')}`;
    const body = [
      `Name: ${f.get('name')}`,
      `Email: ${f.get('email')}`,
      `Institution or affiliation: ${f.get('affiliation') || '-'}`,
      `Area of interest: ${interestLabel}`,
      '',
      f.get('message'),
    ].join('\n');
    window.location.href = `mailto:${inquiryForm.dataset.mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const success = inquiryForm.querySelector('.form-success');
    success?.classList.add('show');
    success?.focus();
  });
}

// Dropdowns: hover opens on desktop; click/tap toggles everywhere; Escape and outside click close.
const navTops = document.querySelectorAll('.nav-top');
const closeAll = (except) => navTops.forEach((b) => { if (b !== except) { b.closest('.has-sub').classList.remove('open'); b.setAttribute('aria-expanded', 'false'); } });
navTops.forEach((btn) => btn.addEventListener('click', (event) => {
  event.stopPropagation();
  closeAll(btn);
  const open = btn.closest('.has-sub').classList.toggle('open');
  btn.setAttribute('aria-expanded', String(open));
}));
document.addEventListener('click', () => closeAll());
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });


// Research: care-stage tabs (WAI-ARIA tabs pattern). Click or arrow keys switch stages. While the section is on
// screen, the active tab's bar fills over 5 s and then the next stage opens; hover or keyboard focus pauses it,
// and reduced-motion users get no autoplay.
const careTabs = document.querySelector('.care-tabs');
if (careTabs) {
  const tabs = [...careTabs.querySelectorAll('[role="tab"]')];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      panel.classList.toggle('is-active', on);
      panel.inert = !on;
    });
    if (focus) tab.focus();
    // keep the active tab visible in the scrolling strip on phones, without moving the page
    const list = tab.parentElement;
    if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: tab.offsetLeft - 24, behavior: reduce.matches ? 'auto' : 'smooth' });
  };
  const next = () => select(tabs[(tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true') + 1) % tabs.length], false);

  tabs.forEach((tab) => tab.addEventListener('click', () => select(tab, false)));
  careTabs.querySelector('[role="tablist"]').addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    select(tabs[(to + tabs.length) % tabs.length], true);
  });

  // Autoplay is driven by the CSS bar animation: when it ends, advance. Pausing = pausing the animation.
  const pause = { hover: false, focus: false, offscreen: true, hidden: document.hidden };
  const sync = () => careTabs.classList.toggle('paused', Object.values(pause).some(Boolean));
  const setAutoplay = () => careTabs.classList.toggle('autoplay', !reduce.matches);
  setAutoplay();
  reduce.addEventListener('change', setAutoplay);
  sync();
  careTabs.addEventListener('animationend', (e) => {
    if (e.animationName === 'care-fill' && careTabs.classList.contains('autoplay')) next();
  });
  careTabs.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { pause.hover = true; sync(); } });
  careTabs.addEventListener('pointerleave', () => { pause.hover = false; sync(); });
  careTabs.addEventListener('focusin', () => { pause.focus = true; sync(); });
  careTabs.addEventListener('focusout', (e) => { if (!careTabs.contains(e.relatedTarget)) { pause.focus = false; sync(); } });
  document.addEventListener('visibilitychange', () => { pause.hidden = document.hidden; sync(); });
  new IntersectionObserver(([entry]) => { pause.offscreen = !entry.isIntersecting; sync(); }, { threshold: 0.35 }).observe(careTabs);
}
