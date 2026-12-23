import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ElectricIrelandClient,
  ElectricIrelandError,
  parseIntervals,
  summarize,
} from '../src/client.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig();

const response = (body, { ok = true, status = 200 } = {}) => ({
  ok,
  status,
  headers: { getSetCookie: () => ['session=abc; Path=/'] },
  text: async () => body,
  json: async () => JSON.parse(body),
});

test('parseIntervals accepts an array or an object and drops invalid rows', () => {
  const rows = [
    { start: '2026-01-15T00:00:00Z', kwh: 0.5 },
    { timestamp: 'nope', kwh: 1 },
    { start: '2026-01-15T00:30:00Z', consumption: '0.25' },
    { start: '2026-01-15T01:00:00Z', kwh: -1 },
  ];
  assert.equal(parseIntervals(rows).length, 2);
  assert.equal(parseIntervals({ intervals: rows }).length, 2);
  assert.throws(() => parseIntervals({ nothing: true }), ElectricIrelandError);
});

test('summarize splits the kWh per band', () => {
  const summary = summarize(
    parseIntervals([
      { start: '2026-01-15T03:00:00Z', kwh: 1 },
      { start: '2026-01-15T05:00:00Z', kwh: 2 },
      { start: '2026-01-15T12:00:00Z', kwh: 4 },
    ]),
    config,
  );
  assert.deepEqual(summary, { day: 4, night: 2, boost: 1, total: 7 });
});

test('login posts the credentials with the CSRF token and the session cookie, then reads', async () => {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, init });
    if (!init.method && !url.includes('Consumption'))
      return response('<input name="__RequestVerificationToken" type="hidden" value="tok">');
    if (init.method === 'POST') return response('<html>welcome</html>');
    return response(JSON.stringify([{ start: '2026-01-15T12:00:00Z', kwh: 3 }]));
  };
  const client = new ElectricIrelandClient({
    email: 'a@b.ie',
    password: 'pw',
    accountNumber: '42',
    fetchImpl,
  });
  await client.login();
  assert.match(String(calls[1].init.body), /__RequestVerificationToken=tok/);
  assert.equal(calls[1].init.headers.cookie, 'session=abc');
  const intervals = await client.fetchIntervals('2026-01-15');
  assert.equal(intervals[0].kwh, 3);
  assert.match(calls[2].url, /account=42&date=2026-01-15/);
  // A silent portal must not block the integration: every request has a deadline.
  for (const { init } of calls) assert.ok(init.signal instanceof AbortSignal);
});

test('a refused sign-in throws without leaking the password', async () => {
  const fetchImpl = async (url, init = {}) =>
    response(init.method ? '<input name="Password">' : '<html></html>');
  const client = new ElectricIrelandClient({
    email: 'a@b.ie',
    password: 'secret-pw',
    accountNumber: '1',
    fetchImpl,
  });
  await assert.rejects(
    client.login(),
    (err) => err instanceof ElectricIrelandError && !err.message.includes('secret-pw'),
  );
});
