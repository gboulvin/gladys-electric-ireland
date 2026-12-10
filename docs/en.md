# Electric Ireland

Smart TOU bands (night / boost / day) and daily electricity consumption from your Electric Ireland account. Cloud service, Ireland only.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Electric Ireland** and click **Install**.
3. Wait for the container to start.

## Configuration

Open the **Configuration** tab and fill in the e-mail, password and account number of your Electric Ireland online account (the number printed on your bill). Adjust the Smart TOU hours (Irish time) if your plan differs: night 23-8 and boost 2-4 by default. Use **Test the connection**, then save.

## Usage

Open the discovery tab and add the **Electric Ireland** device. It exposes the last complete day: total consumption (with history, usable in the Gladys energy dashboard) and the kWh of the night, boost and day bands. Electric Ireland publishes the data with a delay, usually the next day. The current band is computed locally from the clock.

## Scenes and dashboards

- **Trigger "Tariff band changed"**: fires when the band switches (night, boost, day); filter on the new band.
- **Trigger "New consumption data"**: a new day was published; gives the date and the kWh of each band.
- **Action "Refresh consumption"**: reads the account now and returns the last day's kWh and the current band.
- **Widget "Electric Ireland"**: current band, next change, last day consumption and a refresh button.

## Limits

Electric Ireland has no public API: the integration reads the customer portal, which can change without notice. Your password is stored by Gladys and never logged.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-electric-ireland/issues).
