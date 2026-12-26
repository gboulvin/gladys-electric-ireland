# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.2] - 2026-12-26

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- Memory growth: date formatters are now built once and reused instead of at every call.

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- An Electric Ireland server that never answers no longer blocks the integration
  for up to five minutes: every request now gives up after 15 seconds.

## [1.1.0] - 2026-12-10

### Added

- First version of the Electric Ireland integration, created from the Gladys JavaScript template.
- Electric Ireland account device: last complete day's consumption (daily history) and kWh per Smart TOU band (night, boost, day), read from the customer portal (cloud, Ireland).
- Smart TOU bands computed locally, with configurable hours in Irish time.
- Scene triggers `tariff_band_changed` and `consumption_updated`, scene action `refresh_consumption`, dashboard widget `electric_status`, and a "Test the connection" button.
- Manifest texts and documentation in English, French, German and Spanish; new cover.

### Changed

- The SDK `@gladysassistant/integration-sdk` is on its latest version (0.16.1): no upgrade needed.

### Removed

- The template's demo devices (weather station, plug, light, switch, motion sensor, camera), the Open-Meteo driver and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-electric-ireland/compare/v1.1.2...HEAD
[1.1.2]: https://github.com/gboulvin/gladys-electric-ireland/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/gboulvin/gladys-electric-ireland/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-electric-ireland/releases/tag/v1.1.0
