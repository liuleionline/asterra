# ASTERRA · 星临

**Anywhere on Earth. A Universe Above.**

Spin the globe, choose an observing site and a local date, then explore the stars above it. The atlas runs offline in a single HTML file. Its interface and constellation stories are in Simplified Chinese.

[Download ASTERRA.html](https://github.com/liuleionline/asterra/releases/latest/download/ASTERRA.html) · [Opening film](https://github.com/liuleionline/asterra/releases/download/v1.0.0/ASTERRA-opening.mp4) · [中文](README.md)

![The Milky Way and Sagittarius above Chengdu](docs/sky.jpg)

## Explore

1. Open the downloaded file in Chrome or Edge. If you downloaded the source ZIP, extract it first and open `index.html`. No installation or server is needed.
2. Choose a point on the globe or press `/` to find a city or coordinates. Set the local date and time, then select **进入星空** to enter the sky.
3. Hover near a constellation to trace its lines. Click or tap to pin it. Drag to turn, scroll or pinch to zoom.
4. Use the timeline to follow the night. Try Queenstown, New Zealand on 21 September 2026 at 22:00 local time, then look south for Crux.

The audio button at the lower left starts the original score. Skip the opening with `Esc` and replay it using the logo at the top left of the globe. The atlas respects reduced-motion settings.

| Action | Key |
| --- | --- |
| Constellation guide, all lines, star trails | `G`, `L`, `T` |
| Play through the night, music | `Space`, `M` |
| Full screen, hide controls, export PNG | `F`, `H`, `S` |
| Reset view, return to Earth, cancel | `R`, `E`, `Esc` |

![Star trails around the north celestial pole](docs/trails.jpg)

## What is simulated

ASTERRA uses 9,096 bright star records, all 88 constellations and a gazetteer of 34,297 locations. J2000 coordinates, precession, local sidereal time and observer position determine the sky. Browser time zone rules handle local dates and daylight saving. Coordinate-based time zones are approximate near borders and at sea.

The scene assumes a clear, dark sky and ignores moonlight and light pollution. The Milky Way, terrain and globe lighting are artistic renderings. The Moon, planets and artificial satellites are omitted. Stellar proper motion and atmospheric refraction are not applied.

## Build and test

The repository includes the complete HTML. To edit it, change the modules in `src/` and regenerate the file using Python 3.10+ with no third-party packages.

```sh
python tools/build.py
python tools/build.py --check
node tests/astronomy.cjs
```

The last command runs the optional numerical regression tests with Node.js 18+. See [development notes](docs/DEVELOPMENT.md) for offline browser tests and optional source material for the artwork and score.

## Credits and license

The original code is [MIT-licensed](LICENSE). See [third-party credits](THIRD_PARTY.md) for the separate terms covering the star catalogue, line data, imagery, geographic data, icons and samples.
