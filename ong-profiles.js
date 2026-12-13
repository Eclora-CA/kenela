const photoDialog = document.querySelector('dialog');
document.addEventListener('click', event => {
  const link = event.target.closest('.demo-media a, .archives-photos a');
  if (!link || typeof photoDialog.showModal !== 'function') return;
  event.preventDefault();
  const photo = link.querySelector('img');
  const enlarged = photoDialog.querySelector('img');
  enlarged.src = photo.src;
  enlarged.alt = photo.alt;
  photoDialog.showModal();
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const archives = document.querySelector('.archives-strip');
const photos = archives.querySelector('.archives-photos');
const copy = photos.cloneNode(true);
copy.setAttribute('aria-hidden', 'true');
for (const link of copy.querySelectorAll('a')) link.tabIndex = -1;
archives.append(copy);

const archiveSlider = archives.closest('.archives-slider');
const canHover = matchMedia('(hover: hover)');
let manualUntil = 0;
let animation;
let lastFrame;
let distance = 0;

function scrollPhotos(now) {
  const elapsed = Math.min(now - (lastFrame ?? now), 40);
  lastFrame = now;
  if (now >= manualUntil && !photoDialog.open &&
      !archives.matches(':focus-within, :active') &&
      !archiveSlider.querySelector('button:focus-visible') &&
      !(canHover.matches && archiveSlider.matches(':hover'))) {
    distance += elapsed * 0.035;
    const pixels = Math.floor(distance);
    if (pixels > 0) {
      archives.scrollLeft = (archives.scrollLeft + pixels) % copy.offsetLeft;
      distance -= pixels;
    }
  }
  animation = requestAnimationFrame(scrollPhotos);
}

function updatePhotoPlayback() {
  cancelAnimationFrame(animation);
  lastFrame = undefined;
  copy.hidden = reducedMotion.matches;
  if (!reducedMotion.matches) animation = requestAnimationFrame(scrollPhotos);
}

for (const button of archiveSlider.querySelectorAll('[data-archive-step]')) {
  button.addEventListener('click', () => {
    manualUntil = performance.now() + 650;
    const step = photos.children[1].offsetLeft - photos.children[0].offsetLeft;
    const current = archives.scrollLeft / step;
    const forward = Number(button.dataset.archiveStep) > 0;
    const index = forward ? Math.floor(current + .01) + 1 : Math.ceil(current - .01) - 1;

    if (!reducedMotion.matches && index < 0) {
      archives.scrollLeft = copy.offsetLeft - step;
      return;
    }
    archives.scrollTo({ left: Math.max(0, index * step), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  });
}
archiveSlider.classList.add('archives-ready');
reducedMotion.addEventListener('change', updatePhotoPlayback);
updatePhotoPlayback();

for (const carousel of document.querySelectorAll('.carousel')) {
  const frames = [...carousel.querySelectorAll('figure')];
  if (frames.length < 2) continue;

  let index = 0;
  let timer;

  function showFrame() {
    frames.forEach((frame, i) => {
      frame.classList.toggle('is-current', i === index);
      frame.inert = i !== index;
    });
  }

  function move(step) {
    index = (index + step + frames.length) % frames.length;
    showFrame();
  }

  function restart() {
    clearInterval(timer);
    if (reducedMotion.matches) return;
    timer = setInterval(() => {
      if (document.hidden || photoDialog.open || carousel.querySelector('figure:focus-within')) return;
      move(1);
    }, 3200);
  }

  for (const button of carousel.querySelectorAll('[data-step]')) {
    button.addEventListener('click', () => {
      move(Number(button.dataset.step));
      restart();
    });
  }
  showFrame();
  carousel.classList.add('carousel-ready');
  restart();
  reducedMotion.addEventListener('change', restart);
}

const demeurePlayer = document.querySelector('#demeure-player');
const visitVideo = demeurePlayer.querySelector('video');
const previousVideo = demeurePlayer.querySelector('.photo-prev');
const nextVideo = demeurePlayer.querySelector('.photo-next');
const visitClips = [
  { src: visitVideo.getAttribute('src'), poster: visitVideo.getAttribute('poster'), label: visitVideo.getAttribute('aria-label') },
  { src: './demeure/visite-2.mp4', poster: './demeure/visite-2.jpg', label: 'Deuxième vidéo de la visite à Demeure d’Amour' },
];
let visitIndex = 0;

function playVisitVideo(video) {
  const source = video.src;
  video.play().catch(error => {
    if (error.name !== 'NotAllowedError' || video.muted || video.src !== source) return;
    const bounds = video.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= innerHeight) return;
    video.muted = true;
    video.play().catch(() => { /* Native controls remain available. */ });
  });
}

function selectVisitClip(index) {
  visitIndex = index;
  const clip = visitClips[index];
  visitVideo.poster = clip.poster;
  visitVideo.setAttribute('aria-label', clip.label);
  demeurePlayer.style.setProperty('--video-backdrop', 'url("' + clip.poster + '")');
  visitVideo.src = clip.src;
  playVisitVideo(visitVideo);
}

previousVideo.hidden = nextVideo.hidden = false;
previousVideo.addEventListener('click', () => selectVisitClip((visitIndex + visitClips.length - 1) % visitClips.length));
nextVideo.addEventListener('click', () => selectVisitClip((visitIndex + 1) % visitClips.length));
visitVideo.addEventListener('ended', () => {
  if (visitIndex + 1 < visitClips.length) selectVisitClip(visitIndex + 1);
});

function observeVisitPlayback(video) {
  if (!('IntersectionObserver' in window)) return;
  let shouldAutoplay = true;

  const visitObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || entry.intersectionRatio < 0.25) {
      if (!video.paused && !video.ended && !document.fullscreenElement) {
        shouldAutoplay = true;
        video.pause();
      }
      return;
    }

    if (shouldAutoplay && !reducedMotion.matches && video.paused && !video.ended) {
      playVisitVideo(video);
    }
    shouldAutoplay = false;
  }, { threshold: 0.25 });
  visitObserver.observe(video);
}

for (const video of document.querySelectorAll('.visit-video-frame video')) {
  const soundButton = document.createElement('button');
  soundButton.type = 'button';
  soundButton.className = 'visit-sound-button';
  soundButton.textContent = 'Activer le son';
  soundButton.hidden = !video.muted;
  video.after(soundButton);
  video.addEventListener('volumechange', () => {
    soundButton.hidden = !video.muted;
  });
  soundButton.addEventListener('click', () => {
    video.muted = false;
    video.play().catch(() => { /* Native controls remain available. */ });
  });
  observeVisitPlayback(video);
}
