import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG, isConfigured } from '../src/config.js';

test('normalizeConfig returns the defaults with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces strings and rejects invalid hours', () => {
  const config = normalizeConfig({ night_start: '22', boost_start: '99', poll_frequency: '60' });
  assert.equal(config.night_start, 22);
  assert.equal(config.boost_start, DEFAULT_CONFIG.boost_start);
  assert.equal(config.poll_frequency, 900, 'the interval is clamped to 15 minutes');
});

test('isConfigured needs e-mail, password and account number', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(
    isConfigured(normalizeConfig({ email: 'a@b.ie', password: 'x', account_number: '1' })),
    true,
  );
});
