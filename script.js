'use strict';

/* SHOWFINDER – script.js: searches the TVMaze API and displays the results.

   NAMING RULE
   - GG55... = a name I declared (variable, function, parameter, CSS class or id).
   - No GG55 = fixed JavaScript / browser / API names (document, fetch, classList,
     show.name, person.birthday, image.medium...). Do NOT rename these or the code breaks. */

/* ---------- 1. Settings ---------- */

const GG55config = {
  api: 'https://api.tvmaze.com',
  featuredCount: 12,               // cards shown in "Highly rated picks"
  castShown: 8,                    // cast members listed in a show pop-up
  creditsShown: 10,                // shows listed in a person pop-up
  tiltX: 10,                       // max search panel tilt up/down (degrees)
  tiltY: 12,                       // max search panel tilt left/right (degrees)
  revealThreshold: 0.15,           // share of an element that must be visible before it fades in
  staggerStep: 0.05,               // extra delay per card when results appear (seconds)
  staggerMax: 0.6                  // longest delay any card can get (seconds)
};

/* ---------- 2. Page elements ---------- */

const GG55$ = (GG55selector) => document.querySelector(GG55selector);

const GG55root = document.documentElement;

// True if the user's device is set to reduce motion; animations are skipped then.
const GG55reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The CSS only hides elements for the reveal effect when this class exists,
// so the page stays readable if JavaScript fails.
GG55root.classList.add('GG55js');

const GG55form = GG55$('#GG55search-form');
const GG55queryInput = GG55$('#GG55query');
const GG55statusEl = GG55$('#GG55status');
const GG55resultsEl = GG55$('#GG55results');
const GG55dialog = GG55$('#GG55details');
const GG55detailsBody = GG55$('#GG55details-body');


/* ---------- 3. Reveal effect ---------- */

// Adds "GG55in" when enough of an element is visible, so the CSS can fade it in.
const GG55observer = new IntersectionObserver((GG55entries) => {
  GG55entries.forEach((GG55entry) => {
    if (GG55entry.isIntersecting) {
      GG55entry.target.classList.add('GG55in');
      GG55observer.unobserve(GG55entry.target);           // stop watching: only animate once
    }
  });
}, { threshold: GG55config.revealThreshold });

document.querySelectorAll('.GG55rv').forEach((GG55elem) => GG55observer.observe(GG55elem));

// Cards are created after the page loads, so they are animated directly,
// each waiting a little longer than the one before it.
function GG55settle(GG55elem, GG55index) {
  GG55elem.classList.add('GG55rv');
  GG55elem.style.setProperty('--GG55d', Math.min(GG55index * GG55config.staggerStep, GG55config.staggerMax) + 's');
  // Two frames: the browser must draw the hidden state before we remove it,
  // otherwise there is nothing to animate.
  requestAnimationFrame(() => requestAnimationFrame(() => GG55elem.classList.add('GG55in')));
}


/* ---------- 4. Scroll progress line ---------- */

const GG55fill = GG55$('#GG55fill');
let GG55frameQueued = false;           // true while an update is waiting for the next frame

function GG55updateOnScroll() {
  GG55frameQueued = false;

  const GG55maxScroll = GG55root.scrollHeight - innerHeight;
  GG55fill.style.height = (GG55maxScroll > 0 ? (scrollY / GG55maxScroll) * 100 : 0) + '%';
}

// Scroll fires many times per frame; this limits updates to once per frame.
function GG55scheduleUpdate() {
  if (!GG55frameQueued) {
    GG55frameQueued = true;
    requestAnimationFrame(GG55updateOnScroll);
  }
}
addEventListener('scroll', GG55scheduleUpdate, { passive: true });
addEventListener('resize', GG55scheduleUpdate);
GG55updateOnScroll();


/* ---------- 5. Tilt effect on the search panel (mouse users only) ---------- */

const GG55tilt = GG55$('#GG55tilt');     // the wrapper that listens to the mouse
const GG55glass = GG55$('#GG55glass');   // the glass panel that actually tilts

// Skipped for reduced motion and for touch screens (no precise pointer).
if (!GG55reduce && matchMedia('(pointer: fine)').matches) {
  GG55tilt.addEventListener('pointermove', (GG55event) => {
    const GG55box = GG55tilt.getBoundingClientRect();
    const GG55x = (GG55event.clientX - GG55box.left) / GG55box.width;        // 0 = left edge, 1 = right edge
    const GG55y = (GG55event.clientY - GG55box.top) / GG55box.height;        // 0 = top edge, 1 = bottom edge
    GG55glass.style.setProperty('--GG55rx', ((0.5 - GG55y) * GG55config.tiltX).toFixed(2) + 'deg');
    GG55glass.style.setProperty('--GG55ry', ((GG55x - 0.5) * GG55config.tiltY).toFixed(2) + 'deg');
  });
  GG55tilt.addEventListener('pointerleave', () => {
    GG55glass.style.setProperty('--GG55rx', '0deg');
    GG55glass.style.setProperty('--GG55ry', '0deg');
  });
}


/* ---------- 6. Logo: scroll to the top when it gets keyboard focus ---------- */

