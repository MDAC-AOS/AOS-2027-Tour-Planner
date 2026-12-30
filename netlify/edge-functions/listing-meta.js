// Writes a listing's title, description and canonical address into the page
// before it leaves Netlify. app.js sets the same things once the listings have
// loaded, but Google often reads a page without waiting for that, and then
// every listing looks like a copy of the home page.
//
// Visitors see no difference: the text added to the page sits in the listing
// panel, which stays hidden until app.js fills and opens it. If anything here
// fails, the page is sent unchanged.
import '../../data.js';

const listings = globalThis.AOSListings;

const SHEET_TIMEOUT_MS = 3000;
const KEEP_SHEET_MS = 10 * 60 * 1000;
let saved = null; // { at, artists }

async function getArtists() {
  if (saved && Date.now() - saved.at < KEEP_SHEET_MS) return saved.artists;
  // data.js reads these from CONFIG, which config.js provides in the browser.
  globalThis.CONFIG = { SHEET_ID: Netlify.env.get('SHEET_ID'), SHEET_GID: Netlify.env.get('SHEET_GID') };

  let timer;
  const tooSlow = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('The sheet took too long.')), SHEET_TIMEOUT_MS);
  });
  try {
    const artists = await Promise.race([listings.loadArtists(), tooSlow]);
    if (!artists.length) throw new Error('The sheet returned no listings.');
    listings.assignArtistIds(artists);
    saved = { at: Date.now(), artists };
  } catch (err) {
    if (!saved) throw err; // An older copy is better than none.
  } finally {
    clearTimeout(timer);
  }
  return saved.artists;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// `artist` is null for the home page, which only needs its canonical address.
// Replacements are functions so a "$" in someone's bio stays a "$".
function writeInto(html, artist) {
  let page = html;
  let address = `${listings.SITE_ORIGIN}/`;

  if (artist) {
    address += `?artist=${artist.id}`;
    const name = listings.displayName(artist);
    const emails = new RegExp(listings.EMAIL_PATTERN, 'g');
    const bio = String(artist.artistBio || '')
      .replace(emails, '')
      .split(/\n+/)
      .filter((paragraph) => paragraph.trim())
      .map((paragraph) => `<p>${escapeHtml(paragraph.trim())}</p>`)
      .join('');

    page = page
      .replace(/<title>([^<]*)<\/title>/, (match, home) =>
        `<title data-home="${home}">${escapeHtml(listings.listingTitle(artist))}</title>`)
      .replace(/<meta name="description" content="([^"]*)">/, (match, home) =>
        `<meta name="description" content="${escapeHtml(listings.listingDescription(artist))}" data-home="${home}">`)
      .replace(/(<div[^>]*id="detail-body"[^>]*>)(<\/div>)/, (match, open, close) =>
        `${open}<h2>${escapeHtml(name)}</h2><p>${escapeHtml(artist.county || '')}</p>${bio}${close}`);
  }

  return page.replace('</head>', () => `  <link rel="canonical" href="${address}">\n</head>`);
}

export default async (request, context) => {
  // Returning nothing lets Netlify serve the page as usual.
  if (request.method !== 'GET') return undefined;

  let artist = null;
  const slug = new URL(request.url).searchParams.get('artist');
  if (slug) {
    try {
      artist = listings.findListing(await getArtists(), slug);
    } catch (err) {
      console.error('Listing details skipped', err);
    }
    // Unknown listing, or no sheet: leave the page alone rather than tell
    // Google it is a copy of the home page.
    if (!artist) return undefined;
  }

  const response = await context.next();
  const type = response.headers.get('content-type') || '';
  if (response.status !== 200 || !type.includes('text/html')) return response;

  const headers = new Headers(response.headers);
  // These describe the file as stored, not the page as rewritten.
  headers.delete('content-length');
  headers.delete('etag');
  return new Response(writeInto(await response.text(), artist), { status: 200, headers });
};

export const config = { path: ['/', '/index.html'], onError: 'bypass' };
