// Fetches and normalizes artist/venue data from the configured Google Sheet.

// Visual identity per Group Type label: pin/badge color, icon ink, badge
// shape (border-radius), and an SVG path for the icon glyph.
const GROUP_VISUALS = {
  Artist: {
    color: '#ca2e1d', ink: '#ffffff', radius: '50%',
    icon: 'M10 2.5c-4.3 0-7.6 3.2-7.6 7.3 0 4.2 3.2 7.2 7.2 7.2 1.4 0 2-.8 1.6-1.7-.5-1.1.2-2.1 1.4-2.1h1.5c2 0 3.5-1.5 3.5-3.6 0-3.9-3.3-7.1-7.6-7.1zM6 10.6a1.4 1.4 0 110-2.8 1.4 1.4 0 010 2.8zm2.4-3.7a1.4 1.4 0 110-2.8 1.4 1.4 0 010 2.8zm3.7 0a1.4 1.4 0 110-2.8 1.4 1.4 0 010 2.8z',
  },
  'Artist Group': {
    color: '#f4962a', ink: '#253551', radius: '8px',
    icon: 'M2 17V8l5.5-3.5L13 8v9H2zm4-6h3v3H6v-3zm9-1.5v7.5h3V11l-3-1.5z',
  },
  Gallery: {
    color: '#59b5e7', ink: '#253551', radius: '2px',
    icon: 'M2.5 3h15v14h-15V3zm2 2v10h11V5h-11zm1.5 8.5L9 9l2 2.5L12.5 10l2 3.5H6z',
  },
  Museum: {
    color: '#253551', ink: '#fad62a', radius: '16px 16px 4px 4px',
    icon: 'M10 2l8 4.5H2L10 2zM4 8h2.2v6H4V8zm4.9 0h2.2v6H8.9V8zM13.8 8H16v6h-2.2V8zM2.5 15.2h15V17.5h-15v-2.3z',
  },
};

// Registration Category (as entered on the JotForm) -> the Group Type label
// used throughout the app (matches the GROUP_VISUALS keys above). The
// sheet's own Directory Listing Type column just mirrors Registration
// Category verbatim and isn't reliable, so this is derived instead.
// Anything not listed here (sponsor tiers like Friend/Bronze/Silver/Gold/
// Platinum) is excluded from the directory.
const REGISTRATION_CATEGORY_TO_GROUP_TYPE = {
  'individual artist': 'Artist',
  'artist group: individual artist': 'Artist',
  'artist group': 'Artist Group',
  gallery: 'Gallery',
  'gallery-tier sponsor': 'Gallery',
  museum: 'Museum',
};

// Sheet header text -> internal field name. Keys are normalized
// (lowercased, non-alphanumeric stripped) so small header variations
// (extra spaces, punctuation) still match.
const HEADER_FIELD_MAP = {
  fullname: 'fullName',
  registrationcategory: 'registrationCategory',
  sponsortier: 'sponsorTier',
  county: 'county',
  studiovenuename: 'studioVenueName',
  studioaddress: 'studioAddress',
  opentohostinganotherartist: 'openToHosting',
  phone: 'phone',
  smsoptin: 'smsOptIn',
  tourparticipationcount: 'tourParticipationCount',
  latitude: 'latitude',
  longitude: 'longitude',
  medium: 'medium',
  artistbio: 'artistBio',
  imageurl: 'imageUrl',
  aostourdays: 'aosTourDays',
  website: 'website',
  socialmedia: 'socialMedia',
  accessibilitynotes: 'accessibilityNotes',
  directionsnotes: 'directionsNotes',
  howdidyouhearabouttheaostour: 'howHeard',
  studiogroupartistnames: 'studioGroupArtistNames',
  mediarepresented: 'mediaRepresented',
  logourl: 'logoUrl',
  stepfreeanswer: 'stepFreeAnswer',
};