GG55$('.GG55logo').addEventListener('focus', () => {
  scrollTo({ top: 0, behavior: GG55reduce ? 'auto' : 'smooth' });
});


/* ---------- 7. Searching ---------- */

// Each search and each details request gets a number. If a newer one starts
// before an older one finishes, the older result is ignored.
let GG55latestSearch = 0;
let GG55latestDetails = 0;

GG55form.addEventListener('submit', async (GG55event) => {
  GG55event.preventDefault();
  const GG55query = GG55queryInput.value.trim();
  const GG55type = GG55form.elements.GG55type.value;         // "shows" or "people"
  if (!GG55query) return;

  const GG55thisSearch = ++GG55latestSearch;
  GG55setStatus('Searching…');
  GG55resultsEl.replaceChildren();

  try {
    // encodeURIComponent makes the text safe inside a URL (e.g. spaces become %20).
    const GG55data = await GG55getJSON(`${GG55config.api}/search/${GG55type}?q=${encodeURIComponent(GG55query)}`);
    if (GG55thisSearch !== GG55latestSearch) return;         // a newer search has started, so ignore this one

    if (GG55data.length === 0) {
      GG55setStatus(`No ${GG55type} found for “${GG55query}”. Try a different spelling.`);
      return;
    }

    // The API wraps each result as { score, show } or { score, person }.
    GG55data
      .map((GG55entry) => (GG55type === 'shows' ? GG55entry.show : GG55entry.person))
      .forEach((GG55item, GG55position) => {
        const GG55card = GG55type === 'shows' ? GG55showCard(GG55item) : GG55personCard(GG55item);
        GG55resultsEl.appendChild(GG55card);
        GG55settle(GG55card, GG55position);
      });

    GG55setStatus(`${GG55data.length} ${GG55type} found for “${GG55query}”.`);
    GG55resultsEl.scrollIntoView({ behavior: GG55reduce ? 'auto' : 'smooth', block: 'start' });
  } catch (GG55err) {
    if (GG55thisSearch !== GG55latestSearch) return;
    GG55setStatus('Something went wrong loading results. Check your connection and try again.', true);
    console.error(GG55err);
  }
});

// The example buttons fill in the form and run the search.
document.querySelectorAll('.GG55chip').forEach((GG55chip) => {
  GG55chip.addEventListener('click', () => {
    GG55form.elements.GG55type.value = GG55chip.dataset.gg55type;
    GG55queryInput.value = GG55chip.dataset.gg55q;
    GG55form.requestSubmit();
  });
});

// fetch() only fails on network errors, so bad status codes (404/500) are checked here.
async function GG55getJSON(GG55url) {
  const GG55res = await fetch(GG55url);
  if (!GG55res.ok) throw new Error(`Request failed: ${GG55res.status}`);
  return GG55res.json();
}

function GG55setStatus(GG55message, GG55isError = false) {
  GG55statusEl.textContent = GG55message;
  GG55statusEl.classList.toggle('GG55error', GG55isError);
}


/* ---------- 8. Building cards ----------
   Elements are made with textContent, never innerHTML, so text from the
   API can never be run as HTML (prevents XSS). */

// TVMaze summaries contain tags such as <p>. This returns plain text.
function GG55stripHtml(GG55html) {
  return new DOMParser().parseFromString(GG55html || '', 'text/html').body.textContent.trim();
}

function GG55el(GG55tag, GG55text, GG55className) {
  const GG55node = document.createElement(GG55tag);
  if (GG55text !== undefined) GG55node.textContent = GG55text;
  if (GG55className) GG55node.className = GG55className;
  return GG55node;
}

// TVMaze sometimes gives http:// picture addresses, which browsers block on an https page.
function GG55secureUrl(GG55url) {
  return GG55url.replace('http://', 'https://');
}

// Builds a <ul>: each item is turned into text by GG55toText and becomes one <li>.
function GG55listOf(GG55items, GG55toText, GG55className) {
  const GG55list = GG55el('ul', undefined, GG55className);
  GG55items.forEach((GG55listItem) => GG55list.appendChild(GG55el('li', GG55toText(GG55listItem))));
  return GG55list;
}

// Makes the picture, or a "No image" box. An empty alt is used when the name
// is already written next to the picture (cards), so screen readers do not read it twice.
function GG55poster(GG55item, GG55alt) {
  const GG55src = GG55item.image && (GG55item.image.medium || GG55item.image.original);
  if (!GG55src) return GG55el('div', 'No image', 'GG55no-image');
  const GG55img = document.createElement('img');
  GG55img.src = GG55secureUrl(GG55src);
  GG55img.alt = GG55alt;
  GG55img.loading = 'lazy';
  return GG55img;
}

