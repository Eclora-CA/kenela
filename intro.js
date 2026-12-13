const film = document.querySelector('#intro-film');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
let visible = true;

function updatePlayback() {
  if (visible && !preference.matches) {
    film.play().catch(() => {});
  } else {
    film.pause();
  }
}

preference.addEventListener('change', updatePlayback);
updatePlayback();

if ('IntersectionObserver' in window) {
  const filmObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updatePlayback();
  });
  filmObserver.observe(film.closest('.film'));

  const sectionObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      sectionObserver.unobserve(entry.target);
    }
  }, { threshold: 0.12 });

  for (const section of document.querySelectorAll('.hero-layout, .visit, .history-layout')) {
    sectionObserver.observe(section);
  }
}