function normalizeHeader(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function buildSheetUrl() {
  const { SHEET_ID, SHEET_GID } = CONFIG;
  return `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&headers=1&gid=${encodeURIComponent(SHEET_GID)}`;
}

// An optional site-wide notice (a temporary problem, a weather change, ...).
// It lives on a tab named "Notice" in the public sheet: cell A1 holds the label
// "Site notice" and cell B1 holds the message shown at the top of the app. An
// empty B1, or no such tab, shows nothing. The A1 label is a safety check:
// Google answers a request for a missing tab with the FIRST tab's cells
// instead of an error, and those must never be shown as a notice.
function buildNoticeUrl() {
  const { SHEET_ID } = CONFIG;
  return `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json&headers=0&sheet=Notice&range=A1:B1`;
}

async function loadNotice() {
  const response = await fetch(buildNoticeUrl());
  if (!response.ok) return '';
  const table = parseGvizResponse(await response.text());
  const cells = (table && table.rows && table.rows[0] && table.rows[0].c) || [];
  const label = cells[0] && cells[0].v !== null && cells[0].v !== undefined ? String(cells[0].v) : '';
  if (label.trim().toLowerCase() !== 'site notice') return '';
  const value = cells[1] && cells[1].v !== null && cells[1].v !== undefined ? String(cells[1].v) : '';
  return value.replace(/\s+/g, ' ').trim().slice(0, 400);
}

function parseGvizResponse(text) {
  const match = text.match(/google\.visualization\.Query\.setResponse\(([\s\S]*)\);?\s*$/);
  if (!match) {
    throw new Error('Unexpected response format from Google Sheets.');
  }
  const json = JSON.parse(match[1]);
  if (json.status === 'error') {
    const message = (json.errors && json.errors[0] && json.errors[0].detailed_message) || 'Google Sheets returned an error.';
    throw new Error(message);
  }
  return json.table;
}

function tableToRecords(table) {
  const fieldsByColumnIndex = table.cols.map((col) => {
    const key = normalizeHeader(col.label);
    return HEADER_FIELD_MAP[key] || null;
  });

  return table.rows.map((row) => {
    const record = {};
    row.c.forEach((cell, i) => {
      const field = fieldsByColumnIndex[i];
      if (!field) return;
      record[field] = cell && cell.v !== null && cell.v !== undefined ? String(cell.v).trim() : '';
    });
    return record;
  });
}

function deriveGroupType(record) {
  const key = (record.registrationCategory || '').trim().toLowerCase();
  return REGISTRATION_CATEGORY_TO_GROUP_TYPE[key] || null;
}

function isListable(record) {
  return deriveGroupType(record) !== null;
}

// Every comma-separated multi-value field (group member names, tour days,
// image URLs, social links) comes from the same sheet-formula pattern
// (SUBSTITUTE(..., CHAR(10), ", ")), so they all split the same way.
function splitList(raw, limit) {
  const items = String(raw || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return limit ? items.slice(0, limit) : items;
}

// Multi-select answers reach the sheet either comma-joined (the formula
// pattern above) or one per line, so media split on both.
function parseMedia(raw) {
  const items = String(raw || '')
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  return [...new Set(items)];
}

function parseGroupMemberNames(raw) {
  return splitList(raw);
}

function parseImageUrls(raw) {
  return splitList(raw, 3);
}

// A listing's images, in display order: its logo first (galleries upload one),
// then up to 3 photos. Artists have no logo, so they still show just their
// photos. Four in total keeps a logo from crowding out a third photo.
const MAX_LISTING_IMAGES = 4;

function buildImageUrls(record) {
  const logo = record.logoUrl ? [record.logoUrl] : [];
  return logo.concat(parseImageUrls(record.imageUrl)).slice(0, MAX_LISTING_IMAGES);
}

function parseSocialLinks(raw) {
  return splitList(raw);
}

function ordinal(n) {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return n + 'th';
  switch (n % 10) {
    case 1: return n + 'st';
    case 2: return n + 'nd';
    case 3: return n + 'rd';
    default: return n + 'th';
  }
}

function deriveVeteranLabel(raw) {
  const years = parseInt(raw, 10);
  if (!Number.isFinite(years) || years < 1) return null;
  return `${ordinal(years)} Year`;
}

// Title-cases a single word, lowercasing it first (so ALL-CAPS or all-lower
// sheet entries normalize the same way), with special handling for
// Mc/Mac surname prefixes. The 2+ character remainder requirement avoids
// misfiring on names like "Macy" or "Mack" that merely start with "Mac".
// Names in NOT_MAC_PREFIX start with "Mac" but aren't Mac-prefixed surnames
// (Machado is Mach-ado, not Mac-Hado), so they get plain capitalization.
const NOT_MAC_PREFIX = new Set(['machinchick', 'machado', 'machin', 'mackey']);

function titleCaseWord(word) {
  if (!word) return word;
  const lower = word.toLowerCase();
  let m = lower.match(/^mc([a-z]{2,})$/);
  if (m) return 'Mc' + m[1][0].toUpperCase() + m[1].slice(1);
  if (NOT_MAC_PREFIX.has(lower)) return lower[0].toUpperCase() + lower.slice(1);
  m = lower.match(/^mac([a-z]{2,})$/);
  if (m) return 'Mac' + m[1][0].toUpperCase() + m[1].slice(1);
  return lower[0].toUpperCase() + lower.slice(1);
}

// Capitalizes after apostrophes too (o'brien -> O'Brien), on top of the
// Mc/Mac handling in titleCaseWord.
// Only a short prefix before the apostrophe (O', D', L') marks a name that
// capitalizes what follows. After a longer word it's a possessive or
// contraction (Joe's, Anne's), and the ending stays lowercase.
function titleCaseSegment(segment) {
  const parts = segment.split(/(['’])/);
  return parts
    .map((part, i) => {
      if (part === "'" || part === '’') return part;
      if (i >= 2 && parts[i - 2].length > 2) return part.toLowerCase();
      return titleCaseWord(part);
    })
    .join('');
}

// Full title-case pass for a name/venue field: splits on spaces, then on
// hyphens within each word, capitalizing every part (smith-jones ->
// Smith-Jones) via titleCaseSegment.
//
// `smallWords` (used for venue names, not people's names) keeps connecting
// words lowercase when they aren't the first word: "Museum of the Arts",
// not "Museum Of The Arts".
const SMALL_WORDS = new Set(['of', 'the', 'and', 'at', 'in', 'on', 'for', 'to', 'by', 'with', 'or']);

function toTitleCase(str, { smallWords = false } = {}) {
  return String(str || '')
    .split(' ')
    .map((word, i) => {
      if (smallWords && i > 0 && SMALL_WORDS.has(word.toLowerCase())) return word.toLowerCase();
      return word.split('-').map(titleCaseSegment).join('-');
    })
    .join(' ');
}

async function loadArtists() {
  if (!CONFIG.SHEET_ID || CONFIG.SHEET_ID === 'REPLACE_WITH_YOUR_SHEET_ID') {
    throw new Error('No Google Sheet configured yet. Set SHEET_ID in config.js.');
  }

  const response = await fetch(buildSheetUrl());
  if (!response.ok) {
    throw new Error(`Could not load the sheet (HTTP ${response.status}). Check that it's shared as "Anyone with the link can view".`);
  }

  const text = await response.text();
  const table = parseGvizResponse(text);
  const records = tableToRecords(table);

  return records
    .filter(isListable)
    .map((record) => {
      return {
        ...record,
        fullName: toTitleCase(record.fullName),
        studioVenueName: toTitleCase(record.studioVenueName, { smallWords: true }),
        groupType: deriveGroupType(record),
        groupMemberNames: parseGroupMemberNames(record.studioGroupArtistNames),
        // Galleries upload a logo (and can now add photos too). Folding both
        // into one imageUrls array, logo first, means every downstream
        // photo-rendering path (card, detail hero, gallery carousel) just
        // works unchanged.
        imageUrls: buildImageUrls(record),
        socialLinks: parseSocialLinks(record.socialMedia),
        mediaRepresented: parseMedia(record.mediaRepresented),
        // Individual artists' Medium question is multi-select now; older
        // single answers are just a one-item list.
        mediums: parseMedia(record.medium),
        veteranLabel: deriveVeteranLabel(record.tourParticipationCount),
      };
    });
}

// ---------- listing names, addresses and search wording ----------
// Used by the app, the sitemap (netlify/functions/sitemap.mjs) and the page
// titles written by the server (netlify/edge-functions/listing-meta.js), so all
// three always agree.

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

// A listing's ?artist= value or short sign address (/jen-sterling). The short
// one is the name alone, and only works when no two listings share it.
function findListing(artists, slug) {
  if (!slug) return null;
  const byId = artists.find((a) => a.id === slug);
  if (byId) return byId;
  const matches = artists.filter((a) => slugify(displayName(a)) === slug);
  return matches.length === 1 ? matches[0] : null;
}

function bioExcerpt(bio, maxLength = 140) {
  const text = (bio || '').trim();
  if (text.length <= maxLength) return text;
  const truncated = text.slice(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');
  return `${truncated.slice(0, lastSpace > 0 ? lastSpace : maxLength)}…`;
}

const SITE_ORIGIN = 'https://directory.artistopenstudios.com';
const EMAIL_PATTERN = /[\w.+-]+\s*@\s*[\w-]+\.[\w.-]+/;

function listingTitle(artist) {
  const media = listingMeta(artist).media;
  let kind = artist.groupType;
  // Individual artists are described by medium. Past two, a list of media is
  // too long for a title, so "Artist" stands in.
  if (kind === 'Artist' && media.length >= 1 && media.length <= 2) kind = media.join(' & ');
  const about = [kind, artist.county].filter(Boolean).join(', ');
  return `${displayName(artist)} · ${about} · AOS Tour 2027`;
}

// The first sentence of the bio, plus the next when the first is very short.
// A sentence containing an email address is left out.
function listingDescription(artist) {
  let paragraphs = String(artist.artistBio || '').split(/\n+/).map((p) => p.trim()).filter(Boolean);
  // An opening "NOTE: We will be open 10-4" isn't a description. The note
  // saying a museum isn't an official participant stays.
  if (paragraphs.length > 1 && /^note\b/i.test(paragraphs[0]) && !/participant/i.test(paragraphs[0])) {
    paragraphs = paragraphs.slice(1);
  }
  const sentences = paragraphs
    .join(' ')
    .replace(/\s+/g, ' ')
    .replace(/([.!?]["”’)]?) /g, '$1\n')
    .split('\n')
    .filter((sentence) => sentence && !EMAIL_PATTERN.test(sentence));
  let text = '';
  for (const sentence of sentences) {
    text = text ? `${text} ${sentence}` : sentence;
    if (text.length >= 70) break;
  }
  if (!text) return `${displayName(artist)} is part of the Artist Open Studios Tour, April 3–4, 2027, in Maryland.`;
  return bioExcerpt(text, 160);
}

// How the server functions load this file: the sitemap through `module`, the
// edge function (which has no `module`) through globalThis.
const AOS_LISTINGS = {
  loadArtists,
  assignArtistIds,
  findListing,
  displayName,
  listingTitle,
  listingDescription,
  SITE_ORIGIN,
  EMAIL_PATTERN,
};
globalThis.AOSListings = AOS_LISTINGS;
if (typeof module !== 'undefined') {
  module.exports = AOS_LISTINGS;
}
