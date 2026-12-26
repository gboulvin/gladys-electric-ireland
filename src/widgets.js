// -----------------------------------------------------------------------------
// Dashboard widget: current Smart TOU band, next change, last day's kWh.
// Declarative content only (see the SDK README); live tiles follow the
// published device states.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { consumption, FEATURE } from './devices/consumption.js';
import { BANDS, bandAt, nextChange } from './tariff.js';

const logger = createLogger({ name: 'widgets' });

export const ELECTRIC_STATUS_WIDGET = 'electric_status';
const REFRESH_ACTION = 'refresh';

const BAND_TEXT = {
  [BANDS.NIGHT]: {
    value: { en: 'Night', fr: 'Nuit', de: 'Nacht', es: 'Noche' },
    color: WIDGET_COLORS.INFO,
  },
  [BANDS.BOOST]: {
    value: { en: 'Boost', fr: 'Boost', de: 'Boost', es: 'Boost' },
    color: WIDGET_COLORS.SUCCESS,
  },
  [BANDS.DAY]: {
    value: { en: 'Day', fr: 'Jour', de: 'Tag', es: 'Día' },
    color: WIDGET_COLORS.WARNING,
  },
};

// Built once: each Intl.DateTimeFormat holds native memory the GC does not
// see, so creating one per render makes the container grow until it is killed.
const hhmmFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Dublin',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const hhmm = (date) => hhmmFormat.format(date);

export const WIDGETS = {
  [ELECTRIC_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${ELECTRIC_STATUS_WIDGET}`);
      const ids = gladys.externalIds('account', config.account_number || 'unconfigured');
      const now = new Date();
      const next = nextChange(now, config);
      const items = [
        {
          label: {
            en: 'Current band',
            fr: 'Tranche actuelle',
            de: 'Aktueller Tarif',
            es: 'Tarifa actual',
          },
          icon: 'clock',
          ...BAND_TEXT[bandAt(now, config)],
        },
      ];
      if (next) {
        items.push({
          label: {
            en: 'Next change',
            fr: 'Prochain changement',
            de: 'Nächster Wechsel',
            es: 'Próximo cambio',
          },
          icon: 'calendar',
          value: `${hhmm(next.at)} (${next.band})`,
          color: WIDGET_COLORS.NEUTRAL,
        });
      }
      return {
        ttl_seconds: 300,
        components: [
          { type: 'status', items },
          {
            type: 'value',
            label: { en: 'Last day', fr: 'Dernier jour', de: 'Letzter Tag', es: 'Último día' },
            icon: 'zap',
            device_feature: ids.feature(FEATURE.TOTAL),
          },
          {
            type: 'value',
            label: {
              en: 'Night (last day)',
              fr: 'Nuit (dernier jour)',
              de: 'Nacht (letzter Tag)',
              es: 'Noche (último día)',
            },
            icon: 'moon',
            device_feature: ids.feature(FEATURE.NIGHT),
          },
          {
            type: 'button',
            label: {
              en: 'Refresh now',
              fr: 'Rafraîchir',
              de: 'Jetzt aktualisieren',
              es: 'Actualizar ahora',
            },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: REFRESH_ACTION, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${ELECTRIC_STATUS_WIDGET}.${actionKey}`);
      if (actionKey !== REFRESH_ACTION) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const result = await consumption.refresh(gladys, config, { notify: false });
      return {
        en: `Updated: ${result.total} kWh on ${result.day}.`,
        fr: `Mis à jour : ${result.total} kWh le ${result.day}.`,
        de: `Aktualisiert: ${result.total} kWh am ${result.day}.`,
        es: `Actualizado: ${result.total} kWh el ${result.day}.`,
      };
    },
  },
};

export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