// One card layout for both shows and people. A button makes it keyboard-friendly.
function GG55cardShell(GG55item, GG55title, GG55subtitle, GG55onOpen, GG55badge) {
  const GG55card = GG55el('button', undefined, 'GG55card');
  GG55card.type = 'button';
  if (GG55badge) GG55card.appendChild(GG55el('span', GG55badge, 'GG55badge'));   // star rating (shows only)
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


/* ---------- 9. Details dialog ----------
   The built-in <dialog> handles focus and the Escape key for us. */

GG55$('#GG55close').addEventListener('click', () => GG55dialog.close());

// Clicking the dark area outside the box also closes it.
GG55dialog.addEventListener('click', (GG55event) => {
  const GG55box = GG55dialog.getBoundingClientRect();
  const GG55outside = GG55event.clientX < GG55box.left || GG55event.clientX > GG55box.right ||
                      GG55event.clientY < GG55box.top || GG55event.clientY > GG55box.bottom;
  if (GG55outside) GG55dialog.close();
});

// Opens the pop-up straight away with "Loading…" while the details are fetched.
function GG55openDialog(GG55item) {
  GG55detailsBody.replaceChildren(GG55el('p', 'Loading…'));
  GG55dialog.setAttribute('aria-label', GG55item.name);
  const GG55bg = GG55item.image && GG55item.image.original;
  GG55dialog.style.setProperty('--GG55poster', GG55bg ? `url(${GG55secureUrl(GG55bg)})` : 'none');
  GG55dialog.showModal();
}

function GG55failDialog(GG55err) {
  GG55detailsBody.replaceChildren(GG55el('p', 'Could not load details. Please close this and try again.'));
  console.error(GG55err);
}

// A show: the cast comes from a second request.
async function GG55openShow(GG55show) {
  const GG55thisRequest = ++GG55latestDetails;
  GG55openDialog(GG55show);
  try {
    const GG55cast = await GG55getJSON(`${GG55config.api}/shows/${GG55show.id}/cast`);
    if (GG55thisRequest !== GG55latestDetails) return;    // user already opened something else

    const GG55wrap = GG55el('div', undefined, 'GG55detail');
    GG55wrap.appendChild(GG55poster(GG55show, `Poster for ${GG55show.name}`));

    const GG55text = GG55el('div');
    GG55text.appendChild(GG55el('h2', GG55show.name));

    const GG55tagNames = [GG55show.type, ...(GG55show.genres || [])].filter(Boolean);
    GG55text.appendChild(GG55listOf(GG55tagNames, (GG55genre) => GG55genre, 'GG55chips'));

    GG55text.appendChild(GG55el('p', GG55stripHtml(GG55show.summary) || 'No summary available.'));
    GG55text.appendChild(GG55el('p', `Status: ${GG55show.status || 'Unknown'}`));

    if (GG55cast.length) {
      GG55text.appendChild(GG55el('h3', 'Main cast'));
      GG55text.appendChild(GG55listOf(
        GG55cast.slice(0, GG55config.castShown),
        (GG55castMember) => `${GG55castMember.person.name} as ${GG55castMember.character.name}`
      ));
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

// A person: ?embed=show includes each show in the credit, so no extra requests.
async function GG55openPerson(GG55person) {
  const GG55thisRequest = ++GG55latestDetails;
  GG55openDialog(GG55person);
  try {
    const GG55credits = await GG55getJSON(`${GG55config.api}/people/${GG55person.id}/castcredits?embed=show`);
    if (GG55thisRequest !== GG55latestDetails) return;

    const GG55wrap = GG55el('div', undefined, 'GG55detail');
    GG55wrap.appendChild(GG55poster(GG55person, `Photo of ${GG55person.name}`));

    const GG55text = GG55el('div');
    GG55text.appendChild(GG55el('h2', GG55person.name));
    if (GG55person.country) GG55text.appendChild(GG55el('p', `Country: ${GG55person.country.name}`));
    if (GG55person.birthday) GG55text.appendChild(GG55el('p', `Born: ${GG55person.birthday}`));

    GG55text.appendChild(GG55el('h3', 'Appears in'));
    if (GG55credits.length) {
      GG55text.appendChild(GG55listOf(
        GG55credits.slice(0, GG55config.creditsShown),
        (GG55credit) => GG55credit._embedded.show.name
      ));
    } else {
      GG55text.appendChild(GG55el('p', 'No credits listed.'));
    }
    GG55wrap.appendChild(GG55text);
    GG55detailsBody.replaceChildren(GG55wrap);
  } catch (GG55err) {
    if (GG55thisRequest === GG55latestDetails) GG55failDialog(GG55err);
  }
}


/* ---------- 10. Highly rated shows (loaded when the page opens) ----------
   Takes the first page of shows from the API (about 250), keeps those with a
   rating and picture, and shows the 12 best. It is a sample, not the highest
   rated of the whole database. */
(async function GG55loadFeatured() {
  const GG55row = GG55$('#GG55featured-row');
  try {
    const GG55shows = await GG55getJSON(`${GG55config.api}/shows?page=0`);
    GG55shows
      .filter((GG55show) => GG55show.rating && GG55show.rating.average && GG55show.image)
      .sort((GG55first, GG55second) => GG55second.rating.average - GG55first.rating.average)
      .slice(0, GG55config.featuredCount)
      .forEach((GG55show) => GG55row.appendChild(GG55showCard(GG55show)));
  } catch (GG55err) {
    GG55$('#GG55top-rated').hidden = true;
    console.error(GG55err);
  }
})();
