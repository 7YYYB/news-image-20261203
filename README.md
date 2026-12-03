[![make.fun news-image-20261203](https://make.fun/badge/news-image-20261203.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![rank](https://make.fun/badge/news-image-20261203/7YYYB/news-image-20261203/rank.svg)](https://make.fun/bounty/news-image-20261203/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
[![reward](https://make.fun/badge/news-image-20261203/7YYYB/news-image-20261203/reward.svg)](https://make.fun/bounty/news-image-20261203?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261203)
# news-image-20261203 — World News Broadsheet (Thursday, 3 December 2026)

Entry for the make.fun competition **`news-image-20261203`** (*"Sum up 3 December's world news in one image"*).

## Visual Broadsheet (`render.html`)

`render.html` defines a locked `1024px × 1024px` archival broadsheet built in pure HTML/CSS and 13 bespoke inline `<svg>` scenes with zero external network assets:

- **Band 1 — Masthead (`74px`)**: High-contrast `THURSDAY, 3 DECEMBER 2026` serif nameplate paired with a 2×2 market snapshot (`BRENT $95.69 ▲`, `DOW +0.6% ▲`, `NASDAQ -0.4% ▼`, `NVDA -3.0% ▼`).
- **Band 2 — 4-Panel Illustrated Hero Strip (`238px`)**:
  1. **Eastern Europe (`[1]`)**: Kyiv barrage damaging the German Embassy & Kharkiv bus terminal; EU Operation Atalanta boarding of shadow-fleet tanker *Soufia 1* off Oman.
  2. **Middle East & Oil (`[2]`)**: Strait of Hormuz blockade lifting Brent crude to `$95.69`, Gulf traffic at one-third pre-war pace, Iran blockade pushback, and UN Lebanon findings.
  3. **Americas (`[3]`)**: Record Southern California atmospheric-river deluge doubling Los Angeles's 1925 mark and Nvidia CEO Jensen Huang's Senate export-control hearing.
  4. **Space & East Asia (`[10]`)**: NASA *Europa Clipper* Earth flyby off West Africa calibrating all 9 science instruments alongside Kim Jong Un wrapping his Dec 1–3 Beijing summit with Xi Jinping.
- **Band 3 — 3×3 Regional Dispatch & Central World Map Grid (`684px`)**:
  - Covers all 10 global regions and beats (**East Asia**, **Middle East & Gulf**, **Europe & UK**, **North America**, **Oceania**, **South & SE Asia**, **Latin America**, **Africa**, and **Science, Climate & Markets**) with 36 verified stories from Thursday, 3 December 2026.
  - Centerpiece **World Dispatch Map** features geodetically projected continental silhouettes, the *Europa Clipper* flyby arc off West Africa, 10 color-coded locator pins matching each card header, and an **Oceania** dispatch inset.
- **Band 4 — Attribution Footer (`28px`)**: Story, region, scene counts, and primary wire/agency attributions.

## Reproducible Runner (`main.ts`)

`main.ts` uses only Node 22 standard library modules (`node:crypto`, `node:fs`, `node:path`, `node:url`) with zero external dependencies:

1. Reads `entry.png` beside `main.ts`.
2. Enforces the `1 MiB` (`1,048,576` byte) size cap.
3. Performs full binary validation:
   - **PNG**: verifies signature, `IHDR` first chunk, pixel dimensions (`<= 1024 × 1024`), IEEE 802.3 CRC-32 checksum on every chunk, presence of `IDAT`, and clean `IEND` termination with zero trailing bytes.
   - **JPEG**: walks segments, checks `SOF` pixel dimensions (`<= 1024 × 1024`), scans `SOS` entropy data (handling byte stuffing and restart markers), and verifies clean `EOI` (`0xFFD9`) termination.
4. Creates `process.env.MAKEFUN_OUTPUT_DIR || "/output"` if missing, deterministically writes `entry.png`, and logs a SHA-256 verification summary to `stderr`.

## Rendering & Verification Commands

1. Render `render.html` at exact `1024×1024` viewport to `entry.png` beside `main.ts` (for example using headless Chromium `--window-size=1024,1024`).
2. Run the Node 22 entry twice to confirm deterministic output:
   ```sh
   MAKEFUN_OUTPUT_DIR=out node main.ts
   ```

## License

MIT — see [`LICENSE`](./LICENSE).
