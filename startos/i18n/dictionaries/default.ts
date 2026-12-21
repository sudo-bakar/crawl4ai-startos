export const DEFAULT_LANG = 'en_US'

const dict = {
  // main.ts
  'Starting Crawl4AI': 0,
  'Web Interface': 1,
  'The web interface is ready': 2,
  'The web interface is not ready': 3,
  // actions/setApiToken.ts
  'Set API Token': 4,
  'Generate or rotate the Crawl4AI API token. Required for the server to bind a non-loopback interface so StartOS can reach it.': 5,
  'API Token': 6,
  'Use this token as `Authorization: Bearer <token>` on every API request. The service restarts automatically to pick up the new token.': 7,
  Token: 8,
  'Replaces the current API token, and restarts the service if it is running. Every client using the old token stops working, and the new one is shown only once.': 11,
  // actions/setOutputVolume.ts
  'Set Output Volume': 12,
  'Choose where Crawl4AI stores screenshot and PDF artifacts. Changing it restarts the service; existing artifacts are not moved.': 13,
  'Output Volume': 14,
  'Pick the package volume or a shared volume granted read/write to Crawl4AI. Artifacts go in a crawl4ai folder on a shared volume and still expire after an hour.': 15,
  'Package volume (default)': 16,
  '${name} (unavailable)': 17,
  'The selected volume is not a shared volume granted to Crawl4AI': 18,
  'The selected shared volume is granted read-only; artifacts cannot be written to it': 19,
  '${id} (not granted)': 26,
  // main.ts
  'Shared Output Volume': 20,
  'Using shared volume ${name} (folder crawl4ai)': 21,
  'The selected shared volume is no longer granted; using the package volume': 22,
  '${name} is granted read-only; using the package volume': 23,
  '${name} is not available; using the package volume': 24,
  '${name} is not usable (the crawl4ai folder could not be prepared); using the package volume': 25,
  // init/watchApiToken.ts
  'Set the API token so the server binds a non-loopback interface and StartOS can reach it.': 9,
  // interfaces.ts
  'Playground, API, monitor, and MCP endpoints on a single HTTP port.': 10,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict
