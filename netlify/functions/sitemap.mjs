// Serves /sitemap.xml (see netlify.toml): the home page plus one address for
// every artist and venue, read from the same Google Sheet the planner reads.
// Built on request, so new registrations appear without a redeploy.
import listings from '../../data.js';

const SITE = 'https://directory.artistopenstudios.com';

export default async () => {
  // data.js reads these from CONFIG, which config.js provides in the browser.
  globalThis.CONFIG = { SHEET_ID: process.env.SHEET_ID, SHEET_GID: process.env.SHEET_GID };

  try {
    const artists = await listings.loadArtists();
    // Better to tell the search engine "try later" than to hand it a sitemap
    // that says every listing is gone.
    if (!artists.length) throw new Error('The sheet returned no listings.');
    listings.assignArtistIds(artists);

    // IDs are only a-z, 0-9 and hyphens, so nothing here needs XML escaping.
    const urls = [`${SITE}/`, ...artists.map((artist) => `${SITE}/?artist=${artist.id}`)];
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map((url) => `  <url><loc>${url}</loc></url>`),
      '</urlset>',
      '',
    ].join('\n');

    return new Response(xml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=0, must-revalidate',
        // Netlify keeps a copy for an hour so the sheet isn't read on every hit.
        'Netlify-CDN-Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (err) {
    console.error('Sitemap failed', err);
    return new Response('The sitemap is temporarily unavailable.', {
      status: 503,
      headers: { 'Retry-After': '3600', 'Cache-Control': 'no-store' },
    });
  }
};
