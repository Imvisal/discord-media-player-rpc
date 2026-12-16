// GET /api/live  - public: how many installs are running right now (pinged in the last 45 min).
// Returns only a single number, nothing about who they are.
const { pipeline } = require('./_redis');

const WINDOW_MS = 45 * 60 * 1000;            // same window as "Using it now" on the admin page

module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).json({ ok: false });
  try {
    const [now] = await pipeline([['ZCOUNT', 'mr:seen', Date.now() - WINDOW_MS, '+inf']]);
    // Short CDN cache so many visitors share one database call
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
    return res.status(200).json({ ok: true, now: Number(now) || 0 });
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({ ok: false });
  }
};
