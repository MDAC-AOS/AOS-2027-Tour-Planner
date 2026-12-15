const PLAN_STORAGE_KEY = 'aosPlanV1';
const INSTALL_PROMPT_DISMISSED_KEY = 'aosInstallPromptDismissedV1';
const PLAN_NOTE_DISMISSED_KEY = 'aosPlanNoteDismissedV1';

const WIDE_QUERY = '(min-width: 1024px)';

const state = {
  all: [],
  // `view` drives the narrow-layout tab bar: 'list' | 'map' | 'plan', one
  // visible at a time. `railView` drives the wide-layout rail, which shows
  // the card list *and* a persistent side panel that toggles between
  // 'map' | 'plan' — see render()'s showingMap/showingPlan for how the two
  // combine per breakpoint.
  view: 'list',
  railView: 'map',
  // All three support picking more than one value at once; an empty array
  // means "no filter applied" (same as the old 'all' sentinel).
  // Wide layout sidebar: which filter sections are expanded. Group Type is
  // the tall one, but with Day it's what most people reach for first.
  sidebarSections: { day: true, group: true, county: false, medium: false, accessibility: false },
  // Narrow layout only: whether the Filters panel under the search box is
  // expanded (collapsed by default so listings start near the top).
  filtersOpen: false,
  // `day` is 'all', 'Saturday' or 'Sunday' (a listing open both days matches
  // either); `newOnly` limits the list to first-year participants.
  filters: { groupType: [], county: [], medium: [], accessibility: [], search: '', day: 'all', newOnly: false },
  // Which mobile filter dropdown (if any) is currently open — 'county',
  // 'medium', 'accessibility', or null. A single value instead of two independent booleans
  // so opening one always closes the other; see filterMultiSelect() below.
  openFilterPanel: null,
  // "Show all locations" on the map: pins outside the current filters
  // are still drawn, grayed out. Off by default; not remembered between visits.
  showAllPins: false,
  plan: [],
  planDay: 'Saturday',
  pending: null,
  detailId: null,
  share: false,
  copied: false,
  emailOpen: false,
  email: '',
  emailSent: false,
  incomingShare: null,
  // Full-screen photo viewer for the detail page's Photo Gallery strip.
  // null when closed; { urls, index } when open.
  lightbox: null,
};

const el = {
  grid: document.getElementById('card-grid'),
  status: document.getElementById('status-message'),
  resultCount: document.getElementById('result-count'),
  resultCountSide: document.getElementById('result-count-side'),
  resetFilters: document.getElementById('reset-filters'),
  searchInput: document.getElementById('search-input'),
  searchInputSide: document.getElementById('search-input-side'),
  planNote: document.getElementById('plan-note'),
  planNoteClose: document.getElementById('plan-note-close'),
  filtersToggle: document.getElementById('filters-toggle'),
  filtersToggleLabel: document.getElementById('filters-toggle-label'),
  filtersPanel: document.getElementById('filters-panel'),
  chipsDay: document.getElementById('chips-day'),
  chipsDaySide: document.getElementById('chips-day-side'),
  newOnly: document.getElementById('new-only'),
  newOnlySide: document.getElementById('new-only-side'),
  chipsGroup: document.getElementById('chips-group'),
  chipsGroupWrap: document.getElementById('chips-group-wrap'),
  chipsCounty: document.getElementById('chips-county'),
  chipsMedium: document.getElementById('chips-medium'),
  chipsGroupSide: document.getElementById('chips-group-side'),
  chipsCountySide: document.getElementById('chips-county-side'),
  chipsMediumSide: document.getElementById('chips-medium-side'),
  chipsAccess: document.getElementById('chips-access'),
  chipsAccessSide: document.getElementById('chips-access-side'),
  resetFiltersSide: document.getElementById('reset-filters-side'),
  railTabs: document.querySelectorAll('.rail-tabs__btn'),
  railPlanCount: document.getElementById('rail-plan-count'),
  tabs: document.querySelectorAll('.tabs__btn'),
  planCountLabel: document.getElementById('plan-count-label'),
  mapView: document.getElementById('map-view'),
  mapStatus: document.getElementById('map-status'),
  mapLegendGrid: document.getElementById('map-legend-grid'),
  mapLegendNote: document.getElementById('map-legend-note'),
  showAllPins: document.getElementById('show-all-pins'),
  planView: document.getElementById('plan-view'),
  planTitle: document.getElementById('plan-title'),
  planSummary: document.getElementById('plan-summary'),
  planShareBtn: document.getElementById('plan-share-btn'),
  dayTabSat: document.getElementById('day-tab-sat'),
  dayTabSun: document.getElementById('day-tab-sun'),
  sharePanel: document.getElementById('share-panel'),
  planStops: document.getElementById('plan-stops'),
  planEmpty: document.getElementById('plan-empty'),
  planEmptyTitle: document.getElementById('plan-empty-title'),
  planMapWrap: document.getElementById('plan-map-wrap'),
  backToTopDirectory: document.getElementById('back-to-top-directory'),
  backToTopPlan: document.getElementById('back-to-top-plan'),
  backToTopDetail: document.getElementById('back-to-top-detail'),
  planRoute: document.getElementById('plan-route'),
  planRouteLink: document.getElementById('plan-route-link'),
  planRouteNote: document.getElementById('plan-route-note'),
  detailOverlay: document.getElementById('detail-overlay'),
  detailNav: document.getElementById('detail-nav'),
  detailPrev: document.getElementById('detail-prev'),
  detailNext: document.getElementById('detail-next'),
  detailPrevName: document.getElementById('detail-prev-name'),
  detailNextName: document.getElementById('detail-next-name'),
  detailPhoto: document.getElementById('detail-photo'),
  detailBody: document.getElementById('detail-body'),
  detailBack: document.getElementById('detail-back'),
  detailTopbar: document.getElementById('detail-topbar'),
  detailShare: document.getElementById('detail-share-btn'),
  detailAddTop: document.getElementById('detail-add-top'),
  noticeBanner: document.getElementById('notice-banner'),
  noticeBannerText: document.getElementById('notice-banner-text'),
  noticeBannerDismiss: document.getElementById('notice-banner-dismiss'),
  installBanner: document.getElementById('install-banner'),
  installBannerText: document.getElementById('install-banner-text'),
  installBannerAction: document.getElementById('install-banner-action'),
  installBannerDismiss: document.getElementById('install-banner-dismiss'),
  updateBanner: document.getElementById('update-banner'),
  updateBannerAction: document.getElementById('update-banner-action'),
  pickerModal: document.getElementById('picker-modal'),
  pickerNote: document.getElementById('picker-note'),
  pickerSat: document.getElementById('picker-sat'),
  pickerSun: document.getElementById('picker-sun'),
  pickerCancel: document.getElementById('picker-cancel'),
  connPill: document.getElementById('conn-pill'),
  connDot: document.getElementById('conn-dot'),
  connLabel: document.getElementById('conn-label'),
  mapOfflineNote: document.getElementById('map-offline-note'),
  planMapOfflineNote: document.getElementById('plan-map-offline-note'),
  lightbox: document.getElementById('lightbox'),
  lightboxImg: document.getElementById('lightbox-img'),
  lightboxClose: document.getElementById('lightbox-close'),
  lightboxPrev: document.getElementById('lightbox-prev'),
  lightboxNext: document.getElementById('lightbox-next'),
  lightboxCount: document.getElementById('lightbox-count'),
};

// ---------- persistence ----------

function loadPlanFromStorage() {
  try {
    const raw = localStorage.getItem(PLAN_STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (Array.isArray(saved.plan)) state.plan = saved.plan;
    if (saved.planDay === 'Saturday' || saved.planDay === 'Sunday') state.planDay = saved.planDay;
  } catch (err) {
    console.warn('Could not read saved plan:', err);
  }
}

function savePlanToStorage() {
  try {
    localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify({ plan: state.plan, planDay: state.planDay }));
  } catch (err) {
    console.warn('Could not save plan:', err);
  }
}

// ---------- shared helpers ----------

