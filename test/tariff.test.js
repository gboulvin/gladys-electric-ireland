import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bandAt, nextChange, irishDate, BANDS } from '../src/tariff.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig();
// January: Irish time is UTC.
const at = (hhmm) => new Date(`2026-01-15T${hhmm}:00Z`);

test('bands follow the default Smart TOU hours', () => {
  assert.equal(bandAt(at('12:00'), config), BANDS.DAY);
  assert.equal(bandAt(at('23:30'), config), BANDS.NIGHT);
  assert.equal(bandAt(at('01:00'), config), BANDS.NIGHT);
  assert.equal(bandAt(at('03:00'), config), BANDS.BOOST);
  assert.equal(bandAt(at('08:00'), config), BANDS.DAY);
});

test('Irish time is used in summer (UTC+1)', () => {
  assert.equal(bandAt(new Date('2026-07-15T22:30:00Z'), config), BANDS.NIGHT);
});

test('nextChange finds the next band switch', () => {
  const next = nextChange(at('12:00'), config);
  assert.equal(next.band, BANDS.NIGHT);
  assert.equal(next.at.toISOString(), '2026-01-15T23:00:00.000Z');
});

test('irishDate gives the local date', () => {
  assert.equal(irishDate(new Date('2026-07-15T23:30:00Z')), '2026-07-16');
});
