async function renderGallery() {
  const response = await fetch('./media.json');
  if (!response.ok) return;
  const visits = await response.json();

  for (const visit of document.querySelectorAll('[data-visit]')) {
    const entries = visits[visit.dataset.visit];
    if (!Array.isArray(entries) || entries.length === 0) continue;

    const list = visit.querySelector('.media-list');
    for (const entry of entries) {
      if (!entry.src || !['photo', 'video'].includes(entry.type)) continue;

      const figure = document.createElement('figure');
      const caption = document.createElement('figcaption');
      caption.textContent = entry.caption || '';

      if (entry.type === 'video') {
        const player = document.createElement('video');
        player.src = entry.src;
        player.controls = true;
        player.playsInline = true;
        player.preload = 'none';
        player.setAttribute('aria-label', entry.caption || 'Vidéo de la remise de dons');
        if (entry.poster) player.poster = entry.poster;
        figure.append(player);
      } else {
        const link = document.createElement('a');
        link.href = entry.src;
        const image = document.createElement('img');
        image.src = entry.src;
        image.alt = entry.alt || entry.caption || 'Photo de la remise de dons';
        image.loading = 'lazy';
        link.append(image);
        figure.append(link);
      }

      if (entry.caption) figure.append(caption);
      list.append(figure);
    }

    if (list.childElementCount) visit.querySelector('.empty').hidden = true;
  }
}

renderGallery().catch(() => {
  // The introductory page remains readable when the gallery cannot load.
});
