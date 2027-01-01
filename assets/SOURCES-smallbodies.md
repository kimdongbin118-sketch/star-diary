# SOURCES - assets/smallbodies.js (window.SMALL_BODIES)

Access date for every source below: 2027-01-01.

## Orbits

1. **JPL Small-Body Database (SBDB) API**, NASA/JPL Solar System Dynamics.
   `https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=<id>&phys-par=1&full-prec=1`
   ids: 4, 2, 101955, 162173, 486958, 136199, 136108, 136472, 1P, 67P, 2P.
   Terms: US Government (NASA/JPL) public data. JPL asks users to credit "NASA/JPL-Caltech SSD". No license restrictions on the numbers.
   Used for `raw` (osculating heliocentric ecliptic J2000 elements at the SBDB epoch, full precision), `periodYears` (= `per`/365.25), and `orbitSource` (orbit solution id + solution date).
   Epochs: JD 2461200.5 (2026-07-04; Vesta, Pallas, Ryugu, Arrokoth, Eris, Haumea, Makemake), 2455562.5 (2011; Bennu), 2439875.5 (1968; Halley), 2457305.5 (2015; 67P), 2460750.5 (2025; Encke).

2. **JPL Horizons API** (same terms as above).
   `https://ssd.jpl.nasa.gov/api/horizons.api?...EPHEM_TYPE=VECTORS|ELEMENTS&CENTER='500@10'&REF_PLANE=ECLIPTIC&TLIST='2461406.5'`
   - VECTORS at 2027-01-01 00:00 TDB for all 11 bodies: used only to check accuracy (not stored).
   - ELEMENTS at 2027-01-01 TDB for Bennu (JPL#118), 1P/Halley (JPL#75), 67P (JPL#K284/1): stored as `el2027` because their SBDB epochs are old.

### Conversion (done by me, not from a source)
`el = [[a, e, i, L, varpi, Omega], [0, 0, 0, Ldot, 0, 0]]` at J2000 (JD 2451545.0), with
M(J2000) = ma + n x (2451545.0 - epochJD), L = Omega + w + M, varpi = Omega + w, Ldot = n x 36525 (deg per Julian century).
This is pure two-body (Kepler) motion, so it gives exactly the same orbit as the raw elements.

### Checks run
- The raw elements propagated directly and the `el` format run through a copy of astronomy.js `planet()` (E = M start, 15 Newton steps) agree within 4e-9 AU at 4001 dates over plus or minus 50 years around each epoch. This includes Halley's 1986 perihelion (e = 0.968), so the existing solver converges for these orbits.
- Compared with Horizons (planet perturbations and comet non-gravitational forces included) at 2027-01-01, `el` is off by: Vesta 0.00008 AU, Pallas 0.00009, Ryugu 0.00012, Arrokoth/Eris/Haumea/Makemake 0.00018, Encke 0.00078, **Bennu 0.046, Halley 0.185, 67P 0.380 AU**. `el2027` for Bennu, Halley, and 67P matches Horizons within 5e-10 AU at that date.
- Far from the epoch, two-body propagation is approximate. Planet perturbations are ignored (67P's 2018 Jupiter approach changed its inclination from 7.0 to 3.9 deg), and so are Halley/Encke/67P outgassing forces.

## Physical data
| body | radiusKm basis | rotation | source |
|---|---|---|---|
| Vesta | diameter 522.77 km / 2; extent 569x554x453 | 5.3421276322 h | SBDB phys_par (Park et al. 2025, Nat Astron) |
| Pallas | diameter 513 km / 2; extent 568x532x448 | 7.8132214 h | SBDB phys_par (Marsset et al. 2020; Carry et al. 2010) |
| Bennu | diameter 0.48444 km / 2; extent 0.5047x0.4918x0.4567 | 4.296061 h | SBDB phys_par (Daly et al. 2020; Hergenrother et al. 2019) |
| Ryugu | diameter 0.896 km / 2; extent 1.004x0.876 | 7.63262 h | SBDB phys_par (Watanabe et al. 2019, Science) |
| Arrokoth | volume-equivalent diameter 19.896 km / 2 (approx.); 34.546x19.838x13.822 km; lobes Wenu about 20 km, Weeyo about 15 km | 15.938 h | Wikipedia "486958 Arrokoth" infobox (Porter et al. 2024; Buie et al. 2020). SBDB lists LCDB 15.918 h |
| Eris | mean radius 1163 km (diameter 2326) | 15.786 d = 378.9 h (synchronous with Dysnomia) | Wikipedia "Eris (dwarf planet)" (Sicardy et al. 2011; Szakats et al. 2022). SBDB lists an older LCDB value of 25.9 h |
| Haumea | mean diameter 1544 km / 2 (approx.; triaxial 2122x1688x1036 km) | 3.915341 h | Wikipedia "Haumea" (Proudfoot 2026 dims; rotation ref TNOsCool12) |
| Makemake | mean radius 715 km (1434x1420 km) | 22.8266 h (11.4133 h also possible) | Wikipedia "Makemake" (Brown 2013; Hromakina 2019); SBDB LCDB 22.8266 h |
| 1P/Halley | diameter 11 km / 2 (approx.); about 15x8 km nucleus | omitted (complex spin) | SBDB phys_par (Lamy et al. 2004; Keller et al. 1987) |
| 67P | SBDB diameter 3.4 km / 2 (approx.); lobes 4.1x3.3x1.8 and 2.6x2.3x1.8 km | 12.4043 h (post-2015; SBDB lists 12.76129 h from 2014) | SBDB (Sierks et al. 2015); Wikipedia "67P/Churyumov-Gerasimenko" (Mottola 2014, ESA 2015) |
| 2P/Encke | diameter 4.8 km / 2 (approx.) | 11.083 h | SBDB phys_par (Lamy et al. 2004; LCDB) |

Wikipedia: `https://en.wikipedia.org/w/index.php?title=<page>&action=raw` for pages 4_Vesta, 2_Pallas, 101955_Bennu, 162173_Ryugu, 486958_Arrokoth, Eris_(dwarf_planet), Haumea, Makemake, Halley's_Comet, 67P/Churyumov-Gerasimenko, Comet_Encke. License: CC BY-SA 4.0. Only individual facts and numbers are used; no text is copied.

## Facts in factKo
- Vesta: second-most-massive body in the asteroid belt; Rheasilvia south-pole basin is about 500 km across (Wikipedia 4 Vesta; Dawn results).
- Pallas: inclination 34.9 deg (SBDB i), diameter 513 km (SBDB).
- Bennu: 121.6 g of sample returned in 2023 (Wikipedia 101955 Bennu); rotation 4.3 h (SBDB).
- Ryugu: about 5.4 g of sample returned in 2020 (Wikipedia 162173 Ryugu); the name means "Dragon Palace" from the Urashima Taro folk tale.
- Arrokoth: New Horizons flyby on 2019-01-01; length about 35 km (34.5 km).
- Eris: diameter about 2326 km; heliocentric period about 560 yr (SBDB per 204,517 d = 559.9 yr); moon Dysnomia.
- Haumea: rotation 3.9 h, elongated shape; ring found in 2017 (Wikipedia Haumea).
- Makemake: found 2005-03-31, just after Easter, and named for the Rapa Nui (Easter Island) creator god; surface 30-40 K (Wikipedia Makemake, Kiss et al. 2024).
- Halley: period about 75 yr (Wikipedia 74.7 yr; SBDB osculating 75.9 yr at the 1968 epoch). Next perihelion 2061-07-28 (Horizons osculating Tp at 2027 = JD 2474036.7), given as "summer 2061".
- 67P: Philae landed 2014-11-12; two-lobed "rubber duck" shape.
- Encke: period 3.3 yr (SBDB 3.304 yr); parent comet of the Taurid meteor shower (well established; Wikipedia Comet Encke).

## Artistic / approximate
- `color`: chosen display colors based loosely on the bodies' brightness. Dark (albedo about 0.04-0.06): Bennu, Ryugu, comets. Bright: Eris, Haumea. Red: Arrokoth. Reddish-tan: Makemake. Not measured colors.
- `visual.shape` and `visual.note`: simplified shape hints for rendering. Comet tails/comae are artistic.
- `missions`: spacecraft that flew by, orbited, or landed. Pallas, Eris, Haumea, Makemake, and Encke have not been visited (CONTOUR was lost before reaching Encke).

## Independent fact check (2027-01-01)
- Re-fetched SBDB for all 11 bodies: every `raw` element, `periodYears`, `orbitSource`, diameter/rotation matches; `el` L and Ldot re-derived and match.
- Re-fetched Horizons VECTORS at 2027-01-01 TDB (Vesta, Bennu, Eris, 1P, 67P, 2P): `el` errors 7.7e-5 / 0.046 / 1.8e-4 / 0.185 / 0.380 AU and `el2027` errors below 1e-9 AU, as stated above.
- Wikipedia (re-fetched) confirms: Bennu sample 121.6 g, Ryugu about 5.4 g and Dragon Palace name, Rheasilvia about 500 km, Philae 2014-11-12, Halley perihelion 2061-07-28, Eris radius 1163 km and 15.786 d spin, Haumea 3.915341 h and 2017 ring, Makemake 22.8266 h and 30 to 40 K, 67P 12.4043 h, Arrokoth 34.546 km and 15.938 h, Encke as Taurid parent.
- No value changes were needed.
