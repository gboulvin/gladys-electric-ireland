// -----------------------------------------------------------------------------
// Device: the ELECTRIC IRELAND ACCOUNT (one smart meter).
//
// Features: the day's total consumption (daily history, fed with
// upsertEnergyConsumption) and the kWh of each Smart TOU band (night, boost,
// day) of the last complete day. The current band is computed locally and
// fires a scene trigger at every change.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { ElectricIrelandClient, summarize } from '../client.js';
import { isConfigured } from '../config.js';
import { bandAt, irishDate } from '../tariff.js';

const logger = createLogger({ name: 'electric-ireland' });

const DEVICE_TYPE = 'account';

export const TARIFF_BAND_CHANGED_TRIGGER = 'tariff_band_changed';
export const CONSUMPTION_UPDATED_TRIGGER = 'consumption_updated';

export const FEATURE = {
  TOTAL: 'total',
  NIGHT: 'night',
  BOOST: 'boost',
  DAY: 'day',
};

// The account number is what Electric Ireland gives the customer: stable.
const platformId = (config) => config.account_number || 'unconfigured';

// Runtime state shared with the widget and the scene action.
export const state = { lastRead: undefined, summary: undefined, date: undefined, band: undefined };

let clientFactory = (config) =>
  new ElectricIrelandClient({
    email: config.email,
    password: config.password,
    accountNumber: config.account_number,
  });

/** Tests swap the portal client for a fake one. */
export function setClientFactory(factory) {
  clientFactory = factory;
}

export function resetState() {
  Object.assign(state, {
    lastRead: undefined,
    summary: undefined,
    date: undefined,
    band: undefined,
  });
}

const yesterday = (now) => irishDate(new Date(now.getTime() - 24 * 3600 * 1000));

const energyFeature = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
  type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.ENERGY,
  unit: DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
  min: 0,
  max: 1000,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

export const consumption = {
  key: DEVICE_TYPE,

  deviceExternalId(gladys, config) {
    return gladys.externalIds(DEVICE_TYPE, platformId(config)).device;
  },

  buildDevice(gladys, config) {
    const ids = gladys.externalIds(DEVICE_TYPE, platformId(config));
    return {
      name: 'Electric Ireland',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Daily consumption',
          external_id: ids.feature(FEATURE.TOTAL),
          category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
          type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.DAILY_CONSUMPTION,
          unit: DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
          min: 0,
          max: 1000,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        energyFeature(ids, FEATURE.NIGHT, 'Night consumption (last day)'),
        energyFeature(ids, FEATURE.BOOST, 'Boost consumption (last day)'),
        energyFeature(ids, FEATURE.DAY, 'Day consumption (last day)'),
      ],
    };
  },

  /**
   * Read the last complete day from the portal and publish it.
   * `notify`: fire `consumption_updated` for a day not seen yet. Never set it
   * from a received scene action (a scene bound to the trigger would loop).
   */
  async refresh(gladys, config, { notify = true, now = new Date() } = {}) {
    if (!isConfigured(config)) {
      throw new Error('Electric Ireland account not configured');
    }
    const ids = gladys.externalIds(DEVICE_TYPE, platformId(config));
    const day = yesterday(now);
    const client = clientFactory(config);
    await client.login();
    const summary = summarize(await client.fetchIntervals(day), config);

    await gladys.publishStates([
      { device_feature_external_id: ids.feature(FEATURE.NIGHT), state: summary.night },
      { device_feature_external_id: ids.feature(FEATURE.BOOST), state: summary.boost },
      { device_feature_external_id: ids.feature(FEATURE.DAY), state: summary.day },
    ]);
    await gladys.publishEnergyConsumption(ids.feature(FEATURE.TOTAL), [
      { date: day, kwh: summary.total },
    ]);

    const isNewDay = state.date !== day;
    state.summary = summary;
    state.date = day;
    state.lastRead = now.getTime();
    if (notify && isNewDay) {
      await gladys.publishSceneEvent(CONSUMPTION_UPDATED_TRIGGER, {
        date: day,
        total_kwh: summary.total,
        night_kwh: summary.night,
        boost_kwh: summary.boost,
        day_kwh: summary.day,
      });
    }
    return { day, ...summary };
  },

  // Gladys polls once a minute at most: the configured interval is applied
  // here by skipping the polls in between. A failed read is retried next poll.
  async onPoll(gladys, config) {
    const now = new Date();
    if (
      state.lastRead !== undefined &&
      now - state.lastRead < config.poll_frequency * 1000 - 30000
    ) {
      return false;
    }
    if (!isConfigured(config)) return false;
    await this.refresh(gladys, config, { now });
    return true;
  },

  // The band comes from the clock: check every 30 s, fire once per transition.
  startPush(gladys, config) {
    const tick = async () => {
      const now = new Date();
      const band = bandAt(now, config);
      if (state.band === band) return;
      const previous = state.band;
      state.band = band;
      if (previous === undefined) return; // first observation: no transition
      try {
        await gladys.publishSceneEvent(TARIFF_BAND_CHANGED_TRIGGER, {
          band,
          previous_band: previous,
        });
        gladys.requestWidgetRefresh('electric_status');
      } catch (err) {
        logger.error('Tariff band event publication failed', err);
      }
    };
    state.band = bandAt(new Date(), config);
    const interval = setInterval(tick, 30_000);
    return () => clearInterval(interval);
  },

  sceneTriggers: [TARIFF_BAND_CHANGED_TRIGGER, CONSUMPTION_UPDATED_TRIGGER],

  actions: {
    async test_connection(gladys, { config }) {
      if (!isConfigured(config)) {
        return {
          en: 'Fill in the e-mail, password and account number first.',
          fr: "Renseignez d'abord l'e-mail, le mot de passe et le numéro de compte.",
          de: 'Geben Sie zuerst E-Mail, Passwort und Kontonummer ein.',
          es: 'Introduzca primero el correo, la contraseña y el número de cuenta.',
        };
      }
      const client = clientFactory(config);
      await client.login();
      return {
        en: 'Connection to Electric Ireland OK.',
        fr: 'Connexion à Electric Ireland réussie.',
        de: 'Verbindung zu Electric Ireland erfolgreich.',
        es: 'Conexión con Electric Ireland correcta.',
      };
    },
  },
};