function bioExcerpt(bio, maxLength = 140) {
  const text = (bio || '').trim();
  if (text.length <= maxLength) return text;
  const truncated = text.slice(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');
  return `${truncated.slice(0, lastSpace > 0 ? lastSpace : maxLength)}…`;
}

// Shown when a listing's own photo fails to load (most often: offline —
// see sw.js, real photo URLs are never cached). Deliberately not the
// branded placeholder image below: if many listings' photos fail at once
// (e.g. a visitor loses signal), showing the same stock image repeated
// across dozens of different cards reads as broken, where the actual name
// still reads as useful, intentional content.
function nameFallbackHtml(name) {
  return `<div class="card__photo card__photo--placeholder"><span class="card__photo-placeholder-name">${escapeHtml(name)}</span></div>`;
}
window.nameFallbackHtml = nameFallbackHtml;

// Branded stand-in image, used only when a listing has no photo of its own
// to begin with (not when a real photo fails to load — see above). Falls
// back to the name tile too if the brand image itself is missing/fails.
function placeholderPhotoHtml(name) {
  return `<img class="card__photo card__photo--branded" src="assets/photo-placeholder.jpg" alt="${escapeHtml(name)}" loading="lazy" onerror="this.outerHTML = nameFallbackHtml('${jsAttrString(name)}')">`;
}
window.placeholderPhotoHtml = placeholderPhotoHtml;

// `deferred` holds the URL in data-src instead of src, so the browser never
// requests it until loadGallerySlide() below promotes it — used for a
// multi-photo card's 2nd/3rd slide, which would otherwise all load
// together the moment the card scrolls into view (loading="lazy" doesn't
// help here: they're already inside an on-screen scroll container).
function photoSlideHtml(url, name, { deferred = false } = {}) {
  const srcAttr = deferred ? `data-src="${escapeHtml(url)}"` : `src="${escapeHtml(url)}"`;
  return `<img class="card__photo" ${srcAttr} alt="${escapeHtml(name)}" loading="lazy" onerror="this.outerHTML = nameFallbackHtml('${jsAttrString(name)}')">`;
}

// Artist Group / Gallery / Museum listings often upload a logo as their
// only photo. A logo cropped to fill a photo-shaped frame loses its edges,
// so these show the full image (letterboxed) instead of cropping to fill.
function usesContainPhoto(groupType) {
  return Boolean(groupType) && groupType !== 'Artist';
}

function photoMarkup(imageUrls, name) {
  if (imageUrls.length === 0) {
    return placeholderPhotoHtml(name);
  }
  if (imageUrls.length === 1) {
    return photoSlideHtml(imageUrls[0], name);
  }
  const slides = imageUrls
    .map((url, i) => `<div class="gallery__slide">${photoSlideHtml(url, name, { deferred: i > 0 })}</div>`)
    .join('');
  const dots = imageUrls
    .map((_, i) => `<span class="gallery__dot${i === 0 ? ' gallery__dot--active' : ''}"></span>`)
    .join('');
  return `
    <div class="gallery">
      <div class="gallery__track">${slides}</div>
      <button type="button" class="gallery__arrow gallery__arrow--prev" aria-label="Previous photo">&#8249;</button>
      <button type="button" class="gallery__arrow gallery__arrow--next" aria-label="Next photo">&#8250;</button>
      <div class="gallery__dots">${dots}</div>
    </div>
  `;
}

// Every uploaded photo shown in full (object-fit: contain), unlike the
// cropped hero carousel above — so a visitor can see the whole image
// regardless of its original orientation, including the one already used
// as the hero.
function photoGalleryHtml(imageUrls, name) {
  if (imageUrls.length === 0) return '';
  const items = imageUrls
    .map(
      (url, i) => `
        <div class="photo-gallery__item">
          <img src="${escapeHtml(url)}" alt="${escapeHtml(name)}" loading="lazy" data-open-lightbox="${i}" onerror="this.closest('.photo-gallery__item').remove()">
        </div>
      `
    )
    .join('');
  return `
    <div class="detail-section">
      <div class="detail-section__label">Photo Gallery</div>
      <p class="photo-gallery__hint">Tap a photo to view it full screen. Swipe or use the arrows to browse. Tap the X to close.</p>
      <div class="photo-gallery">${items}</div>
    </div>
  `;
}

function socialPlatformLabel(url) {
  const lower = url.toLowerCase();
  if (lower.includes('instagram.com')) return 'Instagram';
  if (lower.includes('facebook.com')) return 'Facebook';
  if (lower.includes('linkedin.com')) return 'LinkedIn';
  if (lower.includes('twitter.com') || lower.includes('x.com')) return 'Twitter/X';
  if (lower.includes('tiktok.com')) return 'TikTok';
  if (lower.includes('youtube.com')) return 'YouTube';
  if (lower.includes('pinterest.com')) return 'Pinterest';
  return 'Social Link';
}

// No single URL scheme respects "the phone's default maps app" on both
// platforms — iOS always opens maps.apple.com links in Apple Maps, while
// Android's geo: scheme is what actually triggers its default-app chooser.
// This picks whichever of those matches the visitor's device.
function directionsUrl(address) {
  const query = encodeURIComponent(address);
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/.test(ua);
  if (isIOS) return `https://maps.apple.com/?q=${query}`;
  if (isAndroid) return `geo:0,0?q=${query}`;
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

// Google Maps links take one destination plus up to 9 stops along the way.
const MAX_ROUTE_STOPS = 10;

// Where a stop is, for a route link. Google Maps can't show custom labels, but
// it labels a stop by whatever text it's given: raw coordinates came out as
// "Pin 1", "Pin 2". So a stop is described by its street address, with the
// venue's name in front for galleries, museums, and groups (which Maps often
// recognizes as a place); an individual artist's name would only risk a
// wrong match, so artists are the address alone. Coordinates are the fallback
// when there's no address.
function stopRoutePoint(stop) {
  const address = (stop.studioAddress || '').trim();
  if (address) {
    const venue = (stop.studioVenueName || '').trim();
    const namedVenue = ['Gallery', 'Museum', 'Artist Group'].includes(stop.groupType) && venue;
    return namedVenue ? `${venue}, ${address}` : address;
  }
  const lat = parseFloat(stop.latitude);
  const lng = parseFloat(stop.longitude);
  return Number.isFinite(lat) && Number.isFinite(lng) ? `${lat},${lng}` : '';
}

// One Google Maps route through the day's stops in the visitor's chosen order,
// starting from wherever they are. On a phone with Google Maps installed the
// link opens the app; otherwise it opens the same route in the browser.
function dayRouteUrl(stops) {
  const points = stops.map(stopRoutePoint).filter(Boolean).slice(0, MAX_ROUTE_STOPS);
  if (!points.length) return null;
  const params = new URLSearchParams({ api: '1', travelmode: 'driving', destination: points[points.length - 1] });
  if (points.length > 1) params.set('waypoints', points.slice(0, -1).join('|'));
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

function renderPlanRoute(day, stops) {
  const url = dayRouteUrl(stops);
  el.planRoute.hidden = !url;
  if (!url) return;
  el.planRouteLink.href = url;
  el.planRouteLink.dataset.day = day;
  el.planRouteLink.dataset.stops = String(Math.min(stops.length, MAX_ROUTE_STOPS));
  el.planRouteLink.textContent = `Get directions for ${day}`;
  const notes = [];
  if (stops.length > MAX_ROUTE_STOPS) notes.push(`Google Maps can route ${MAX_ROUTE_STOPS} stops at a time, so this covers your first ${MAX_ROUTE_STOPS}.`);
  if (!navigator.onLine) notes.push('Maps needs a signal — reconnect to open directions.');
  el.planRouteNote.textContent = notes.join(' ');
  el.planRouteNote.hidden = notes.length === 0;
}

function groupBadgeHtml(groupType, { inline = false } = {}) {
  const v = GROUP_VISUALS[groupType] || GROUP_VISUALS.Artist;
  return `
    <span class="group-badge${inline ? ' group-badge--inline' : ''}" style="background:${v.color}; color:${v.ink};">
      <svg width="12" height="12" viewBox="0 0 20 20" fill="${v.ink}" aria-hidden="true"><path d="${v.icon}"></path></svg>
      <span>${escapeHtml(groupType)}</span>
    </span>
  `;
}

// Safe for both element text and quoted attribute values. Setting
// textContent and reading innerHTML escapes & < > but NOT quotes, so a
// value like `x" onmouseover="…` could break out of an attribute — hence
// the explicit quote escaping below.
function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value;
  return div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Registrants type website/social addresses by hand, often without the
// "https://" (e.g. "mysite.com"), which a bare href would treat as a page on
// THIS site. Adds https:// when no scheme is given, and refuses any other
// scheme (javascript:, data:, …) so a pasted value can't run code.
function safeHref(raw) {
  const url = String(raw || '').trim();
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return '';
  return `https://${url.replace(/^\/+/, '')}`;
}

// For text placed inside an inline onerror="…('HERE')" handler: it must be
// escaped as a JS string first, then as an HTML attribute on top of that.
function jsAttrString(value) {
  return escapeHtml(String(value).replace(/[\\']/g, '\\$&').replace(/\s+/g, ' '));
}

// Registrants' free text can have several paragraphs (blank lines between
// them). Each becomes its own <p> so CSS can space them; single line breaks
// within a paragraph are kept by `white-space: pre-line`.
function paragraphsHtml(text, className, render = escapeHtml) {
  return String(text || '')
    .split(/\n\s*\n/)
    .map((para) => para.trim())
    .filter(Boolean)
    .map((para) => `<p class="${className}">${render(para)}</p>`)
    .join('');
}

// The sheet joins the accessibility checkboxes and the registrant's extra
// note into one string with "; " ("Elevator, Ramp Available; Wheelchairs are
// available."). This puts a blank line between them so they show as two
// paragraphs. Only the first "; " is considered, and only when what comes
// before it looks like a checkbox list (short comma-separated items), so a
// semicolon inside a free-text note is left alone.
function spaceAccessibilityNotes(text) {
  const raw = String(text || '');
  const at = raw.indexOf('; ');
  if (at === -1) return raw;
  const head = raw.slice(0, at);
  const looksLikeOptions = head.split(',').every((item) => item.trim().length <= 60);
  if (!looksLikeOptions) return raw;
  return `${head}\n\n${raw.slice(at + 2)}`;
}

// Turns any http(s):// or www. URL written inside plain bio text into a
// real, tappable link. The sheet only ever gives us plain text here, never
// HTML, so this builds the anchor itself rather than trusting the input —
// splitting on the URL pattern and escaping every piece (link text and
// surrounding text alike) keeps it just as safe as a plain escapeHtml call.
function linkifyText(text) {
  return String(text || '')
    .split(/(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+)/gi)
    .map((part, i) => {
      if (i % 2 === 0) return escapeHtml(part);
      // Trim trailing punctuation that's almost certainly sentence
      // punctuation, not part of the URL (e.g. "...my site: www.foo.com.").
      const trailing = (part.match(/[.,;:!?)]+$/) || [''])[0];
      const url = part.slice(0, part.length - trailing.length);
      const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
      return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener">${escapeHtml(url)}</a>${escapeHtml(trailing)}`;
    })
    .join('');
}

function uniqueSorted(values) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

function isInPlan(id) {
  return state.plan.some((p) => p.id === id);
}

function findArtist(id) {
  return state.all.find((a) => a.id === id);
}

// Everything the UI derives from Registration Category, computed once so
// the three call sites below (name, card, detail view) can't drift out of
// sync with each other if this logic ever needs to change.
function listingMeta(artist) {
  const category = (artist.registrationCategory || '').trim().toLowerCase();
  const isArtistGroup = category === 'artist group';
  const showsVenueName =
    isArtistGroup || category === 'gallery' || category === 'gallery-tier sponsor' || category === 'museum';
  // Museums don't answer the media question; the other four types do.
  const showsMedia = category !== 'museum';
  return {
    showsVenueName,
    // Galleries can be studio groups too (Gallery 209 is registered as a
    // gallery but lists its member artists), so they show the list as well.
    memberNames: isArtistGroup || category === 'gallery' || category === 'gallery-tier sponsor' ? (artist.groupMemberNames || []) : [],
    media: showsMedia ? [...new Set([...(artist.mediums || []), ...(artist.mediaRepresented || [])])] : [],
  };
}

// Artist Group / Gallery / Museum entries always collect a point-of-contact
// Full Name on the form too, so presence alone can't be used to decide which
// name to show — Registration Category decides instead.
function displayName(artist) {
  if (listingMeta(artist).showsVenueName) {
    return artist.studioVenueName || artist.fullName || 'Untitled Listing';
  }
  return artist.fullName || artist.studioVenueName || 'Untitled Listing';
}

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// A stable ID derived from name + county, so it survives across page loads
// and stays valid in a shared "My Day" link even if the underlying sheet's
// row order changes (unlike an array-index ID, which would silently point
// at a different artist if a row above it were ever deleted or reordered).
function deriveArtistId(artist) {
  return slugify(`${displayName(artist)}-${artist.county || ''}`) || 'listing';
}

// Two rows can legitimately produce the same name+county slug (e.g. a
// data-entry duplicate); appending a counter for repeats keeps every ID
// unique so two different listings never collide onto one detail page.
function assignArtistIds(artists) {
  const seen = new Map();
  artists.forEach((artist) => {
    const base = deriveArtistId(artist);
    const count = seen.get(base) || 0;
    seen.set(base, count + 1);
    artist.id = count === 0 ? base : `${base}-${count + 1}`;
  });
}

// ---------- card rendering ----------

function cardTemplate(artist) {
  const name = displayName(artist);
  const county = artist.county || 'County not listed';
  const days = artist.aosTourDays || 'Days not provided';
  const bio = bioExcerpt(artist.artistBio);
  const imageUrls = artist.imageUrls || [];
  const inPlan = isInPlan(artist.id);

  const containClass = usesContainPhoto(artist.groupType) ? ' card__photo-wrap--contain' : '';

  return `
    <article class="card" data-entry-id="${artist.id}" data-open-detail="${artist.id}">
      <div class="card__photo-wrap${containClass}">
        ${photoMarkup(imageUrls, name)}
        ${groupBadgeHtml(artist.groupType)}
      </div>
      <div class="card__body">
        <div class="card__tags">
          <span class="tag-solid">${escapeHtml(county)}</span>
        </div>
        <h3 class="card__name" data-open-detail="${artist.id}">${escapeHtml(name)}</h3>
        ${artist.veteranLabel ? `<span class="status-ribbon">${escapeHtml(artist.veteranLabel)}</span>` : ''}
        ${bio ? `<p class="card__bio">${escapeHtml(bio)}</p>` : ''}
        <button type="button" class="read-more-link" data-open-detail="${artist.id}">Read More →</button>
        <div class="card__footer">
          <span class="card__days">${escapeHtml(days)}</span>
          <button type="button" class="add-btn ${inPlan ? 'add-btn--active' : ''}" data-add-id="${artist.id}">${inPlan ? '✓ In my day' : '+ Add'}</button>
        </div>
      </div>
    </article>
  `;
}

// ---------- filters ----------

// A listing's searchable media: Individual Artists and Artist Group:
// Individual Artist pick them in the multi-select Medium question
// (`mediums`; older entries have just one); Galleries and Artist Groups
// answer "What mediums are represented in your space?" (`mediaRepresented`).
// Combined here so the Medium filter matches either shape the same way.
// Shown on the listing page for every type except museums; see
// listingMeta.
function artistMedia(artist) {
  return [...(artist.mediums || []), ...(artist.mediaRepresented || [])];
}

const NAME_SUFFIXES = new Set(['jr', 'sr', 'ii', 'iii', 'iv']);

// Directory order: individual artists sort by last name; Artist Groups,
// Galleries and Museums sort by the start of their name, skipping a leading
// "The". Last name is the final word of the full name, ignoring a trailing
// Jr/Sr/II/III/IV — good for nearly every name, but a multi-word surname
// (e.g. "De La Cruz") would sort under its last word.
function directorySortKey(artist) {
  const name = displayName(artist).trim();
  if (artist.groupType !== 'Artist') return name.replace(/^the\s+/i, '');
  const words = name.split(/\s+/).filter(Boolean);
  while (words.length > 1 && NAME_SUFFIXES.has(words[words.length - 1].toLowerCase().replace(/[.,]/g, ''))) {
    words.pop();
  }
  return words[words.length - 1] || name;
}

// The directory lists one type at a time, in this order: artists first (they
// are the heart of the tour), then groups, galleries, and museums. Within each
// type the list is alphabetical.
const DIRECTORY_TYPE_ORDER = ['Artist', 'Artist Group', 'Gallery', 'Museum'];
const DIRECTORY_TYPE_HEADINGS = {
  Artist: 'Artists',
  'Artist Group': 'Artist Groups',
  Gallery: 'Galleries',
  Museum: 'Museums',
};

function directoryTypeRank(artist) {
  const rank = DIRECTORY_TYPE_ORDER.indexOf(artist.groupType);
  return rank === -1 ? DIRECTORY_TYPE_ORDER.length : rank;
}

function compareDirectory(a, b) {
  const byType = directoryTypeRank(a) - directoryTypeRank(b);
  if (byType) return byType;
  const byKey = directorySortKey(a).localeCompare(directorySortKey(b), undefined, { sensitivity: 'base' });
  // Same last name (or same group name): fall back to the full name, so
  // artists sharing a surname end up ordered by first name.
  return byKey || displayName(a).localeCompare(displayName(b), undefined, { sensitivity: 'base' });
}

// Search matches a listing's own name or, for groups and studio galleries,
// any member artist's name. The member field is free text, so entries that are
// really a note or a link (Artists & Makers Studios points to a web page
// there) are skipped — otherwise searching "here" or "https" would match them.
function isSearchableMemberName(name) {
  return name.length <= 40 && !/https?:|www\.|\//i.test(name);
}

function matchesSearchTerm(artist, searchTerm) {
  if (displayName(artist).toLowerCase().includes(searchTerm)) return true;
  return listingMeta(artist).memberNames.some((name) => isSearchableMemberName(name) && name.toLowerCase().includes(searchTerm));
}

// First time on the tour, going by the registration form's participation
// count (the same field behind the "1st Year" ribbon).
function isFirstYear(artist) {
  return parseInt(artist.tourParticipationCount, 10) === 1;
}

// Accessibility filter. What a studio or venue reported on the registration
// form reaches us as one text string (checkbox answers plus their own note),
// so each option below is worked out from that text. Only what a listing
// actually says counts — a listing that says nothing is NOT assumed
// accessible, so it simply isn't shown when the option is ticked.
//
// Unlike County and Medium (any of the ticked values), ticking several here
// means the stop must have ALL of them — someone who needs a step-free
// stop AND an accessible restroom wants both.
const ACCESSIBILITY_OPTIONS = [
  { value: 'Step-free access', test: hasStepFreeAccess },
  { value: 'Accessible restroom', test: (artist) => /restroom \(accessible\)/i.test(artist.accessibilityNotes || '') },
  { value: 'Service animals welcome', test: (artist) => /ada service animals allowed/i.test(artist.accessibilityNotes || '') },
  { value: 'Sensory-friendly space', test: (artist) => /sensory-friendly space/i.test(artist.accessibilityNotes || '') },
];

// Step-free means a visitor can get in without climbing stairs. Strict on
// purpose: it needs a clear statement (a ramp or elevator, or the studio
// saying "no steps" / "wheelchair accessible" / "ground level"), and stairs
// with nothing to get around them rule a stop out. Wide aisles alone say
// nothing about the way in, so they don't count.
function hasStepFreeAccess(artist) {
  // The registration form asks directly: "Yes ..." / "Partly ..." / "No ...".
  // When a studio or venue answered, that answer decides. Older listings
  // (no answer yet) fall back to reading their accessibility notes.
  const answer = String(artist.stepFreeAnswer || '').trim().toLowerCase();
  if (answer.startsWith('yes')) return true;
  if (answer.startsWith('partly') || answer.startsWith('no')) return false;
  // "no elevator" / "no ramp" mention the words but mean the opposite.
  // A ramp or lift that only exists "on request" or "might be" there isn't a
  // step-free way in, so those mentions are dropped before checking.
  const way = '(?:ramp|elevator|chair ?lift|lift)s?';
  const maybe = '(?:on|upon|by) request|if (?:you )?(?:ask|request)|ask (?:ahead|for|at)|may be|might be|could be|can be arranged|when requested';
  const text = String(artist.accessibilityNotes || '')
    .toLowerCase()
    .replace(/\b(?:no|without|isn't an?|is no) (?:elevator|ramp)\b/g, ' ')
    .replace(new RegExp(`\\b${way}\\b[^.;]{0,60}\\b(?:${maybe})\\b`, 'g'), ' ')
    .replace(new RegExp(`\\b(?:${maybe})\\b[^.;]{0,40}\\b${way}\\b`, 'g'), ' ');
  const saysNotAccessible = /not wheelchair accessible|not accessible|no wheelchair/.test(text);
  const hasWayAroundStairs = /\bramp\b|\belevator\b|chair ?lift|\blift\b/.test(text);
  const stairsInTheWay = /stairs required|must climb|climb (?:one|a|\d+)|flight of stairs/.test(text);
  if (saysNotAccessible) return false;
  if (stairsInTheWay && !hasWayAroundStairs) return false;
  // "...so they have to use steps" means there are times with no step-free way in,
  // even if a ramp exists at other times.
  if (/(?:have|has|need|needs|must) to use (?:the )?(?:steps|stairs)|(?:only|must use) (?:the )?(?:steps|stairs)/.test(text)) return false;
  const saysStepFree =
    /no steps|no stairs|without stairs|without steps|step-free|step free|wheelchair accessible|accessible with wheelchairs|ground[- ]level|ground floor entrance|no curbs/.test(text);
  return hasWayAroundStairs || saysStepFree;
}

function matchesAccessibility(artist, selected) {
  return selected.every((value) => {
    const option = ACCESSIBILITY_OPTIONS.find((o) => o.value === value);
    return option ? option.test(artist) : true;
  });
}

function applyFilters() {
  const { groupType, county, medium, accessibility, search, day, newOnly } = state.filters;
  const searchTerm = search.trim().toLowerCase();
  return state.all.filter((artist) => {
    const matchesGroupType = groupType.length === 0 || groupType.includes(artist.groupType);
    const matchesCounty = county.length === 0 || county.includes(artist.county);
    const matchesMedium = medium.length === 0 || artistMedia(artist).some((m) => medium.includes(m));
    const matchesAccess = accessibility.length === 0 || matchesAccessibility(artist, accessibility);
    const matchesSearch = !searchTerm || matchesSearchTerm(artist, searchTerm);
    const matchesDay = day === 'all' || (artist.aosTourDays || '').toLowerCase().includes(day.toLowerCase());
    const matchesNew = !newOnly || isFirstYear(artist);
    return matchesGroupType && matchesCounty && matchesMedium && matchesAccess && matchesSearch && matchesDay && matchesNew;
  }).sort(compareDirectory);
}

// Day picker: one option is active at a time. Shares the chip look with the
// Group Type filters (`.chip` narrow, `.chip-side` sidebar).
function chipSingle(container, options, activeValue, onPick, itemClass) {
  container.innerHTML = options
    .map((opt) => `<button type="button" class="${itemClass} ${opt.value === activeValue ? `${itemClass}--active` : ''}" data-value="${escapeHtml(opt.value)}">${escapeHtml(opt.label)}</button>`)
    .join('');
  container.querySelectorAll(`.${itemClass}`).forEach((btn) => {
    btn.addEventListener('click', () => onPick(btn.dataset.value));
  });
}

// Narrow layout Group Type: horizontally-scrolling chip row, more than one
// active at once. Group Type keeps chips at every width (just a few options);
// County/Medium use filterMultiSelect's checkbox dropdown at every width
// instead, since they run 20+ deep.
function chipRowMulti(container, options, activeValues, onToggle) {
  container.innerHTML = options
    .map((opt) => {
      const active = opt.value === 'all' ? activeValues.length === 0 : activeValues.includes(opt.value);
      return `<button type="button" class="chip ${active ? 'chip--active' : ''}" data-value="${escapeHtml(opt.value)}">${escapeHtml(opt.label)}</button>`;
    })
    .join('');
  container.querySelectorAll('.chip').forEach((btn) => {
    btn.addEventListener('click', () => onToggle(btn.dataset.value));
  });
}

// Shows the chip-row-wrap's right-edge fade only while there's still more
// to scroll to — hidden both when everything already fits, and once
// scrolled to the end, so it never hints at content that isn't there.
function updateChipRowFade() {
  const row = el.chipsGroup;
  const hasMoreToScroll = row.scrollWidth > row.clientWidth + row.scrollLeft + 1;
  el.chipsGroupWrap.classList.toggle('chip-row-wrap--scrollable', hasMoreToScroll);
}

// el.chipsGroup itself persists across renderChips() calls (only its
// children are replaced), so this only needs wiring once.
function wireChipRowFade() {
  el.chipsGroup.addEventListener('scroll', updateChipRowFade, { passive: true });
  window.addEventListener('resize', updateChipRowFade);
}

// Sidebar (wide layout) Group Type: more than one chip can be active at
// once. The "all" option acts as a clear button rather than a selectable
// state. `withDots` shows each option's Group Type color/shape swatch.
// GROUP_VISUALS radii are tuned for the 26–30px legend swatches and map pins.
// On the 12px sidebar dot an 8px radius is more than half the width, so
// Artist Group rounded into a circle and looked identical to Artist. Scaling
// pixel radii down with the size keeps each type's shape distinct (percent
// radii like Artist's 50% circle already scale on their own).
const SIDEBAR_DOT_SIZE = 12;
const SHAPE_REFERENCE_SIZE = 30;

function scaleRadiusForSize(radius, size) {
  return String(radius)
    .split(/\s+/)
    .map((token) => (token.endsWith('px') ? `${(parseFloat(token) * size / SHAPE_REFERENCE_SIZE).toFixed(1)}px` : token))
    .join(' ');
}

function chipColMulti(container, options, activeValues, onToggle, { withDots = false } = {}) {
  container.innerHTML = options
    .map((opt) => {
      const active = opt.value === 'all' ? activeValues.length === 0 : activeValues.includes(opt.value);
      const dotRadius = opt.value === 'all'
        ? '3px'
        : scaleRadiusForSize((GROUP_VISUALS[opt.value] || {}).radius || '3px', SIDEBAR_DOT_SIZE);
      const dot = withDots
        ? `<span class="chip-side__dot" style="background:${opt.value === 'all' ? 'rgba(37,53,81,0.25)' : (GROUP_VISUALS[opt.value] || {}).color || '#ccc'}; border-radius:${dotRadius};"></span>`
        : '';
      return `<button type="button" class="chip-side ${active ? 'chip-side--active' : ''}" data-value="${escapeHtml(opt.value)}">${dot}<span>${escapeHtml(opt.label)}</span></button>`;
    })
    .join('');
  container.querySelectorAll('.chip-side').forEach((btn) => {
    btn.addEventListener('click', () => onToggle(btn.dataset.value));
  });
}

// Multi-select dropdown used for County and Medium at every width (compact
// filter card and wide-layout sidebar alike): a button showing a summary
// ("All counties" / "Howard County" / "3 selected") that opens a checkbox
// list. A native <select multiple> would work too, but renders as an
// unfamiliar, cramped list on iOS rather than a clean dropdown.
//
// `isOpen` reflects state.openFilterPanel at render time. `setOpen` writes
// back to that same shared value and re-renders — since only one panel can
// ever be the open one, opening this one always closes the other, and a
// checkbox change (which calls onToggle, not setOpen) leaves it untouched.
function filterMultiSelect(container, options, activeValues, onToggle, isOpen, setOpen) {
  const allLabel = options.find((opt) => opt.value === 'all').label;
  const realOptions = options.filter((opt) => opt.value !== 'all');
  const summary =
    activeValues.length === 0 ? allLabel : activeValues.length === 1 ? activeValues[0] : `${activeValues.length} selected`;

  container.innerHTML = `
    <button type="button" class="filter-multiselect__btn">${escapeHtml(summary)}</button>
    <div class="filter-multiselect__panel" ${isOpen ? '' : 'hidden'}>
      ${activeValues.length > 0 ? '<button type="button" class="filter-multiselect__clear">Clear</button>' : ''}
      ${realOptions
        .map(
          (opt) =>
            `<label class="filter-multiselect__option"><input type="checkbox" value="${escapeHtml(opt.value)}" ${activeValues.includes(opt.value) ? 'checked' : ''}><span>${escapeHtml(opt.label)}</span></label>`
        )
        .join('')}
    </div>
  `;

  const btn = container.querySelector('.filter-multiselect__btn');
  const panel = container.querySelector('.filter-multiselect__panel');

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(!isOpen);
  });

  panel.querySelectorAll('input[type="checkbox"]').forEach((checkbox) => {
    checkbox.addEventListener('change', () => onToggle(checkbox.value));
  });

  const clearBtn = panel.querySelector('.filter-multiselect__clear');
  if (clearBtn) clearBtn.addEventListener('click', () => onToggle('all'));
}

// Closes the open filter-multiselect panel (if any) on a click/tap outside
// it. A click inside the OTHER (closed) filter-multiselect also counts as
// "outside" here — that's what lets tapping County's button close an
// already-open Medium panel, matching the mutual-exclusion in setOpen above.
// Each dropdown exists twice (compact filter card + wide-layout sidebar, only
// one visible at a time), so either copy counts as "inside."
function wireFilterMultiSelectClose() {
  document.addEventListener('click', (e) => {
    if (!state.openFilterPanel) return;
    const openContainers = {
      county: [el.chipsCounty, el.chipsCountySide],
      medium: [el.chipsMedium, el.chipsMediumSide],
      accessibility: [el.chipsAccess, el.chipsAccessSide],
    }[state.openFilterPanel] || [];
    if (openContainers.includes(e.target.closest('.filter-multiselect'))) return;
    state.openFilterPanel = null;
    renderChips();
  });
}

function renderChips() {
  const groupTypes = uniqueSorted(state.all.map((a) => a.groupType));
  const counties = uniqueSorted(state.all.map((a) => a.county));
  const mediums = uniqueSorted(state.all.flatMap(artistMedia));

  const groupOptions = [{ value: 'all', label: 'All types' }, ...groupTypes.map((g) => ({ value: g, label: g }))];
  const countyOptions = [{ value: 'all', label: 'All counties' }, ...counties.map((c) => ({ value: c, label: c }))];
  const mediumOptions = [{ value: 'all', label: 'All media' }, ...mediums.map((m) => ({ value: m, label: m }))];

  const toggleGroupType = (value) => {
    if (value === 'all') {
      state.filters.groupType = [];
    } else {
      const set = new Set(state.filters.groupType);
      if (set.has(value)) set.delete(value);
      else {
        set.add(value);
        track('Use Filter', { filter: 'group type', choice: value });
      }
      state.filters.groupType = [...set];
    }
    renderChips();
    render();
  };
  const toggleCounty = (value) => {
    if (value === 'all') {
      state.filters.county = [];
    } else {
      const set = new Set(state.filters.county);
      if (set.has(value)) set.delete(value);
      else {
        set.add(value);
        track('Use Filter', { filter: 'county', choice: value });
      }
      state.filters.county = [...set];
    }
    renderChips();
    render();
  };
  const toggleMedium = (value) => {
    if (value === 'all') {
      state.filters.medium = [];
    } else {
      const set = new Set(state.filters.medium);
      if (set.has(value)) set.delete(value);
      else {
        set.add(value);
        track('Use Filter', { filter: 'medium', choice: value });
      }
      state.filters.medium = [...set];
    }
    renderChips();
    render();
  };

  const accessOptions = [
    { value: 'all', label: 'Any accessibility' },
    ...ACCESSIBILITY_OPTIONS.map((o) => ({ value: o.value, label: o.value })),
  ];
  const toggleAccess = (value) => {
    if (value === 'all') {
      state.filters.accessibility = [];
    } else {
      const set = new Set(state.filters.accessibility);
      if (set.has(value)) set.delete(value);
      else {
        set.add(value);
        track('Use Filter', { filter: 'accessibility', choice: value });
      }
      state.filters.accessibility = [...set];
    }
    renderChips();
    render();
  };
  const dayOptions = [
    { value: 'all', label: 'All days' },
    { value: 'Saturday', label: 'Saturday' },
    { value: 'Sunday', label: 'Sunday' },
  ];
  const pickDay = (value) => {
    if (state.filters.day === value) return;
    state.filters.day = value;
    if (value !== 'all') track('Use Filter', { filter: 'day', choice: value });
    renderChips();
    render();
  };
  const setCountyOpen = (open) => {
    state.openFilterPanel = open ? 'county' : null;
    renderChips();
  };
  const setMediumOpen = (open) => {
    state.openFilterPanel = open ? 'medium' : null;
    renderChips();
  };
  const setAccessOpen = (open) => {
    state.openFilterPanel = open ? 'accessibility' : null;
    renderChips();
  };
  const countyOpen = state.openFilterPanel === 'county';
  const mediumOpen = state.openFilterPanel === 'medium';
  const accessOpen = state.openFilterPanel === 'accessibility';

  chipSingle(el.chipsDay, dayOptions, state.filters.day, pickDay, 'chip');
  chipSingle(el.chipsDaySide, dayOptions, state.filters.day, pickDay, 'chip-side');
  el.newOnly.checked = state.filters.newOnly;
  el.newOnlySide.checked = state.filters.newOnly;
  chipRowMulti(el.chipsGroup, groupOptions, state.filters.groupType, toggleGroupType);
  updateChipRowFade();
  filterMultiSelect(el.chipsCounty, countyOptions, state.filters.county, toggleCounty, countyOpen, setCountyOpen);
  filterMultiSelect(el.chipsMedium, mediumOptions, state.filters.medium, toggleMedium, mediumOpen, setMediumOpen);
  filterMultiSelect(el.chipsAccess, accessOptions, state.filters.accessibility, toggleAccess, accessOpen, setAccessOpen);

  chipColMulti(el.chipsGroupSide, groupOptions, state.filters.groupType, toggleGroupType, { withDots: true });
  filterMultiSelect(el.chipsCountySide, countyOptions, state.filters.county, toggleCounty, countyOpen, setCountyOpen);
  filterMultiSelect(el.chipsMediumSide, mediumOptions, state.filters.medium, toggleMedium, mediumOpen, setMediumOpen);
  filterMultiSelect(el.chipsAccessSide, accessOptions, state.filters.accessibility, toggleAccess, accessOpen, setAccessOpen);
  renderFiltersToggle();
  renderSidebarSections();
}

function sidebarSectionCounts() {
  const { groupType, county, medium, accessibility, day } = state.filters;
  return {
    day: day !== 'all' ? 1 : 0,
    group: groupType.length,
    county: county.length,
    medium: medium.length,
    accessibility: accessibility.length,
  };
}

// Collapsed sections still show how many filters are on inside them, so an
// active filter is never hidden from view.
function renderSidebarSections() {
  const counts = sidebarSectionCounts();
  document.querySelectorAll('[data-sidebar-section]').forEach((section) => {
    const key = section.dataset.sidebarSection;
    const open = state.sidebarSections[key];
    const toggle = section.querySelector('.chip-filters__label--toggle');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.querySelector('.section-count').textContent = counts[key] ? `(${counts[key]})` : '';
    section.querySelector('.sidebar-section__body').hidden = !open;
  });
}

function wireSidebarSections() {
  document.querySelectorAll('[data-sidebar-section]').forEach((section) => {
    const key = section.dataset.sidebarSection;
    section.querySelector('.chip-filters__label--toggle').addEventListener('click', () => {
      state.sidebarSections[key] = !state.sidebarSections[key];
      // A dropdown can't stay open once its section is collapsed.
      if (!state.sidebarSections[key] && state.openFilterPanel === key) state.openFilterPanel = null;
      renderChips();
    });
  });
}

// Search is always visible, so it isn't counted; this is everything inside
// the collapsible panel.
function activeFilterCount() {
  const { groupType, county, medium, accessibility, day, newOnly } = state.filters;
  return groupType.length + county.length + medium.length + accessibility.length + (day !== 'all' ? 1 : 0) + (newOnly ? 1 : 0);
}

function renderFiltersToggle() {
  const count = activeFilterCount();
  el.filtersToggleLabel.textContent = `${state.filtersOpen ? 'Hide' : 'Show'} filters${count ? ` (${count})` : ''}`;
  el.filtersToggle.classList.toggle('filters-toggle--active', count > 0);
  el.filtersToggle.classList.toggle('filters-toggle--open', state.filtersOpen);
  el.filtersToggle.setAttribute('aria-expanded', state.filtersOpen ? 'true' : 'false');
  el.filtersPanel.hidden = !state.filtersOpen;
}

// The "saved only on this device" note at the top of My Day can be closed
// for good (remembered on this device); the share panel repeats its key tip.
function wirePlanNote() {
  if (localStorage.getItem(PLAN_NOTE_DISMISSED_KEY)) el.planNote.hidden = true;
  el.planNoteClose.addEventListener('click', () => {
    localStorage.setItem(PLAN_NOTE_DISMISSED_KEY, '1');
    el.planNote.hidden = true;
  });
}

function wireFiltersToggle() {
  el.filtersToggle.addEventListener('click', () => {
    state.filtersOpen = !state.filtersOpen;
    // Closing the panel also closes any open County/Medium dropdown inside it.
    if (!state.filtersOpen) state.openFilterPanel = null;
    renderChips();
    // The Group Type row's scroll fade can't be measured while hidden.
    updateChipRowFade();
  });
}

// ---------- list view ----------

// The cards, with a heading before each type ("Artists (21)", "Museums (8)").
// Headings only appear when the list holds more than one type, so a list
// filtered down to a single type isn't labeled redundantly.
function directoryHtml(filtered) {
  const types = new Set(filtered.map((a) => a.groupType));
  if (types.size < 2) return filtered.map(cardTemplate).join('');
  const counts = new Map();
  filtered.forEach((a) => counts.set(a.groupType, (counts.get(a.groupType) || 0) + 1));
  let currentType = null;
  return filtered
    .map((artist) => {
      let heading = '';
      if (artist.groupType !== currentType) {
        currentType = artist.groupType;
        const label = DIRECTORY_TYPE_HEADINGS[currentType] || currentType;
        heading = `<h2 class="list-group-heading">${escapeHtml(label)} <span class="list-group-heading__count">${counts.get(currentType)}</span></h2>`;
      }
      return heading + cardTemplate(artist);
    })
    .join('');
}

// Bumped whenever state.all is replaced with new data (fresh fetch or
// cached fallback) — part of renderList's rebuild signature below.
let artistDataVersion = 0;
let lastRenderedGridSignature = null;

// Rebuilding the grid recreates every card's <img> tags from scratch,
// which abandons and restarts any photo still mid-download — on weak
// signal, repeated interruptions like this (e.g. switching to Map and
// back, which re-renders the grid even though it's just being hidden)
// can leave a photo's request perpetually restarted and never actually
// completing. Skipping the rebuild when nothing that affects the grid's
// content has actually changed avoids disturbing in-flight loads.
function renderList(filtered, { force = false } = {}) {
  const resultCountText = `${filtered.length} listing${filtered.length === 1 ? '' : 's'}`;
  el.resultCount.textContent = resultCountText;
  el.resultCountSide.textContent = resultCountText;

  if (filtered.length === 0) {
    el.grid.innerHTML = '<p class="status-message">No stops match those filters. Try widening your search.</p>';
    lastRenderedGridSignature = null;
    return;
  }

  const signature = [
    artistDataVersion,
    filtered.map((a) => a.id).join(','),
    state.plan.map((p) => p.id).sort().join(','),
  ].join('|');
  if (!force && signature === lastRenderedGridSignature) {
    return;
  }
  lastRenderedGridSignature = signature;

  el.grid.innerHTML = directoryHtml(filtered);
  wireGalleryScrollSync(el.grid);
}

// ---------- map view ----------

function renderMapLegend() {
  el.mapLegendGrid.innerHTML = Object.keys(GROUP_VISUALS)
    .map((label) => {
      const v = GROUP_VISUALS[label];
      return `
        <div class="map-legend__item">
          <span class="map-legend__swatch" style="background:${v.color}; border-radius:${v.radius};">
            <svg width="14" height="14" viewBox="0 0 20 20" fill="${v.ink}" aria-hidden="true"><path d="${v.icon}"></path></svg>
          </span>
          <span>${escapeHtml(label)}</span>
        </div>
      `;
    })
    .join('');
}

// ---------- distance helper (real coordinates, straight-line only) ----------

function haversineMiles(lat1, lon1, lat2, lon2) {
  const R = 3958.8;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function distanceNote(prevArtist, artist) {
  if (!prevArtist) return '';
  const lat1 = parseFloat(prevArtist.latitude);
  const lng1 = parseFloat(prevArtist.longitude);
  const lat2 = parseFloat(artist.latitude);
  const lng2 = parseFloat(artist.longitude);
  if (![lat1, lng1, lat2, lng2].every(Number.isFinite)) return '';
  const miles = haversineMiles(lat1, lng1, lat2, lng2);
  return `~${miles.toFixed(1)} mi straight-line from ${displayName(prevArtist)}`;
}

// ---------- plan (My Day) view ----------

function dayStops(day) {
  return state.plan
    .filter((p) => p.day === day)
    .map((p) => findArtist(p.id))
    .filter(Boolean);
}

// Swaps a stop with its same-day neighbor in `state.plan`. Neighbors of the
// other day may sit between them in the raw array (both days share one
// list), so this walks past those rather than assuming adjacency.
function moveStop(id, direction) {
  const plan = state.plan;
  const indexA = plan.findIndex((p) => p.id === id);
  if (indexA === -1) return;
  const day = plan[indexA].day;
  let indexB = indexA + direction;
  while (indexB >= 0 && indexB < plan.length && plan[indexB].day !== day) {
    indexB += direction;
  }
  if (indexB < 0 || indexB >= plan.length) return;
  [plan[indexA], plan[indexB]] = [plan[indexB], plan[indexA]];
  savePlanToStorage();
  render();
}

function planStopRow(artist, index, prevArtist, day, total) {
  const otherDay = day === 'Saturday' ? 'Sunday' : 'Saturday';
  const note = distanceNote(prevArtist, artist);
  return `
    <div class="plan-stop">
      <div class="plan-stop__order">
        <button type="button" class="reorder-btn" data-move-id="${artist.id}" data-move-dir="-1" aria-label="Move up" ${index === 0 ? 'disabled' : ''}>▲</button>
        <div class="plan-stop__num">${index + 1}</div>
        <button type="button" class="reorder-btn" data-move-id="${artist.id}" data-move-dir="1" aria-label="Move down" ${index === total - 1 ? 'disabled' : ''}>▼</button>
      </div>
      <div class="plan-stop__body">
        <div class="plan-stop__name" data-open-detail="${artist.id}">${escapeHtml(displayName(artist))}</div>
        <div class="plan-stop__meta">${escapeHtml(artist.groupType)} · ${escapeHtml(artist.county || '')} · ${escapeHtml(artist.aosTourDays || '')}</div>
        ${note ? `<div class="plan-stop__drive">${escapeHtml(note)}</div>` : ''}
      </div>
      <div class="plan-stop__actions">
        ${artist.studioAddress ? `<a class="swap-btn" href="${escapeHtml(directionsUrl(artist.studioAddress))}" target="_blank" rel="noopener" data-track-directions="my day stop">Directions</a>` : ''}
        <button type="button" class="swap-btn" data-swap-id="${artist.id}" data-swap-to="${otherDay}">Move to ${otherDay === 'Saturday' ? 'Sat' : 'Sun'}</button>
        <button type="button" class="remove-btn" data-remove-id="${artist.id}">Remove</button>
      </div>
    </div>
  `;
}

function buildShareUrl(day, ids) {
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('shareDay', day);
  url.searchParams.set('stops', ids.join(','));
  return url.toString();
}

function itineraryText(day, stops) {
  const lines = [`My AOS Tour plan for ${day}:`, ''];
  stops.forEach((s, i) => {
    lines.push(`${i + 1}. ${displayName(s)} — ${s.county || ''} — ${s.aosTourDays || ''}`);
  });
  return lines.join('\n');
}

// Draws a branded snapshot of the day's itinerary onto a canvas, so it can
// be shared as an actual image instead of plain text — messaging apps don't
// generate rich previews for arbitrary links, so text-only sharing has no
// visual at all.
function renderItineraryCanvas(day, stops) {
  const width = 800;
  const headerHeight = 130;
  const rowHeight = 88;
  const footerHeight = 60;
  const height = headerHeight + stops.length * rowHeight + footerHeight;
  const scale = window.devicePixelRatio || 1;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  ctx.fillStyle = '#f7f7f7';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#253551';
  ctx.fillRect(0, 0, width, headerHeight);
  ctx.fillStyle = '#fad62a';
  ctx.font = '700 13px Helvetica, Arial, sans-serif';
  ctx.fillText('ARTIST OPEN STUDIOS TOUR 2027', 32, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = "700 32px 'Jost', Helvetica, Arial, sans-serif";
  ctx.fillText(`My Day — ${day}`, 32, 78);
  ctx.fillStyle = '#fad62a';
  ctx.font = "400 15px 'Poppins', Helvetica, Arial, sans-serif";
  ctx.fillText(`${stops.length} stop${stops.length === 1 ? '' : 's'} planned`, 32, 105);

  let y = headerHeight;
  stops.forEach((s, i) => {
    const v = GROUP_VISUALS[s.groupType] || GROUP_VISUALS.Artist;

    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#f0f0f0';
    ctx.fillRect(0, y, width, rowHeight);

    ctx.fillStyle = v.color;
    ctx.beginPath();
    ctx.arc(64, y + rowHeight / 2, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = v.ink;
    ctx.font = "700 17px 'Jost', Helvetica, Arial, sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), 64, y + rowHeight / 2 + 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = '#253551';
    ctx.font = "700 21px 'Jost', Helvetica, Arial, sans-serif";
    ctx.fillText(displayName(s), 106, y + 38);

    ctx.fillStyle = 'rgba(37, 53, 81, 0.75)';
    ctx.font = "400 14px 'Poppins', Helvetica, Arial, sans-serif";
    const meta = [s.groupType, s.county, s.aosTourDays].filter(Boolean).join('  ·  ');
    ctx.fillText(meta, 106, y + 62);

    y += rowHeight;
  });

  ctx.fillStyle = '#253551';
  ctx.fillRect(0, y, width, footerHeight);
  ctx.fillStyle = '#fad62a';
  ctx.font = "600 14px 'Poppins', Helvetica, Arial, sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText(`Plan your own day at ${location.host}`, width / 2, y + footerHeight / 2 + 5);
  ctx.textAlign = 'left';

  return canvas;
}

// Shares the itinerary as an actual image file via the native share sheet
// when the platform supports sharing files (modern iOS/Android); otherwise
// falls back to downloading the image so it can be attached manually.
async function shareItineraryImage(day, stops, link) {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch (err) {
      // Font loading is best-effort — draw with fallback fonts if it fails.
    }
  }
  const canvas = renderItineraryCanvas(day, stops);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return;
  const file = new File([blob], `my-day-${day.toLowerCase()}.png`, { type: 'image/png' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: `My AOS Tour plan — ${day}`,
        text: `${itineraryText(day, stops)}\n${link}`,
      });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.warn('Image share failed, falling back to download:', err);
    }
  }

  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `my-day-${day.toLowerCase()}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function renderSharePanel(day, stops) {
  if (!state.share) {
    el.sharePanel.hidden = true;
    el.sharePanel.innerHTML = '';
    return;
  }
  el.sharePanel.hidden = false;
  const link = buildShareUrl(day, stops.map((s) => s.id));
  const text = itineraryText(day, stops);
  const smsHref = `sms:?&body=${encodeURIComponent(text + '\n' + link)}`;
  const canNativeShare = typeof navigator.share === 'function';

  el.sharePanel.innerHTML = `
    <div class="share-panel__header">
      <div class="share-panel__title">Share ${escapeHtml(day)}</div>
      <button type="button" class="link-btn link-btn--red" id="share-close">Close</button>
    </div>
    <div class="share-panel__link-row">
      <span class="share-panel__link" id="share-link-text">${escapeHtml(link)}</span>
      <button type="button" class="copy-btn ${state.copied ? 'copy-btn--done' : ''}" id="share-copy-btn">${state.copied ? 'Copied' : 'Copy'}</button>
    </div>
    <div class="share-panel__tiles">
      <button type="button" class="share-tile" id="share-image">Share Image</button>
      <a class="share-tile" href="${smsHref}">Text</a>
      <button type="button" class="share-tile" id="share-email-toggle">Email</button>
      <button type="button" class="share-tile" id="share-print">Print</button>
      ${canNativeShare ? '<button type="button" class="share-tile" id="share-more">More…</button>' : '<span class="share-tile share-tile--disabled">More…</span>'}
    </div>
    ${state.emailOpen ? `
      <div class="share-panel__email">
        <div class="share-panel__email-title">Email me my itinerary</div>
        <div class="share-panel__email-row">
          <input type="email" id="share-email-input" placeholder="you@example.com" value="${escapeHtml(state.email)}">
          <button type="button" class="email-send-btn ${state.emailSent ? 'email-send-btn--sent' : ''}" id="share-email-send">${state.emailSent ? 'Opened' : 'Send'}</button>
        </div>
        ${state.emailSent ? '<div class="share-panel__sent-note">Your email app should have opened with the itinerary ready to send.</div>' : ''}
      </div>
    ` : ''}
    <div class="share-panel__note">${state.incomingShare ? '' : (navigator.onLine ? `Anyone with this link can see your ${stops.length} ${day} stop${stops.length === 1 ? '' : 's'} in this order.` : 'Offline — the link still works once you have signal.')}</div>
    ${state.incomingShare ? '' : '<div class="share-panel__note">To see this plan on another device, send this link to yourself.</div>'}
  `;

  document.getElementById('share-close').addEventListener('click', () => {
    state.share = false;
    render();
  });
  document.getElementById('share-image').addEventListener('click', (e) => {
    track('Share My Day', { method: 'image' });
    const btn = e.currentTarget;
    const original = btn.textContent;
    btn.textContent = 'Preparing…';
    btn.disabled = true;
    shareItineraryImage(day, stops, link).finally(() => {
      btn.textContent = original;
      btn.disabled = false;
    });
  });
  document.getElementById('share-copy-btn').addEventListener('click', async () => {
    track('Share My Day', { method: 'copy link' });
    try {
      await navigator.clipboard.writeText(link);
    } catch (err) {
      console.warn('Clipboard write failed:', err);
      window.prompt('Copy this link:', link);
    }
    state.copied = true;
    render();
  });
  document.getElementById('share-email-toggle').addEventListener('click', () => {
    state.emailOpen = !state.emailOpen;
    state.emailSent = false;
    render();
  });
  document.getElementById('share-print').addEventListener('click', () => {
    track('Share My Day', { method: 'print' });
    window.print();
  });
  const textTile = el.sharePanel.querySelector('a.share-tile');
  if (textTile) textTile.addEventListener('click', () => track('Share My Day', { method: 'text' }));
  const moreBtn = document.getElementById('share-more');
  if (moreBtn) {
    moreBtn.addEventListener('click', () => {
      track('Share My Day', { method: 'more' });
      navigator.share({ title: `My AOS Tour plan — ${day}`, text, url: link }).catch(() => {});
    });
  }
  if (state.emailOpen) {
    const emailInput = document.getElementById('share-email-input');
    emailInput.addEventListener('input', (e) => {
      state.email = e.target.value;
      state.emailSent = false;
    });
    document.getElementById('share-email-send').addEventListener('click', () => {
      track('Share My Day', { method: 'email' });
      const subject = encodeURIComponent(`My AOS Tour plan — ${day}`);
      const body = encodeURIComponent(text + '\n\n' + link);
      const to = encodeURIComponent(state.email || '');
      window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
      state.emailSent = true;
      render();
    });
  }
}

function renderPlanView() {
  const day = state.planDay;
  const stops = dayStops(day);
  const satCount = dayStops('Saturday').length;
  const sunCount = dayStops('Sunday').length;

  el.planTitle.textContent = day;
  el.planSummary.textContent = `${stops.length} stop${stops.length === 1 ? '' : 's'} planned`;
  el.dayTabSat.textContent = `Saturday (${satCount})`;
  el.dayTabSun.textContent = `Sunday (${sunCount})`;
  el.dayTabSat.classList.toggle('day-tabs__btn--active', day === 'Saturday');
  el.dayTabSun.classList.toggle('day-tabs__btn--active', day === 'Sunday');

  renderPlanMap(stops);
  renderPlanRoute(day, stops);

  const shareBanner = state.incomingShare
    ? `
      <div class="share-incoming">
        <div>Someone shared a ${state.incomingShare.day} plan with ${state.incomingShare.ids.length} stop${state.incomingShare.ids.length === 1 ? '' : 's'} with you.</div>
        <div class="share-incoming__actions">
          <button type="button" class="add-btn" id="share-incoming-add">Add all to my day</button>
          <button type="button" class="link-btn" id="share-incoming-dismiss">Dismiss</button>
        </div>
      </div>
    `
    : '';

  if (stops.length === 0) {
    el.planStops.innerHTML = shareBanner;
    el.planEmpty.hidden = false;
    el.planEmptyTitle.textContent = day === 'Saturday' ? 'Saturday is wide open' : 'Sunday is wide open';
  } else {
    el.planEmpty.hidden = true;
    el.planStops.innerHTML = shareBanner + stops.map((s, i) => planStopRow(s, i, i > 0 ? stops[i - 1] : null, day, stops.length)).join('');
  }

  if (state.incomingShare) {
    const addBtn = document.getElementById('share-incoming-add');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        const share = state.incomingShare;
        track('Add Shared Stops', { day: share.day });
        share.ids.forEach((id) => {
          if (!isInPlan(id) && findArtist(id)) {
            state.plan.push({ id, day: share.day });
          }
        });
        state.incomingShare = null;
        savePlanToStorage();
        clearShareParamsFromUrl();
        render();
      });
    }
    const dismissBtn = document.getElementById('share-incoming-dismiss');
    if (dismissBtn) {
      dismissBtn.addEventListener('click', () => {
        state.incomingShare = null;
        clearShareParamsFromUrl();
        render();
      });
    }
  }

  renderSharePanel(day, stops);
}

function clearShareParamsFromUrl() {
  const url = new URL(window.location.href);
  url.searchParams.delete('shareDay');
  url.searchParams.delete('stops');
  window.history.replaceState({}, '', url.toString());
}

// ---------- detail overlay ----------

function openDetail(id) {
  const artist = findArtist(id);
  if (artist) track('View Listing', { type: artist.groupType, name: displayName(artist) });
  state.detailId = id;
  render();
}

function closeDetail() {
  state.detailId = null;
  clearArtistParamFromUrl();
  render();
}

function clearArtistParamFromUrl() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('artist')) return;
  url.searchParams.delete('artist');
  window.history.replaceState({}, '', url.toString());
}

function detailShareUrl(id) {
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('artist', id);
  return url.toString();
}

async function shareDetailLink(artist, button) {
  track('Share Listing', { type: artist.groupType });
  const url = detailShareUrl(artist.id);
  if (navigator.share) {
    try {
      await navigator.share({ title: displayName(artist), url });
    } catch (err) {
      // Cancelled — nothing to do.
    }
    return;
  }
  try {
    await navigator.clipboard.writeText(url);
  } catch (err) {
    window.prompt('Copy this link:', url);
    return;
  }
  const original = button.innerHTML;
  button.innerHTML = '✓';
  setTimeout(() => {
    button.innerHTML = original;
  }, 1500);
}

// Previous/Next on the detail page walk the directory list as the visitor is
// currently seeing it (same filters, search, and alphabetical order). A
// listing that isn't in that list (opened from a shared link, say) has no
// neighbors, so the buttons are hidden for it.
function detailNeighbors() {
  const list = applyFilters();
  const index = list.findIndex((a) => a.id === state.detailId);
  if (index === -1 || list.length < 2) return null;
  return { prev: list[index - 1] || null, next: list[index + 1] || null };
}

function renderDetailNav() {
  const neighbors = detailNeighbors();
  el.detailNav.hidden = !neighbors;
  if (!neighbors) return;
  el.detailPrev.disabled = !neighbors.prev;
  el.detailNext.disabled = !neighbors.next;
  el.detailPrevName.textContent = neighbors.prev ? displayName(neighbors.prev) : '';
  el.detailNextName.textContent = neighbors.next ? displayName(neighbors.next) : '';
}

function goToNeighbor(direction) {
  const neighbors = detailNeighbors();
  const target = neighbors && (direction === 'next' ? neighbors.next : neighbors.prev);
  if (!target) return;
  track('Browse Listing', { direction });
  // A ?artist= link would otherwise reopen the first listing on reload.
  clearArtistParamFromUrl();
  openDetail(target.id);
  el.detailOverlay.scrollTop = 0;
}

function wirePlanRoute() {
  el.planRouteLink.addEventListener('click', () => {
    track('Get Day Directions', { day: el.planRouteLink.dataset.day, stops: el.planRouteLink.dataset.stops });
  });
}

function wireDetailNav() {
  el.detailPrev.addEventListener('click', () => goToNeighbor('prev'));
  el.detailNext.addEventListener('click', () => goToNeighbor('next'));
  // Arrow keys on desktop — but never while something else owns them: the
  // photo lightbox, the day picker, a text field, or the photo strip.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (state.detailId === null || state.lightbox || state.pending !== null) return;
    if (e.target.closest && e.target.closest('input, textarea, select, .gallery__track')) return;
    goToNeighbor(e.key === 'ArrowRight' ? 'next' : 'prev');
  });
}

// Back / Share / Add to My Day float over the photo and stay pinned at the top
// of the screen while the page scrolls, so the main action is never a long
// scroll away. Once the photo has scrolled out from under them they get a
// solid bar so they stay readable over the text.
function renderDetailTopbar(inPlan) {
  el.detailAddTop.textContent = inPlan ? '✓ In My Day' : '+ Add to My Day';
  el.detailAddTop.classList.toggle('detail-topbar__add--active', inPlan);
  el.detailAddTop.setAttribute('aria-label', inPlan ? 'In My Day — tap to remove' : 'Add to My Day');
  updateDetailTopbarSolid();
}

function updateDetailTopbarSolid() {
  const solid = el.detailOverlay.scrollTop > el.detailPhoto.offsetHeight - 64;
  el.detailTopbar.classList.toggle('detail-topbar--solid', solid);
}

function wireDetailTopbar() {
  el.detailShare.addEventListener('click', (e) => {
    const artist = state.detailId !== null ? findArtist(state.detailId) : null;
    if (artist) shareDetailLink(artist, e.currentTarget);
  });
  el.detailAddTop.addEventListener('click', () => {
    if (state.detailId !== null) requestAdd(state.detailId);
  });
  el.detailOverlay.addEventListener('scroll', updateDetailTopbarSolid, { passive: true });
}

function renderDetail() {
  const artist = state.detailId !== null ? findArtist(state.detailId) : null;
  el.detailOverlay.hidden = !artist;
  if (!artist) {
    el.detailBody.innerHTML = '';
    el.detailPhoto.innerHTML = '';
    return;
  }
  renderDetailNav();

  const name = displayName(artist);
  const imageUrls = artist.imageUrls || [];
  const { memberNames, media } = listingMeta(artist);
  const inPlan = isInPlan(artist.id);

  el.detailPhoto.classList.toggle('detail-overlay__photo--contain', usesContainPhoto(artist.groupType));
  el.detailPhoto.innerHTML = `
    ${photoMarkup(imageUrls.slice(0, 1), name)}
  `;
  renderDetailTopbar(inPlan);

  const socialLinks = (artist.socialLinks || []).filter((url) => safeHref(url));
  const websiteHref = safeHref(artist.website);
  const hasUrl = (text) => /https?:\/\/|www\.[a-z0-9]/i.test(text || '');
  const bioHasLink = hasUrl(artist.artistBio) || hasUrl(memberNames.join(', ')) || hasUrl(artist.directionsNotes) || hasUrl(artist.accessibilityNotes);

  el.detailBody.innerHTML = `
    <button type="button" class="link-btn detail-back-link" data-back-to-directory="1">← Back to Directory</button>
    <div class="card__tags">
      ${groupBadgeHtml(artist.groupType, { inline: true })}
      <span class="tag-solid">${escapeHtml(artist.county || '')}</span>
    </div>
    ${artist.veteranLabel ? `<span class="status-ribbon">${escapeHtml(artist.veteranLabel)}</span>` : ''}
    <h2 class="detail-name">${escapeHtml(name)}</h2>
    ${artist.artistBio ? `<div class="detail-bio">${paragraphsHtml(artist.artistBio, 'detail-bio__para', linkifyText)}</div>` : ''}
    ${memberNames.length ? `<p class="card__members"><strong>Artists:</strong> ${linkifyText(memberNames.join(', '))}</p>` : ''}
    ${media.length ? `<div class="detail-section"><div class="detail-section__label">Media</div><p>${escapeHtml(media.join(', '))}</p></div>` : ''}
    <div class="detail-section"><div class="detail-section__label">AOS Tour Days</div><p>${escapeHtml(artist.aosTourDays || 'Not provided')}</p></div>
    ${artist.studioAddress ? `<div class="detail-section"><div class="detail-section__label">Address</div><p>${escapeHtml(artist.studioAddress)}</p><a class="directions-btn" href="${escapeHtml(directionsUrl(artist.studioAddress))}" target="_blank" rel="noopener" data-track-directions="listing">Get Directions</a></div>` : ''}
    ${artist.directionsNotes ? `<div class="detail-section"><div class="detail-section__label">Directions</div>${paragraphsHtml(artist.directionsNotes, 'keep-line-breaks', linkifyText)}</div>` : ''}
    <div class="detail-section"><div class="detail-section__label">Phone</div><p>${artist.phone ? `<a href="tel:${escapeHtml(artist.phone)}">${escapeHtml(artist.phone)}</a>` : 'Not provided'}</p></div>
    ${artist.website ? `<div class="detail-section"><div class="detail-section__label">Website</div><p>${websiteHref ? `<a href="${escapeHtml(websiteHref)}" target="_blank" rel="noopener">${escapeHtml(artist.website)}</a>` : escapeHtml(artist.website)}</p></div>` : ''}
    ${socialLinks.length ? `<div class="detail-section"><div class="detail-section__label">Social Media</div><div class="detail-social-links">${socialLinks.map((url) => `<a href="${escapeHtml(safeHref(url))}" target="_blank" rel="noopener" class="detail-social-link">${escapeHtml(socialPlatformLabel(url))} ↗</a>`).join('')}</div></div>` : ''}
    ${(artist.studioAddress || artist.website || socialLinks.length || bioHasLink) ? '<p class="detail-external-note">Website and directions open in a browser view — tap the X to come back. Social links may open their app instead — swipe up or use your app switcher.</p>' : ''}
    ${artist.accessibilityNotes ? `<div class="detail-section"><div class="detail-section__label">Accessibility Options</div>${paragraphsHtml(spaceAccessibilityNotes(artist.accessibilityNotes), 'keep-line-breaks', linkifyText)}</div>` : ''}
    ${photoGalleryHtml(imageUrls, name)}
  `;
}

// ---------- add-to-day picker ----------

function requestAdd(id) {
  if (isInPlan(id)) {
    state.plan = state.plan.filter((p) => p.id !== id);
    savePlanToStorage();
    render();
    return;
  }
  state.pending = id;
  render();
}

function commitDay(day) {
  if (state.pending === null) return;
  const added = findArtist(state.pending);
  track('Add to My Day', { type: added ? added.groupType : 'unknown', name: added ? displayName(added) : 'unknown', day });
  state.plan = state.plan.concat({ id: state.pending, day });
  state.planDay = day;
  state.pending = null;
  savePlanToStorage();
  render();
}

function renderPicker() {
  const artist = state.pending !== null ? findArtist(state.pending) : null;
  el.pickerModal.hidden = !artist;
  if (!artist) return;
  el.pickerNote.textContent = `Add ${displayName(artist)} to Saturday or Sunday?`;
  el.pickerSat.textContent = 'Saturday';
  el.pickerSun.textContent = 'Sunday';
}

// ---------- photo lightbox ----------

function openLightbox(urls, index) {
  if (!urls.length) return;
  state.lightbox = { urls, index };
  renderLightbox();
}

function closeLightbox() {
  state.lightbox = null;
  renderLightbox();
}

function moveLightbox(delta) {
  if (!state.lightbox) return;
  const { urls, index } = state.lightbox;
  state.lightbox = { urls, index: (index + delta + urls.length) % urls.length };
  renderLightbox();
}

function renderLightbox() {
  const lb = state.lightbox;
  el.lightbox.hidden = !lb;
  if (!lb) return;
  el.lightboxImg.src = lb.urls[lb.index];
  const multiple = lb.urls.length > 1;
  el.lightboxPrev.hidden = !multiple;
  el.lightboxNext.hidden = !multiple;
  el.lightboxCount.textContent = multiple ? `${lb.index + 1} / ${lb.urls.length}` : '';
}

function wireLightbox() {
  el.lightboxClose.addEventListener('click', closeLightbox);
  el.lightboxPrev.addEventListener('click', () => moveLightbox(-1));
  el.lightboxNext.addEventListener('click', () => moveLightbox(1));
  // Tapping the dark backdrop (not the photo or the controls) closes it.
  el.lightbox.addEventListener('click', (e) => {
    if (e.target === el.lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (!state.lightbox) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') moveLightbox(-1);
    else if (e.key === 'ArrowRight') moveLightbox(1);
  });

  // Swipe left/right to browse. Tracked on touchstart/touchend rather than
  // touchmove, since we only need the net direction once the gesture ends,
  // not a live-dragging effect.
  let touchStartX = null;
  let touchStartY = null;
  el.lightbox.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.changedTouches[0].clientX;
      touchStartY = e.changedTouches[0].clientY;
    },
    { passive: true }
  );
  el.lightbox.addEventListener(
    'touchend',
    (e) => {
      if (touchStartX === null) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      touchStartX = null;
      touchStartY = null;
      // Require a mostly-horizontal swipe of meaningful distance, so an
      // incidental tap or a vertical gesture doesn't accidentally browse.
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      moveLightbox(dx < 0 ? 1 : -1);
    },
    { passive: true }
  );
}

// ---------- connection indicator ----------

function renderConnection() {
  const online = navigator.onLine;
  el.connLabel.textContent = online ? 'Online' : 'Offline · cached';
  el.connPill.classList.toggle('conn-pill--offline', !online);
  el.connDot.classList.toggle('conn-pill__dot--offline', !online);
  // Maps need a live connection — there's no offline fallback for these,
  // unlike the directory data — so flag that upfront rather than letting
  // the map area just look broken.
  el.mapOfflineNote.hidden = online;
  el.planMapOfflineNote.hidden = online;
}

// ---------- top-level render ----------

function setStatus(message, isError = false) {
  el.status.textContent = message;
  el.status.classList.toggle('status-message--error', isError);
  el.status.hidden = !message;
}

function isWide() {
  return window.matchMedia(WIDE_QUERY).matches;
}

function render({ forceGridRebuild = false } = {}) {
  const filtered = applyFilters();
  const wide = isWide();

  const planCountText = state.plan.length ? `(${state.plan.length})` : '';
  el.planCountLabel.textContent = planCountText;
  el.railPlanCount.textContent = planCountText;

  // Wide layout: list is always visible alongside a persistent rail that
  // switches between Map and My Day. Narrow layout: one of List/Map/My Day
  // at a time, driven by the tab bar.
  const showingMap = wide ? state.railView === 'map' : state.view === 'map';
  const showingPlan = wide ? state.railView === 'plan' : state.view === 'plan';

  renderList(filtered, { force: forceGridRebuild });
  el.grid.hidden = wide ? false : state.view !== 'list';
  document.getElementById('chip-filters').hidden = !wide && state.view === 'plan';
  el.mapView.hidden = !showingMap;
  el.planView.hidden = !showingPlan;
  el.showAllPins.checked = state.showAllPins;
  el.mapLegendNote.textContent = state.showAllPins
    ? 'Gray pins are outside your filter choices.'
    : "Map pins follow your filter choices. To also see locations outside your filters, check the box below. They'll show in gray.";

  if (showingMap) {
    showMapView(filtered);
  } else if (mapState.map) {
    renderMapMarkers(filtered);
  }
  if (showingPlan) {
    renderPlanView();
  }

  renderDetail();
  renderPicker();
  renderLightbox();
}

// ---------- event wiring ----------

function wireTabs() {
  el.tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.view = btn.dataset.view;
      track('View Tab', { tab: btn.dataset.view === 'plan' ? 'my day' : btn.dataset.view });
      el.tabs.forEach((b) => {
        b.classList.toggle('tabs__btn--active', b === btn);
        b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
      });
      render();
    });
  });
}

function wireDayTabs() {
  el.dayTabSat.addEventListener('click', () => {
    state.planDay = 'Saturday';
    savePlanToStorage();
    render();
  });
  el.dayTabSun.addEventListener('click', () => {
    state.planDay = 'Sunday';
    savePlanToStorage();
    render();
  });
}

function wireShareButton() {
  el.planShareBtn.addEventListener('click', () => {
    state.share = !state.share;
    if (state.share) track('Open Share Panel');
    state.copied = false;
    render();
  });
}

// Keeps the wide-layout sidebar search box and the narrow-layout chip-filters
// search box showing the same value, without fighting whichever one the
// visitor is actively typing into.
let searchTrackTimer = null;

function wireSearchInput(inputEl, otherInputEl) {
  inputEl.addEventListener('input', () => {
    // Counts that search was used, once per burst of typing. The text itself
    // is never sent.
    clearTimeout(searchTrackTimer);
    if (inputEl.value.trim()) searchTrackTimer = setTimeout(() => track('Use Search'), 1500);
    state.filters.search = inputEl.value;
    otherInputEl.value = inputEl.value;
    render();
  });
}

function wireResetFilters() {
  const reset = () => {
    state.filters = { groupType: [], county: [], medium: [], accessibility: [], search: '', day: 'all', newOnly: false };
    state.openFilterPanel = null;
    el.searchInput.value = '';
    el.searchInputSide.value = '';
    renderChips();
    render();
  };
  el.resetFilters.addEventListener('click', reset);
  el.resetFiltersSide.addEventListener('click', reset);
}

function wireShowAllPins() {
  el.showAllPins.addEventListener('change', () => {
    state.showAllPins = el.showAllPins.checked;
    render();
  });
}

function wireRailTabs() {
  el.railTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.railView = btn.dataset.rail;
      track('View Tab', { tab: btn.dataset.rail === 'plan' ? 'my day' : btn.dataset.rail });
      el.railTabs.forEach((b) => b.classList.toggle('rail-tabs__btn--active', b === btn));
      render();
    });
  });
}

function wireResponsiveBreakpoint() {
  window.matchMedia(WIDE_QUERY).addEventListener('change', render);
}

// Scrolling happens on `window` at narrow widths (single-column tab layout)
// but inside `containerEl` itself at wide widths (independently scrolling
// sidebar/list/rail columns) — both listeners are attached; only the one
// that's the real scrolling ancestor at any given time ever fires. Pass
// `alwaysContainer: true` for a container that scrolls itself at every
// width (e.g. the detail overlay, a fixed full-viewport panel that never
// hands scrolling off to `window`).
function wireBackToTop(containerEl, buttonEl, threshold = 400, { alwaysContainer = false } = {}) {
  function currentScrollTop() {
    return alwaysContainer || isWide() ? containerEl.scrollTop : window.scrollY;
  }
  function onScroll() {
    buttonEl.hidden = currentScrollTop() <= threshold;
  }
  window.addEventListener('scroll', onScroll);
  containerEl.addEventListener('scroll', onScroll);
  buttonEl.addEventListener('click', () => {
    const target = alwaysContainer || isWide() ? containerEl : window;
    target.scrollTo({ top: 0, behavior: 'instant' });
  });
}

function wirePicker() {
  el.pickerSat.addEventListener('click', () => commitDay('Saturday'));
  el.pickerSun.addEventListener('click', () => commitDay('Sunday'));
  el.pickerCancel.addEventListener('click', () => {
    state.pending = null;
    render();
  });
}

function wireDetailBack() {
  el.detailBack.addEventListener('click', closeDetail);
}

// ---------- install prompt banner ----------

// PWAs don't install automatically, so this nudges visitors toward
// installing it — iOS has no install API at all (Share sheet only).
// Android and desktop Chrome/Edge both expose a real native prompt via
// `beforeinstallprompt` when install criteria are met, but that fires
// async and isn't guaranteed on Android, so a text fallback covers the
// gap there. Desktop only shows the banner once that event actually
// fires — desktop Safari/Firefox never fire it, and UA-sniffing a
// guess for them risks confidently wrong instructions (their install
// paths vary too much to state as fact), so they simply see no banner.
let deferredInstallPrompt = null;

function isRunningStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function detectInstallPlatform() {
  const ua = navigator.userAgent || '';
  // Check Android's unambiguous UA token first — the iPadOS 13+ heuristic
  // below (reporting itself as desktop Mac Safari, distinguishable only by
  // having touch points) is inherently fuzzier and would otherwise
  // false-positive on any touch-capable device whose platform string
  // happens to read "MacIntel".
  if (/Android/.test(ua)) return 'android';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS) return 'ios';
  // Desktop Chrome/Edge: only recognized once the browser itself confirms
  // installability via this event — no UA guessing needed or wanted.
  if (deferredInstallPrompt) return 'desktop';
  return null;
}

function dismissInstallBanner() {
  el.installBanner.hidden = true;
  localStorage.setItem(INSTALL_PROMPT_DISMISSED_KEY, '1');
}

function maybeShowInstallBanner() {
  if (isRunningStandalone() || localStorage.getItem(INSTALL_PROMPT_DISMISSED_KEY)) return;
  const platform = detectInstallPlatform();
  if (!platform) return;

  if (platform === 'ios') {
    el.installBannerText.textContent = 'Install this app: tap your browser\'s Share icon (square with an arrow), then "Add to Home Screen."';
    el.installBannerAction.hidden = true;
  } else if (deferredInstallPrompt) {
    el.installBannerText.textContent = platform === 'desktop'
      ? 'Install this app for quick, one-click access from your desktop.'
      : 'Add this app to your home screen for quick, one-tap access.';
    el.installBannerAction.hidden = false;
  } else {
    el.installBannerText.textContent = 'Install this app: tap the menu (⋮), then "Add to Home Screen" or "Install app."';
    el.installBannerAction.hidden = true;
  }
  el.installBanner.hidden = false;
}

function wireInstallPrompt() {
  el.installBannerDismiss.addEventListener('click', dismissInstallBanner);
  el.installBannerAction.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    // Only remember "dismissed" permanently if they actually installed —
    // declining the native prompt just hides the banner for now, so a
    // future visit (with a fresh beforeinstallprompt event) can nudge
    // them again instead of staying silent forever over one Cancel.
    if (outcome === 'accepted') {
      dismissInstallBanner();
    } else {
      el.installBanner.hidden = true;
    }
  });
  window.addEventListener('appinstalled', () => track('Installed App'));
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    maybeShowInstallBanner();
  });
  maybeShowInstallBanner();
}

// Delegated click handling shared by list cards, plan stop rows, and the
// detail overlay: gallery arrows/dots, opening detail, add/remove/swap.
function setActiveGalleryDot(gallery, index) {
  gallery.querySelectorAll('.gallery__dot').forEach((dot, i) => {
    dot.classList.toggle('gallery__dot--active', i === index);
  });
}

// Promotes a deferred slide's data-src to src, the moment it's actually
// navigated to (see photoSlideHtml's `deferred` option above).
function loadGallerySlide(gallery, index) {
  const slide = gallery.querySelectorAll('.gallery__slide')[index];
  const img = slide && slide.querySelector('img[data-src]');
  if (!img) return;
  slide.classList.add('gallery__slide--loading');
  const clearSpinner = () => slide.classList.remove('gallery__slide--loading');
  img.addEventListener('load', clearSpinner, { once: true });
  img.addEventListener('error', clearSpinner, { once: true });
  img.src = img.dataset.src;
  img.removeAttribute('data-src');
}

// Distance between slide starts. Slides are equal-width, but on the detail
// view's peek carousel that width is less than the track's own clientWidth,
// so it can't be assumed to equal 100% of the track as it can for the
// card-grid carousel's full-width slides.
function gallerySlideStep(gallery) {
  const slides = gallery.querySelectorAll('.gallery__slide');
  if (slides.length < 2) return gallery.querySelector('.gallery__track')?.clientWidth || 0;
  return slides[1].getBoundingClientRect().left - slides[0].getBoundingClientRect().left;
}

function handleDelegatedClick(e) {
  // Counts directions taps; the link itself still opens normally.
  const directionsLink = e.target.closest('[data-track-directions]');
  if (directionsLink) {
    track('Get Directions', { from: directionsLink.dataset.trackDirections });
    return;
  }
  const arrow = e.target.closest('.gallery__arrow');
  if (arrow) {
    const gallery = arrow.closest('.gallery');
    const track = gallery.querySelector('.gallery__track');
    const step = gallerySlideStep(gallery);
    const dotCount = gallery.querySelectorAll('.gallery__dot').length;
    const currentIndex = step ? Math.round(track.scrollLeft / step) : 0;
    const direction = arrow.classList.contains('gallery__arrow--next') ? 1 : -1;
    const nextIndex = Math.min(Math.max(currentIndex + direction, 0), dotCount - 1);
    loadGallerySlide(gallery, nextIndex);
    track.scrollLeft = nextIndex * step;
    setActiveGalleryDot(gallery, nextIndex);
    return;
  }
  const dot = e.target.closest('.gallery__dot');
  if (dot) {
    const gallery = dot.closest('.gallery');
    const track = gallery.querySelector('.gallery__track');
    const step = gallerySlideStep(gallery);
    const index = [...gallery.querySelectorAll('.gallery__dot')].indexOf(dot);
    loadGallerySlide(gallery, index);
    track.scrollLeft = index * step;
    setActiveGalleryDot(gallery, index);
    return;
  }
  const addBtn = e.target.closest('[data-add-id]');
  if (addBtn) {
    requestAdd(addBtn.dataset.addId);
    return;
  }
  const swapBtn = e.target.closest('[data-swap-id]');
  if (swapBtn) {
    const id = swapBtn.dataset.swapId;
    const day = swapBtn.dataset.swapTo;
    state.plan = state.plan.map((p) => (p.id === id ? { id, day } : p));
    savePlanToStorage();
    render();
    return;
  }
  const moveBtn = e.target.closest('[data-move-id]');
  if (moveBtn) {
    moveStop(moveBtn.dataset.moveId, Number(moveBtn.dataset.moveDir));
    return;
  }
  const removeBtn = e.target.closest('[data-remove-id]');
  if (removeBtn) {
    const id = removeBtn.dataset.removeId;
    state.plan = state.plan.filter((p) => p.id !== id);
    savePlanToStorage();
    render();
    return;
  }
  const lightboxThumb = e.target.closest('[data-open-lightbox]');
  if (lightboxThumb) {
    const artist = state.detailId !== null ? findArtist(state.detailId) : null;
    if (artist) openLightbox(artist.imageUrls || [], Number(lightboxThumb.dataset.openLightbox));
    return;
  }
  const backBtn = e.target.closest('[data-back-to-directory]');
  if (backBtn) {
    backToDirectory();
    return;
  }
  const openBtn = e.target.closest('[data-open-detail]');
  if (openBtn) {
    openDetail(openBtn.dataset.openDetail);
  }
}

function backToDirectory() {
  state.detailId = null;
  state.view = 'list';
  el.tabs.forEach((b) => {
    b.classList.toggle('tabs__btn--active', b.dataset.view === 'list');
    b.setAttribute('aria-selected', b.dataset.view === 'list' ? 'true' : 'false');
  });
  render();
}

function wireGalleryScrollSync(root) {
  root.querySelectorAll('.gallery__track').forEach((track) => {
    const gallery = track.closest('.gallery');
    track.addEventListener('scroll', () => {
      const step = gallerySlideStep(gallery);
      const index = step ? Math.round(track.scrollLeft / step) : 0;
      setActiveGalleryDot(gallery, index);
      loadGallerySlide(gallery, index);
    });
    // Give the browser a head start on whichever slide the visitor is
    // swiping toward, rather than waiting for the swipe to fully settle.
    track.addEventListener(
      'touchstart',
      () => {
        const step = gallerySlideStep(gallery);
        const current = step ? Math.round(track.scrollLeft / step) : 0;
        loadGallerySlide(gallery, current - 1);
        loadGallerySlide(gallery, current + 1);
      },
      { passive: true }
    );
  });
}

// Direct links to a listing:
//  - https://.../?artist=<id>          (shared listing links, registrant links)
//  - https://.../<name>                (the short address printed on QR signs,
//                                       e.g. /jen-sterling)
// The short address is a listing's name-only slug, or its full id when two
// listings would share a name. A path link — or any link carrying src=qr —
// counts as a scan of that listing's sign.
function shortListingSlug(artist) {
  return slugify(displayName(artist));
}

function findArtistBySlug(slug) {
  if (!slug) return null;
  const byId = state.all.find((a) => a.id === slug);
  if (byId) return byId;
  const matches = state.all.filter((a) => shortListingSlug(a) === slug);
  return matches.length === 1 ? matches[0] : null;
}

function readLinkedListing() {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get('artist');
  let pathSlug = null;
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
  // One segment, no dot: not a file such as index.html or sw.js.
  if (path && !path.includes('/') && !path.includes('.')) {
    try {
      pathSlug = decodeURIComponent(path).toLowerCase();
    } catch (err) {
      pathSlug = null;
    }
  }
  return {
    slug: fromQuery || pathSlug,
    fromPath: !fromQuery && Boolean(pathSlug),
    isScan: params.get('src') === 'qr' || (!fromQuery && Boolean(pathSlug)),
  };
}

// Counts the visit as a sign scan when it came from a QR address, otherwise
// as an opened shared link.
function trackLinkedVisit(linked, artist) {
  if (linked.isScan) track('QR Scan', { name: displayName(artist), type: artist.groupType });
  else track('Opened Shared Link', { kind: 'listing' });
}

function readIncomingShare() {
  const params = new URLSearchParams(window.location.search);
  const day = params.get('shareDay');
  const stopsParam = params.get('stops');
  if (!day || !stopsParam) return null;
  const ids = stopsParam.split(',').filter(Boolean);
  if (!ids.length) return null;
  return { day: day === 'Sunday' ? 'Sunday' : 'Saturday', ids };
}

const ARTISTS_CACHE_KEY = 'aosLastArtistsCacheV2';

// A visitor reopening the app (or reloading) with no signal would otherwise
// see nothing — the directory data is deliberately never cached by the
// service worker (see sw.js) so listings stay fresh. This saves the last
// successful fetch as a fallback so an offline reopen still shows the tour,
// just possibly a bit stale, instead of an empty, half-broken page.
function cacheArtists(artists) {
  try {
    localStorage.setItem(ARTISTS_CACHE_KEY, JSON.stringify(artists));
  } catch (err) {
    // Storage full or unavailable — the cache is a nice-to-have, not
    // required, so just skip it.
  }
}

function loadCachedArtists() {
  try {
    const raw = localStorage.getItem(ARTISTS_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

// Sheet data is only fetched once, at load (see loadArtists() below). Left
// open — a desktop tab, or an installed phone/tablet app — the page would
// otherwise never notice edits made to the sheet mid-tour. This covers two
// kinds of "left open" visitors: one who's actively looking at the screen
// for a long stretch (the interval), and one who steps away and comes back
// later (the visibility listener, e.g. reopening the installed app).
const DATA_REFRESH_INTERVAL_MS = 5 * 60 * 1000;
let lastArtistFetchAt = 0;

// ---------- site notice (typed into the "Notice" tab of the public sheet) ----------

const NOTICE_CACHE_KEY = 'aosLastNoticeV1';
const NOTICE_DISMISSED_KEY = 'aosNoticeDismissedV1';
let currentNoticeText = '';

function renderNotice(text) {
  currentNoticeText = text || '';
  let dismissed = '';
  try { dismissed = localStorage.getItem(NOTICE_DISMISSED_KEY) || ''; } catch (err) { /* storage unavailable */ }
  // A closed notice stays closed until its wording changes.
  if (!currentNoticeText || dismissed === currentNoticeText) {
    el.noticeBanner.hidden = true;
    return;
  }
  el.noticeBannerText.innerHTML = linkifyText(currentNoticeText);
  el.noticeBanner.hidden = false;
}

async function refreshNotice() {
  if (!navigator.onLine) return;
  try {
    const text = await loadNotice();
    try { localStorage.setItem(NOTICE_CACHE_KEY, text); } catch (err) { /* storage unavailable */ }
    renderNotice(text);
  } catch (err) {
    // No "Notice" tab, or the sheet is briefly unavailable: keep whatever is showing.
    console.warn('Notice check skipped', err);
  }
}

function wireNotice() {
  let cached = '';
  try { cached = localStorage.getItem(NOTICE_CACHE_KEY) || ''; } catch (err) { /* storage unavailable */ }
  renderNotice(cached);
  el.noticeBannerDismiss.addEventListener('click', () => {
    try { localStorage.setItem(NOTICE_DISMISSED_KEY, currentNoticeText); } catch (err) { /* storage unavailable */ }
    el.noticeBanner.hidden = true;
  });
  refreshNotice();
}

async function refreshArtistData() {
  if (!navigator.onLine) return;
  refreshNotice();
  try {
    const fresh = await loadArtists();
    assignArtistIds(fresh);
    state.all = fresh;
    artistDataVersion++;
    cacheArtists(fresh);
    lastArtistFetchAt = Date.now();
    // Filter options are built from the data (e.g. a Gallery chip only
    // exists once a gallery does), so they need rebuilding with it.
    renderChips();
    render();
  } catch (err) {
    console.error('Background data refresh failed', err);
  }
}

function wireDataAutoRefresh() {
  setInterval(() => {
    if (document.visibilityState === 'visible') refreshArtistData();
  }, DATA_REFRESH_INTERVAL_MS);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - lastArtistFetchAt > DATA_REFRESH_INTERVAL_MS) {
      refreshArtistData();
    }
  });
}

async function init() {
  setStatus('Loading listings…');
  loadPlanFromStorage();
  renderConnection();
  wireNotice();
  window.addEventListener('online', () => {
    renderConnection();
    refreshNotice();
    // Opened for the first time with no signal: nothing ever loaded, and
    // none of the app is wired up. Coming back online should just start
    // over, not leave a misleading "no stops match" screen.
    if (!state.all.length) {
      window.location.reload();
      return;
    }
    // Photos that failed to load (falling back to the name tile) and the
    // map never retry on their own — regenerating the current view gives
    // them a fresh attempt now that signal is back, instead of requiring
    // a full reload. Forced because nothing else about the list changed,
    // which would otherwise make renderList skip the rebuild.
    render({ forceGridRebuild: true });
  });
  window.addEventListener('offline', renderConnection);
  wireInstallPrompt();

  // Returning visitors: show the listings saved from their last visit right
  // away, then refresh from the sheet in the background. Google Sheets is
  // usually quick but now and then takes several seconds, and the screen
  // shouldn't wait on that. First-time visitors have nothing saved, so they
  // wait for the sheet as before.
  const savedArtists = loadCachedArtists();
  const showSavedFirst = Boolean(savedArtists && savedArtists.length);
  if (showSavedFirst) {
    state.all = savedArtists;
  } else {
    try {
      state.all = await loadArtists();
      assignArtistIds(state.all);
      cacheArtists(state.all);
    } catch (err) {
      console.error(err);
      setStatus("Can't load the tour listings right now — no internet connection. Try again once you have signal.", true);
      return;
    }
  }
  const showingOfflineCopy = showSavedFirst && !navigator.onLine;

  // 0 for the saved-first path so the next refresh trigger isn't skipped.
  lastArtistFetchAt = showSavedFirst ? 0 : Date.now();
  wireDataAutoRefresh();

  const linked = readLinkedListing();
  const linkedArtist = findArtistBySlug(linked.slug);
  if (linkedArtist) state.detailId = linkedArtist.id;
  // Back to a plain address so a reload isn't counted as another scan and
  // anything shared from here is a clean link.
  if (linked.fromPath) window.history.replaceState({}, '', '/');

  const incoming = readIncomingShare();
  // Opening someone else's shared link is the clearest sign sharing spreads
  // the tour to new people, so it gets its own count.
  track('pageview');
  if (incoming) track('Opened Shared Link', { kind: 'my day' });
  else if (linkedArtist) trackLinkedVisit(linked, linkedArtist);
  flushAnalyticsQueue();
  if (incoming) {
    state.incomingShare = incoming;
    state.view = 'plan';
    state.planDay = incoming.day;
    el.tabs.forEach((b) => {
      b.classList.toggle('tabs__btn--active', b.dataset.view === 'plan');
      b.setAttribute('aria-selected', b.dataset.view === 'plan' ? 'true' : 'false');
    });
  }

  renderChips();
  renderMapLegend();
  wireTabs();
  wireRailTabs();
  wireShowAllPins();
  wireDayTabs();
  wireShareButton();
  wireResetFilters();
  wireFiltersToggle();
  wirePlanNote();
  wireSidebarSections();
  [el.newOnly, el.newOnlySide].forEach((box) => {
    box.addEventListener('change', () => {
      state.filters.newOnly = box.checked;
      if (box.checked) track('Use Filter', { filter: 'new to the tour' });
      renderChips();
      render();
    });
  });
  wireFilterMultiSelectClose();
  wireChipRowFade();
  wireSearchInput(el.searchInput, el.searchInputSide);
  wireSearchInput(el.searchInputSide, el.searchInput);
  wirePicker();
  wireDetailBack();
  wireLightbox();
  wireDetailNav();
  wireDetailTopbar();
  wirePlanRoute();
  wireResponsiveBreakpoint();
  wireBackToTop(el.grid, el.backToTopDirectory);
  wireBackToTop(el.planView, el.backToTopPlan);
  wireBackToTop(el.detailOverlay, el.backToTopDetail, 400, { alwaysContainer: true });
  el.grid.addEventListener('click', handleDelegatedClick);
  el.planStops.addEventListener('click', handleDelegatedClick);
  el.detailBody.addEventListener('click', handleDelegatedClick);
  setStatus(showingOfflineCopy ? "You're offline — showing your last saved listings." : '');
  render();

  if (showSavedFirst && navigator.onLine) {
    refreshArtistData().then(() => {
      // A shared listing link can point at a listing newer than the saved copy.
      const lateArtist = state.detailId === null && !linkedArtist ? findArtistBySlug(linked.slug) : null;
      if (lateArtist) {
        trackLinkedVisit(linked, lateArtist);
        state.detailId = lateArtist.id;
        render();
      }
    });
  }
}

// An installed desktop app's title bar reads "<app name> - <page title>", so
// the page title's own "— Artist Open Studios Tour" showed the name twice.
// Browser tabs keep the full title (it's what identifies the tab and shared links).
if (isRunningStandalone()) {
  document.title = 'Plan Your Day';
}

init();

// Without this, a visitor who already had the app open when a new version
// was deployed would keep running the stale code indefinitely — the app
// shell is cache-first (see sw.js) and nothing normally prompts a reload.
// skipWaiting() + clients.claim() in sw.js mean a new version activates as
// soon as it's found, but an already-running page has to actually reload
// to pick it up — so this surfaces that moment instead of leaving it
// silent, and proactively checks for updates rather than only relying on
// the browser's own (less predictable) update-check timing.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('sw.js')
      .then((registration) => {
        // A desktop window that stays on screen never fires visibilitychange
        // when the visitor clicks back into it from another app, so focus
        // (and regaining signal) trigger a check too. Throttled so rapid
        // focus changes don't hammer the server.
        let lastUpdateCheck = 0;
        const checkForUpdate = () => {
          if (Date.now() - lastUpdateCheck < 30 * 1000) return;
          lastUpdateCheck = Date.now();
          registration.update().catch(() => {});
        };
        setInterval(checkForUpdate, DATA_REFRESH_INTERVAL_MS);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') checkForUpdate();
        });
        window.addEventListener('focus', checkForUpdate);
        window.addEventListener('online', checkForUpdate);
      })
      .catch((err) => console.warn('Service worker registration failed:', err));
  });

  let reloadingForUpdate = false;
  // A first-time visitor's page has no service worker yet; the worker
  // claiming it on first install also fires controllerchange, but that's
  // not an update — only a change after we were already controlled is.
  let hasController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hasController) {
      hasController = true;
      return;
    }
    if (reloadingForUpdate) return;
    el.updateBanner.hidden = false;
  });
  el.updateBannerAction.addEventListener('click', () => {
    reloadingForUpdate = true;
    window.location.reload();
  });
}
