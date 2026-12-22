const main = document.querySelector('#tresc');
const pin = document.querySelector('.hero-pin');
const screen = document.querySelector('#hero-screen');
const video = document.querySelector('#hero-video');
const videoToggle = document.querySelector('.hero-toggle');
const experience = document.querySelector('#uslugi');
const experienceInner = experience.querySelector('.experience-inner');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let visible = false;
let covered = false;
let wantsPlayback = !reducedMotion.matches;
let coverUpdate = 0;

const startup = document.querySelector('.studio-loader');
const modelMount = document.querySelector('#car-scene');
const bootTimeout = window.setTimeout(endStartup, 8500);

function endStartup() {
  clearTimeout(bootTimeout);
  document.documentElement.classList.remove('studio-booting');
}

function updateStartup() {
  const mediaReady =
    reducedMotion.matches || video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA || !!video.error;
  const modelReady = modelMount.hasAttribute('data-initialized');
  startup.style.setProperty('--startup-progress', 0.14 + (mediaReady ? 0.43 : 0) + (modelReady ? 0.43 : 0));
  if (mediaReady && modelReady) endStartup();
}

modelMount.addEventListener('studio:initialized', updateStartup, { once: true });
video.addEventListener('loadeddata', updateStartup, { once: true });
video.addEventListener('error', updateStartup, { once: true });
if (!reducedMotion.matches) {
  video.preload = 'auto';
  video.src = video.dataset.src;
}
updateStartup();

function syncPlayback() {
  if (!wantsPlayback || !visible || covered || document.hidden) {
    video.pause();
    return;
  }
  video.src ||= video.dataset.src;
  if (video.paused) video.play().catch(() => {});
}

function updateToggle() {
  videoToggle.setAttribute('aria-label', video.paused ? 'Odtwórz film w tle' : 'Wstrzymaj film w tle');
  videoToggle.classList.toggle('is-playing', !video.paused);
}

videoToggle.hidden = false;
videoToggle.addEventListener('click', () => {
  wantsPlayback = video.paused;
  syncPlayback();
});
video.addEventListener('playing', () => {
  screen.classList.add('is-playing');
  updateToggle();
});
video.addEventListener('pause', updateToggle);
video.addEventListener('error', () => {
  screen.classList.remove('is-playing');
  videoToggle.hidden = true;
});

function renderCover() {
  coverUpdate = 0;
  const animate = !reducedMotion.matches;
  main.classList.toggle('has-scroll-cover', animate);

  const { bottom, height, width } = pin.getBoundingClientRect();
  const distance = experience.getBoundingClientRect().top - bottom;
  const progress = animate ? Math.max(0, Math.min(1, -distance / height)) : 0;
  const remaining = 1 - progress;
  const inset = Math.min(115, width * 0.1) * remaining ** 2;
  const slope = Math.min(120, height * 0.16) * Math.sin(Math.PI * progress);
  const edge = Math.min(5, 18 * Math.sin(Math.PI * progress));
  experience.style.setProperty('--cover-inset', inset.toFixed(2) + 'px');
  experience.style.setProperty('--cover-slope', (slope * 0.45).toFixed(2) + 'px');
  experience.style.setProperty('--cover-depth', slope.toFixed(2) + 'px');
  experience.style.setProperty('--cover-edge', edge.toFixed(2) + 'px');
  experienceInner.style.setProperty('--experience-rise', (40 * remaining ** 2).toFixed(2) + 'px');
  screen.style.setProperty('--poster-scale', String(1 + 0.26 * (1 - remaining ** 2)));
  pin.style.setProperty('--film-dim', String(0.74 * progress));
  pin.style.setProperty('--film-copy', String(Math.max(0, 1 - progress * 3.2)));
  pin.style.setProperty('--film-lift', (progress * -88).toFixed(2) + 'px');

  const nextCovered = progress >= 0.98;
  if (covered !== nextCovered) {
    covered = nextCovered;
    syncPlayback();
  }
}

function scheduleCover() {
  if (!coverUpdate) coverUpdate = requestAnimationFrame(renderCover);
}
window.addEventListener('scroll', scheduleCover, { passive: true });
window.addEventListener('resize', scheduleCover);
reducedMotion.addEventListener('change', () => {
  wantsPlayback = !reducedMotion.matches;
  updateStartup();
  renderCover();
  syncPlayback();
});
document.addEventListener('visibilitychange', syncPlayback);

const observer = new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncPlayback();
});
observer.observe(screen);
renderCover();

const projectDialog = document.querySelector('#project-dialog');
const projectImage = projectDialog.querySelector('img');
const projectLabel = projectDialog.querySelector('.project-label');

document.querySelectorAll('[data-project]').forEach((project) => {
  project.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    projectImage.src = project.href;
    projectImage.alt = project.querySelector('img').alt;
    projectLabel.textContent = project.querySelector('strong').textContent;
    projectDialog.showModal();
  });
});

if (!reducedMotion.matches && CSS.supports('mask-image', 'linear-gradient(#000,#000)')) {
  const photoObserver = new IntersectionObserver(
    (entries) => {
      for (const { target, intersectionRatio } of entries) {
        if (intersectionRatio < 0.16) continue;
        photoObserver.unobserve(target);
        target
          .querySelector('img')
          .decode()
          .then(
            () => target.classList.replace('is-awaiting-reveal', 'is-revealing'),
            () => target.classList.remove('is-awaiting-reveal'),
          );
      }
    },
    { threshold: 0.16 },
  );

  for (const frame of document.querySelectorAll('.work-image')) {
    frame.classList.add('is-awaiting-reveal');
    photoObserver.observe(frame);
  }
}
