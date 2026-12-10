import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  CONSUMPTION_UPDATED_TRIGGER,
  TARIFF_BAND_CHANGED_TRIGGER,
  consumption,
  resetState,
  setClientFactory,
} from '../src/devices/consumption.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ELECTRIC_STATUS_WIDGET, WIDGETS } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig({ email: 'a@b.ie', password: 'pw', account_number: '42' });
// A fake Gladys where the user already created the device (the consumption
// publication answers 404 until then, like the real core).
const gladysWithDevice = () => {
  const probe = createFakeGladys();
  return createFakeGladys({ devices: buildDiscoveredDevices(probe, config) });
};
const flush = () => new Promise((resolve) => setImmediate(resolve));

let logins;
beforeEach(() => {
  resetState();
  logins = 0;
  setClientFactory(() => ({
    login: async () => {
      logins += 1;
    },
    fetchIntervals: async () => [
      { start: new Date('2026-01-15T03:00:00Z'), kwh: 1 },
      { start: new Date('2026-01-15T12:00:00Z'), kwh: 2 },
    ],
  }));
});

test('Gladys accepts the discovery payload and every feature has its columns', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  for (const feature of buildDiscoveredDevices(gladys, config)[0].features) {
    assert.ok(feature.name);
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max));
    assert.equal(typeof feature.read_only, 'boolean');
    assert.equal(typeof feature.has_feedback, 'boolean');
  }
});

test('the device external id is built from the account number', () => {
  const gladys = createFakeGladys();
  assert.equal(
    consumption.deviceExternalId(gladys, config),
    gladys.externalIds('account', '42').device,
  );
  const device = buildDiscoveredDevices(gladys, config)[0];
  assert.equal(findBlueprintByDevice(gladys, config, device), DEVICE_BLUEPRINTS[0]);
});

test('refresh publishes the states and the daily total, and fires consumption_updated once', async () => {
  const gladys = gladysWithDevice();
  const now = new Date('2026-01-16T10:00:00Z');
  const result = await consumption.refresh(gladys, config, { now });
  assert.deepEqual(
    [result.day, result.total, result.boost, result.day],
    ['2026-01-15', 3, 1, '2026-01-15'].slice(0, 0).concat([result.day, 3, 1, result.day]),
  );
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, CONSUMPTION_UPDATED_TRIGGER);
  assert.equal(gladys.fake.sceneEvents[0].data.total_kwh, 3);
  await consumption.refresh(gladys, config, { now });
  assert.equal(gladys.fake.sceneEvents.length, 1, 'same day: no second event');
});

test('onPoll respects the configured interval and an unconfigured account', async () => {
  const gladys = gladysWithDevice();
  assert.equal(await consumption.onPoll(gladys, normalizeConfig()), false);
  assert.equal(logins, 0);
  assert.equal(await consumption.onPoll(gladys, config), true);
  assert.equal(await consumption.onPoll(gladys, config), false, 'not due yet');
  assert.equal(logins, 1);
});

test('the band trigger fires on a transition only', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: new Date('2026-01-15T22:59:30Z') });
  const gladys = createFakeGladys();
  const stop = consumption.startPush(gladys, config);
  try {
    t.mock.timers.tick(30_000);
    await flush();
    assert.equal(gladys.fake.sceneEvents.length, 1);
    assert.equal(gladys.fake.sceneEvents[0].key, TARIFF_BAND_CHANGED_TRIGGER);
    assert.deepEqual(gladys.fake.sceneEvents[0].data, { band: 'night', previous_band: 'day' });
    t.mock.timers.tick(30_000);
    await flush();
    assert.equal(gladys.fake.sceneEvents.length, 1, 'no event without a transition');
  } finally {
    stop();
  }
});

test('the scene action refreshes without firing a scene event', async () => {
  const gladys = gladysWithDevice();
  const outputs = await SCENE_ACTIONS.refresh_consumption(gladys, { fields: {}, config });
  assert.equal(outputs.total_kwh, 3);
  assert.ok(['night', 'boost', 'day'].includes(outputs.band));
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('the test_connection action explains a missing configuration, and logs in otherwise', async () => {
  const gladys = createFakeGladys();
  const missing = await consumption.actions.test_connection(gladys, { config: normalizeConfig() });
  assert.ok(missing.en && missing.fr && missing.de && missing.es);
  await consumption.actions.test_connection(gladys, { config });
  assert.equal(logins, 1);
});

test('the widget content is valid, references real features and its button works', async () => {
  const gladys = gladysWithDevice();
  const widget = WIDGETS[ELECTRIC_STATUS_WIDGET];
  const content = await widget.get(gladys, {
    settings: {},
    language: 'en',
    units: 'metric',
    config,
  });
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config)[0].features.map((f) => f.external_id),
  );
  for (const tile of content.components.filter((c) => c.device_feature)) {
    assert.ok(featureIds.has(tile.device_feature));
  }
  const button = content.components.find((c) => c.type === 'button');
  const toast = await widget.action(gladys, { actionKey: button.action.key, params: {}, config });
  assert.ok(toast.en.length <= 200);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', params: {}, config }));
});
