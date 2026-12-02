'use strict';

const GG55API = 'https://api.tvmaze.com';

const GG55$ = (GG55selector) => document.querySelector(GG55selector);

const GG55root = document.documentElement;

const GG55reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

GG55root.classList.add('GG55js');

const GG55form = GG55$('#GG55search-form');
const GG55queryInput = GG55$('#GG55query');
const GG55statusEl = GG55$('#GG55status');
const GG55resultsEl = GG55$('#GG55results');
const GG55dialog = GG55$('#GG55details');
const GG55detailsBody = GG55$('#GG55details-body');

const GG55observer = new IntersectionObserver((GG55entries) => {
  GG55entries.forEach((GG55entry) => {
    if (GG55entry.isIntersecting) {
      GG55entry.target.classList.add('GG55in');
      GG55observer.unobserve(GG55entry.target);
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll('.GG55rv').forEach((GG55elem) => GG55observer.observe(GG55elem));

function GG55settle(GG55elem, GG55index) {
  GG55elem.classList.add('GG55rv');
  GG55elem.style.setProperty('--GG55d', Math.min(GG55index * 0.05, 0.6) + 's');
  requestAnimationFrame(() => requestAnimationFrame(() => GG55elem.classList.add('GG55in')));
}

const GG55fill = GG55$('#GG55fill');
let GG55frameQueued = false;

function GG55updateOnScroll() {
  GG55frameQueued = false;

  const GG55maxScroll = GG55root.scrollHeight - innerHeight;
  GG55fill.style.height = (GG55maxScroll > 0 ? (scrollY / GG55maxScroll) * 100 : 0) + '%';
}

function GG55scheduleUpdate() {
  if (!GG55frameQueued) {
    GG55frameQueued = true;
    requestAnimationFrame(GG55updateOnScroll);
  }
}
addEventListener('scroll', GG55scheduleUpdate, { passive: true });
addEventListener('resize', GG55scheduleUpdate);
GG55updateOnScroll();

const GG55tilt = GG55$('#GG55tilt');
const GG55glass = GG55$('#GG55glass');

if (!GG55reduce && matchMedia('(pointer: fine)').matches) {
  GG55tilt.addEventListener('pointermove', (GG55event) => {
    const GG55box = GG55tilt.getBoundingClientRect();
    const GG55x = (GG55event.clientX - GG55box.left) / GG55box.width;
    const GG55y = (GG55event.clientY - GG55box.top) / GG55box.height;
    GG55glass.style.setProperty('--GG55rx', ((0.5 - GG55y) * 10).toFixed(2) + 'deg');
    GG55glass.style.setProperty('--GG55ry', ((GG55x - 0.5) * 12).toFixed(2) + 'deg');
  });
  GG55tilt.addEventListener('pointerleave', () => {
    GG55glass.style.setProperty('--GG55rx', '0deg');
    GG55glass.style.setProperty('--GG55ry', '0deg');
  });
}

let GG55latestSearch = 0;
let GG55latestDetails = 0;

GG55form.addEventListener('submit', async (GG55event) => {
  GG55event.preventDefault();
  const GG55query = GG55queryInput.value.trim();
  const GG55type = GG55form.elements.GG55type.value;
  if (!GG55query) return;

  const GG55thisSearch = ++GG55latestSearch;
  GG55setStatus('Searching…');
  GG55resultsEl.replaceChildren();

  try {
    const GG55data = await GG55getJSON(`${GG55API}/search/${GG55type}?q=${encodeURIComponent(GG55query)}`);
    if (GG55thisSearch !== GG55latestSearch) return;

    if (GG55data.length === 0) {
      GG55setStatus(`No ${GG55type} found for “${GG55query}”. Try a different spelling.`);
      return;
    }

    GG55data
      .map((GG55entry) => (GG55type === 'shows' ? GG55entry.show : GG55entry.person))
      .forEach((GG55item, GG55i) => {
        const GG55card = GG55type === 'shows' ? GG55showCard(GG55item) : GG55personCard(GG55item);
        GG55resultsEl.appendChild(GG55card);
        GG55settle(GG55card, GG55i);
      });

    GG55setStatus(`${GG55data.length} ${GG55type} found for “${GG55query}”.`);
    GG55resultsEl.scrollIntoView({ behavior: GG55reduce ? 'auto' : 'smooth', block: 'start' });
  } catch (GG55err) {
    if (GG55thisSearch !== GG55latestSearch) return;
    GG55setStatus('Something went wrong loading results. Check your connection and try again.', true);
    console.error(GG55err);
  }
});

document.querySelectorAll('.GG55chip').forEach((GG55chip) => {
  GG55chip.addEventListener('click', () => {
    GG55form.elements.GG55type.value = GG55chip.dataset.gg55type;
    GG55queryInput.value = GG55chip.dataset.gg55q;
    GG55form.requestSubmit();
  });
});

async function GG55getJSON(GG55url) {
  const GG55res = await fetch(GG55url);
  if (!GG55res.ok) throw new Error(`Request failed: ${GG55res.status}`);
  return GG55res.json();
}

function GG55setStatus(GG55message, GG55isError = false) {
  GG55statusEl.textContent = GG55message;
  GG55statusEl.classList.toggle('GG55error', GG55isError);
}

function GG55stripHtml(GG55html) {
  return new DOMParser().parseFromString(GG55html || '', 'text/html').body.textContent.trim();
}

function GG55el(GG55tag, GG55text, GG55className) {
  const GG55node = document.createElement(GG55tag);
  if (GG55text !== undefined) GG55node.textContent = GG55text;
  if (GG55className) GG55node.className = GG55className;
  return GG55node;
}

function GG55poster(GG55item, GG55alt) {
  const GG55src = GG55item.image && (GG55item.image.medium || GG55item.image.original);
  if (!GG55src) return GG55el('div', 'No image', 'GG55no-image');
  const GG55img = document.createElement('img');
  GG55img.src = GG55src.replace('http://', 'https://');
  GG55img.alt = GG55alt;
  GG55img.loading = 'lazy';
  return GG55img;
}

function GG55cardShell(GG55item, GG55title, GG55subtitle, GG55onOpen, GG55badge) {
  const GG55card = GG55el('button', undefined, 'GG55card');
  GG55card.type = 'button';
  if (GG55badge) GG55card.appendChild(GG55el('span', GG55badge, 'GG55badge'));
  GG55card.appendChild(GG55poster(GG55item, ''));
  const GG55info = GG55el('span', undefined, 'GG55info');
  GG55info.append(GG55el('span', GG55title, 'GG55name'), GG55el('span', GG55subtitle, 'GG55meta'));
  GG55card.appendChild(GG55info);
  GG55card.addEventListener('click', GG55onOpen);
  return GG55card;
}

function GG55showCard(GG55show) {
  const GG55year = GG55show.premiered ? GG55show.premiered.slice(0, 4) : 'Year unknown';
  const GG55rating = GG55show.rating && GG55show.rating.average ? String(GG55show.rating.average) : null;
  return GG55cardShell(GG55show, GG55show.name, GG55year, () => GG55openShow(GG55show), GG55rating);
}

function GG55personCard(GG55person) {
  const GG55born = GG55person.birthday ? `Born ${GG55person.birthday.slice(0, 4)}` : 'Born unknown';
  return GG55cardShell(GG55person, GG55person.name, GG55born, () => GG55openPerson(GG55person));
}

GG55$('#GG55close').addEventListener('click', () => GG55dialog.close());

GG55dialog.addEventListener('click', (GG55event) => {
  const GG55box = GG55dialog.getBoundingClientRect();
  const GG55outside = GG55event.clientX < GG55box.left || GG55event.clientX > GG55box.right ||
                      GG55event.clientY < GG55box.top || GG55event.clientY > GG55box.bottom;
  if (GG55outside) GG55dialog.close();
});

function GG55openDialog(GG55item) {
  GG55detailsBody.replaceChildren(GG55el('p', 'Loading…'));
  GG55dialog.setAttribute('aria-label', GG55item.name);
  const GG55bg = GG55item.image && GG55item.image.original;
  GG55dialog.style.setProperty('--GG55poster', GG55bg ? `url(${GG55bg.replace('http://', 'https://')})` : 'none');
  GG55dialog.showModal();
}

function GG55failDialog(GG55err) {
  GG55detailsBody.replaceChildren(GG55el('p', 'Could not load details. Please close this and try again.'));
  console.error(GG55err);
}

async function GG55openShow(GG55show) {
  const GG55thisRequest = ++GG55latestDetails;
  GG55openDialog(GG55show);
  try {
    const GG55cast = await GG55getJSON(`${GG55API}/shows/${GG55show.id}/cast`);
    if (GG55thisRequest !== GG55latestDetails) return;

    const GG55wrap = GG55el('div', undefined, 'GG55detail');
    GG55wrap.appendChild(GG55poster(GG55show, `Poster for ${GG55show.name}`));

    const GG55text = GG55el('div');
    GG55text.appendChild(GG55el('h2', GG55show.name));

    const GG55tags = GG55el('ul', undefined, 'GG55chips');
    [GG55show.type, ...(GG55show.genres || [])].filter(Boolean).forEach((GG55g) => GG55tags.appendChild(GG55el('li', GG55g)));
    GG55text.appendChild(GG55tags);

    GG55text.appendChild(GG55el('p', GG55stripHtml(GG55show.summary) || 'No summary available.'));
    GG55text.appendChild(GG55el('p', `Status: ${GG55show.status || 'Unknown'}`));

    if (GG55cast.length) {
      GG55text.appendChild(GG55el('h3', 'Main cast'));
      const GG55list = GG55el('ul');
      GG55cast.slice(0, 8).forEach((GG55c) => GG55list.appendChild(GG55el('li', `${GG55c.person.name} as ${GG55c.character.name}`)));
      GG55text.appendChild(GG55list);
    }
    if (GG55show.officialSite) {
      const GG55link = GG55el('a', 'Official site');
      GG55link.href = GG55show.officialSite;
      GG55text.appendChild(GG55link);
    }
    GG55wrap.appendChild(GG55text);
    GG55detailsBody.replaceChildren(GG55wrap);
  } catch (GG55err) {
    if (GG55thisRequest === GG55latestDetails) GG55failDialog(GG55err);
  }
}

async function GG55openPerson(GG55person) {
  const GG55thisRequest = ++GG55latestDetails;
  GG55openDialog(GG55person);
  try {
    const GG55credits = await GG55getJSON(`${GG55API}/people/${GG55person.id}/castcredits?embed=show`);
    if (GG55thisRequest !== GG55latestDetails) return;

    const GG55wrap = GG55el('div', undefined, 'GG55detail');
    GG55wrap.appendChild(GG55poster(GG55person, `Photo of ${GG55person.name}`));

    const GG55text = GG55el('div');
    GG55text.appendChild(GG55el('h2', GG55person.name));
    if (GG55person.country) GG55text.appendChild(GG55el('p', `Country: ${GG55person.country.name}`));
    if (GG55person.birthday) GG55text.appendChild(GG55el('p', `Born: ${GG55person.birthday}`));

    GG55text.appendChild(GG55el('h3', 'Appears in'));
    if (GG55credits.length) {
      const GG55list = GG55el('ul');
      GG55credits.slice(0, 10).forEach((GG55c) => GG55list.appendChild(GG55el('li', GG55c._embedded.show.name)));
      GG55text.appendChild(GG55list);
    } else {
      GG55text.appendChild(GG55el('p', 'No credits listed.'));
    }
    GG55wrap.appendChild(GG55text);
    GG55detailsBody.replaceChildren(GG55wrap);
  } catch (GG55err) {
    if (GG55thisRequest === GG55latestDetails) GG55failDialog(GG55err);
  }
}

(async function GG55loadFeatured() {
  const GG55row = GG55$('#GG55featured-row');
  try {
    const GG55shows = await GG55getJSON(`${GG55API}/shows?page=0`);
    GG55shows
      .filter((GG55s) => GG55s.rating && GG55s.rating.average && GG55s.image)
      .sort((GG55a, GG55b) => GG55b.rating.average - GG55a.rating.average)
      .slice(0, 12)
      .forEach((GG55s) => GG55row.appendChild(GG55showCard(GG55s)));
  } catch (GG55err) {
    GG55$('#GG55top-rated').hidden = true;
    console.error(GG55err);
  }
})();
