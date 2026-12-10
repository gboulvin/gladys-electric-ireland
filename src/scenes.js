// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`). Triggers are fired by
// src/devices/consumption.js. An action never fires a scene event itself: a
// scene bound to that event would loop through the integration.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { consumption } from './devices/consumption.js';
import { bandAt } from './tariff.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the account now. Outputs: the last day's kWh and the current band.
  async refresh_consumption(gladys, { config }) {
    logger.info('Scene action refresh_consumption');
    const result = await consumption.refresh(gladys, config, { notify: false });
    return {
      total_kwh: result.total,
      night_kwh: result.night,
      band: bandAt(new Date(), config),
    };
  },
};
