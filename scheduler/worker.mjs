const endpoint = 'https://api.github.com/repos/Jeff-alytics/nfl-coach-trailing/actions/workflows/chart.yml/dispatches';

// All remaining 2026 regular-season dates use Eastern Standard Time.
// Include the early hours after each game day and both possible Week 18 weekend dates.
const gameDays = new Set([
  '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-24', '2026-12-25',
  '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-31', '2027-01-03',
  '2027-01-04', '2027-01-09', '2027-01-10'
]);

export function inWindow(ms) {
  // Shift the day boundary to 2 a.m. Eastern, so late games remain on their kickoff date.
  const date = new Date(ms - 7 * 3600000).toISOString().slice(0, 10);
  const hour = new Date(ms).getUTCHours();
  return gameDays.has(date) && (hour >= 16 || hour < 7);
}

export default {
  async scheduled(event, env) {
    if (!inWindow(event.scheduledTime)) return;
    if (!env.GH_DISPATCH_TOKEN) {
      console.warn('Waiting for the GH_DISPATCH_TOKEN secret');
      return;
    }
    const result = await fetch(endpoint, {
      method: 'POST',
      // Do not forward authentication to redirected requests. Non-2xx responses fail below.
      redirect: 'manual',
      headers: {
        'User-Agent': 'nfl-coach-trailing-scheduler',
        'Accept': 'application/vnd.github+json',
        'Authorization': 'Bearer ' + env.GH_DISPATCH_TOKEN,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ref: 'main', inputs: {live_only: true}}),
      signal: AbortSignal.timeout(15000)
    });
    if (!result.ok) throw new Error('GitHub dispatch failed with HTTP ' + result.status);
    console.log('Requested NFL score refresh', result.status);
  }
};
