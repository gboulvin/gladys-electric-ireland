// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest defaults
// (test/manifest.test.js checks it).
//
// The tariff windows are hours of the day, in Irish time. Electric Ireland's
// Smart TOU plans change their windows from time to time: the user can adjust
// them instead of waiting for a new release.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  email: '',
  password: '',
  account_number: '',
  night_start: 23,
  night_end: 8,
  boost_start: 2,
  boost_end: 4,
  // Seconds between two reads of the account. The consumption is published
  // by Electric Ireland once a day, so an hourly read is plenty.
  poll_frequency: 3600,
};

const hour = (value, fallback) => {
  const number = Number(value ?? fallback);
  return Number.isInteger(number) && number >= 0 && number <= 23 ? number : fallback;
};

/**
 * Merge the user config with the defaults and force the types (a form can
 * send numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
    account_number: String(raw.account_number ?? '').trim(),
    night_start: hour(raw.night_start, DEFAULT_CONFIG.night_start),
    night_end: hour(raw.night_end, DEFAULT_CONFIG.night_end),
    boost_start: hour(raw.boost_start, DEFAULT_CONFIG.boost_start),
    boost_end: hour(raw.boost_end, DEFAULT_CONFIG.boost_end),
    poll_frequency: Number.isFinite(poll) ? Math.min(Math.max(poll, 900), 86400) : 3600,
  };
}

export const isConfigured = (config) =>
  Boolean(config.email && config.password && config.account_number);
