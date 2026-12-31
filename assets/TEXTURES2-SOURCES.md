# planet-textures2.js 출처 / Sources

Attribution: **Solar System Scope (solarsystemscope.com), CC BY 4.0** — https://www.solarsystemscope.com/textures/
License: https://creativecommons.org/licenses/by/4.0/

Downloaded 2026-12-31. All seven files verified as real images (JPEG `FFD8FF` / PNG `89504E47` magic bytes, opened with PIL).

| key in `window.PLANET_TEXTURES2` | source URL | original | processing |
|---|---|---|---|
| `mercury` | https://www.solarsystemscope.com/textures/download/2k_mercury.jpg | 2048x1024 JPEG | resized to 1024x512 (Lanczos), JPEG q82, base64 |
| `venus` | https://www.solarsystemscope.com/textures/download/2k_venus_atmosphere.jpg | 2048x1024 JPEG | same as above (cloud-top/atmosphere map, not surface) |
| `saturn` | https://www.solarsystemscope.com/textures/download/2k_saturn.jpg | 2048x1024 JPEG | same as above |
| `uranus` | https://www.solarsystemscope.com/textures/download/2k_uranus.jpg | 2048x1024 JPEG | same as above |
| `neptune` | https://www.solarsystemscope.com/textures/download/2k_neptune.jpg | 2048x1024 JPEG | same as above |
| `moon` | https://www.solarsystemscope.com/textures/download/2k_moon.jpg | 2048x1024 JPEG | same as above |
| `saturnRing` | https://www.solarsystemscope.com/textures/download/2k_saturn_ring_alpha.png | 2048x125 RGBA PNG | resized to 1024x62 (Lanczos), alpha kept, PNG optimized, base64. Radial strip: x = inner edge -> outer edge |

No fallback to NASA maps was needed.

Not textured (render procedurally): Pluto, Ceres, Phobos, Deimos and all other moons.

Related data files (not textures):
- `solar-elements.json` — JPL SSD Approximate Positions of the Planets, Table 1 (https://ssd.jpl.nasa.gov/planets/approx_pos.html); Ceres and Pluto converted from JPL SBDB API (https://ssd-api.jpl.nasa.gov/sbdb.api).
- `moons.json` — NASA NSSDC Planetary Fact Sheets (https://nssdc.gsfc.nasa.gov/planetary/factsheet/) and JPL SSD satellite data (https://ssd.jpl.nasa.gov/sats/).
