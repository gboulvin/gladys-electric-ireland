// -----------------------------------------------------------------------------
// Electric Ireland account client (cloud).
//
// Electric Ireland has no public API: like the Home Assistant integration, it
// signs in to the customer portal with the account e-mail and password and
// reads the half-hourly consumption of the smart meter. The portal is not a
// documented interface, so the paths live in ENDPOINTS and the parsing is
// tolerant. `fetchImpl` is injected: the tests never touch the network.
// Credentials are never logged.
// -----------------------------------------------------------------------------

import { bandAt, BANDS } from './tariff.js';

export const ENDPOINTS = {
  base: 'https://youraccountonline.electricireland.ie',
  login: '/',
  consumption: '/MyAccount/Insights/Consumption',
};

export class ElectricIrelandError extends Error {}

// `fetch` alone waits up to 5 minutes for a silent server.
const REQUEST_TIMEOUT_MS = 15_000;

const parseCookies = (response) =>
  (response.headers?.getSetCookie?.() ?? []).map((cookie) => cookie.split(';')[0]);

export class ElectricIrelandClient {
  constructor({ email, password, accountNumber, fetchImpl = globalThis.fetch }) {
    this.email = email;
    this.password = password;
    this.accountNumber = accountNumber;
    this.fetch = fetchImpl;
    this.cookies = new Map();
  }

  remember(response) {
    for (const cookie of parseCookies(response)) {
      const [name, ...rest] = cookie.split('=');
      this.cookies.set(name, rest.join('='));
    }
  }

  async request(path, init = {}) {
    const cookie = [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; ');
    const response = await this.fetch(`${ENDPOINTS.base}${path}`, {
      ...init,
      headers: { ...(init.headers ?? {}), ...(cookie ? { cookie } : {}) },
      redirect: 'follow',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    this.remember(response);
    return response;
  }

  /** Sign in; throws an ElectricIrelandError when the portal refuses. */
  async login() {
    const page = await this.request(ENDPOINTS.login);
    const html = await page.text();
    const token = html.match(/name="__RequestVerificationToken"[^>]*value="([^"]+)"/)?.[1];
    const body = new URLSearchParams({
      UserName: this.email,
      Password: this.password,
      ...(token ? { __RequestVerificationToken: token } : {}),
    });
    const response = await this.request(ENDPOINTS.login, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!response.ok) {
      throw new ElectricIrelandError(`Sign-in refused (HTTP ${response.status})`);
    }
    const after = await response.text();
    if (/name="Password"/i.test(after)) {
      throw new ElectricIrelandError('Sign-in refused: wrong e-mail or password');
    }
  }

  /**
   * Half-hourly readings of one local day: `[{ start: Date, kwh: number }]`.
   * @param {string} day `YYYY-MM-DD`
   */
  async fetchIntervals(day) {
    const query = new URLSearchParams({ account: this.accountNumber, date: day });
    const response = await this.request(`${ENDPOINTS.consumption}?${query}`);
    if (!response.ok) {
      throw new ElectricIrelandError(`Consumption request failed (HTTP ${response.status})`);
    }
    return parseIntervals(await response.json());
  }
}

/** Accept `[...]` or `{ intervals: [...] }`; rows carry a start and a kWh. */
export function parseIntervals(payload) {
  const rows = Array.isArray(payload) ? payload : (payload?.intervals ?? payload?.data);
  if (!Array.isArray(rows)) {
    throw new ElectricIrelandError('Unexpected consumption format');
  }
  return rows
    .map((row) => ({
      start: new Date(row.start ?? row.timestamp ?? row.date),
      kwh: Number(row.kwh ?? row.consumption ?? row.value),
    }))
    .filter(
      (row) => !Number.isNaN(row.start.getTime()) && Number.isFinite(row.kwh) && row.kwh >= 0,
    );
}

/** Total and per-band kWh of a day of readings, bands from the tariff config. */
export function summarize(intervals, config) {
  const sums = { [BANDS.DAY]: 0, [BANDS.NIGHT]: 0, [BANDS.BOOST]: 0 };
  for (const { start, kwh } of intervals) {
    sums[bandAt(start, config)] += kwh;
  }
  const round = (value) => Math.round(value * 1000) / 1000;
  const result = Object.fromEntries(Object.entries(sums).map(([band, v]) => [band, round(v)]));
  return { ...result, total: round(Object.values(sums).reduce((a, b) => a + b, 0)) };
}
