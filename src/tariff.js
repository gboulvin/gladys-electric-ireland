// -----------------------------------------------------------------------------
// Smart TOU tariff bands, computed LOCALLY from the clock: no network needed.
//   boost : the short, cheapest window inside the night (e.g. 02:00-04:00)
//   night : the night rate (e.g. 23:00-08:00)
//   day   : everything else
// Windows are hours in Irish time and may wrap over midnight.
// -----------------------------------------------------------------------------

export const BANDS = { NIGHT: 'night', BOOST: 'boost', DAY: 'day' };
export const TIMEZONE = 'Europe/Dublin';

const hourFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIMEZONE,
  hour: 'numeric',
  hourCycle: 'h23',
});
const dateFormat = new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE });

/** Hour (0-23) of an instant, in Irish time. */
export const irishHour = (date) => Number(hourFormat.format(date));

/** Local date `YYYY-MM-DD` of an instant, in Irish time. */
export const irishDate = (date) => dateFormat.format(date);

const inWindow = (hour, start, end) =>
  start === end ? false : start < end ? hour >= start && hour < end : hour >= start || hour < end;

/** Band in force at an instant. The boost wins over the night. */
export function bandAt(date, config) {
  const hour = irishHour(date);
  if (inWindow(hour, config.boost_start, config.boost_end)) return BANDS.BOOST;
  if (inWindow(hour, config.night_start, config.night_end)) return BANDS.NIGHT;
  return BANDS.DAY;
}

/** First instant (minute precision, within 24 h) where the band differs. */
export function nextChange(date, config) {
  const current = bandAt(date, config);
  const start = Math.floor(date.getTime() / 60000) * 60000;
  for (let minute = 1; minute <= 1440; minute += 1) {
    const candidate = new Date(start + minute * 60000);
    const band = bandAt(candidate, config);
    if (band !== current) return { at: candidate, band };
  }
  return null;
}
