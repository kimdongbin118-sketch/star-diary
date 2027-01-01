# Sources: assets/exoplanets.js (window.EXOPLANETS)

Access date for every source: 2027-01-01. All data is bundled in the file (no runtime network).

## 1. Main numeric data: NASA Exoplanet Archive

- Service: NASA Exoplanet Archive TAP, https://exoplanetarchive.ipac.caltech.edu/TAP/sync (format=json/csv)
- Table: `pscomppars` (Planetary Systems Composite Parameters)
- Query used (planets):
  `select hostname,ra,dec,sy_dist,st_teff,st_rad,st_mass,st_spectype,pl_name,pl_letter,pl_orbper,pl_orbsmax,pl_rade,pl_bmasse,pl_eqt,disc_year,discoverymethod,disc_facility,sy_snum,sy_pnum from pscomppars where hostname in ('Proxima Cen','TRAPPIST-1','51 Peg','Kepler-186','TOI-700','HD 209458','Kepler-16','55 Cnc') order by hostname,pl_letter`
- Extra queries: same fields for `hostname='55 Cnc B'` (planets 55 Cnc B b, c), and `pl_name, pl_insol` for all of the above hosts.
- Terms: the archive is operated by Caltech/IPAC under contract with NASA. Data is public; the archive asks users to acknowledge it: "This research has made use of the NASA Exoplanet Archive, which is operated by the California Institute of Technology, under contract with the National Aeronautics and Space Administration under the Exoplanet Exploration Program." (https://exoplanetarchive.ipac.caltech.edu/docs/acknowledge.html)

Field mapping: ra, dec (deg, J2000) -> ra, dec; sy_dist (pc) -> distPc; st_teff/st_rad/st_mass/st_spectype -> star.*; pl_orbper -> periodDays; pl_orbsmax -> aAU; pl_rade -> radiusEarth; pl_bmasse -> massEarth (best available mass; for radial-velocity planets this can be the minimum mass M sin i); pl_eqt -> eqTempK; pl_insol -> insolEarth; disc_year, discoverymethod, disc_facility -> discYear, method, facility.

Nulls: kept as null. In this pull the only null asked-for field was `st_spectype` for Kepler-16 (A).

Stellar values: pscomppars can give slightly different stellar values on different planet rows of the same host (for example the 55 Cnc e row and the Kepler-186 f row). `star` uses the most common value among the host's planet rows. Planet values are taken from each planet's own row.

## 2. Derived values (computed by us, not from a source)

- `distLy` = distPc x 3.261563777.
- `xyz` = J2000 equatorial parsecs, same convention as `STAR_CATALOG` in assets/stars.js: x = d cos(dec) cos(ra), y = d cos(dec) sin(ra), z = d sin(dec). astronomy.js `eqToEcl` (obliquity 23.43928 deg) turns this into the ecliptic frame.
- `habitableZone`: true when 0.25 <= pl_insol <= 1.1 times Earth's flux. A simple fixed band roughly based on the conservative habitable-zone limits of Kopparapu et al. 2013 (ApJ 765, 131) for cool stars. It only describes the orbit, not size, atmosphere or water. Borderline cases: TRAPPIST-1 d (1.115) and TOI-700 e (1.27) fall just outside this band, though some papers put them in an "optimistic" habitable zone. Kepler-16 b (0.2517) and 55 Cnc f (0.988) are inside the band but are gas giants.
- `star.colorHex`: an approximate blackbody colour from st_teff (Tanner Helland's RGB curve fit). Artistic, not a measured colour.
- `look` (palette, kind, note): ARTISTIC ONLY. Picked by fixed rules from pl_rade, pl_eqt and the habitableZone flag (radius > 6 -> gas giant; 1.75 to 6 -> Neptune-like; eqT >= 800 K -> lava; 330 K or more -> desert; 230 to 330 K -> "ocean" only if habitableZone, otherwise desert; 180 to 230 K -> rocky; below 180 K -> ice). No surface colours or oceans have been observed on any of these planets.
- `suggestHours` (game value, not physics): 56.3 x ly^0.773 up to 25 ly (fits the existing alpha 4.37 ly = 176 h and vega 25 ly = 678 h), then 678 + 110 x log2(ly/25), capped at 1200 h.

## 3. Values not in pscomppars

- Kepler-16 B (second star, `star2` of kepler16): mass 0.2054 Msun (Sebastian et al. 2025, MNRAS 540, 2914), radius 0.229 Rsun and Teff 3138 K (Stevenson et al. 2026, MNRAS, doi:10.1093/mnras/stag1904), binary period 41.0778 d. All taken from the Wikipedia Kepler-16 infobox, which cites those papers: https://en.wikipedia.org/wiki/Kepler-16 (text CC BY-SA 4.0). The archive `stellarhosts` table has confusing, mixed-up entries for "Kepler-16 B", so we did not use it.
- 55 Cnc B (`star2` of cnc55) and its planets b, c: from pscomppars `hostname='55 Cnc B'` (discovered 2025). In the planets list they have `host:"55 Cnc B"`. 55 Cnc is a two-star system (sy_snum=2) with 7 planets in total (sy_pnum=7).

## 4. Fact sentences (factKo): what each claim rests on

- Proxima Cen: 4.24 ly from sy_dist; b period 11.18 d (pscomppars). Proxima is the closest star after the Sun (well-established). Note: pscomppars gives disc_year 2025 for Proxima d.
- TRAPPIST-1: 7 planets with radii 0.755 to 1.129 Earth radii; b period 1.51 d (pscomppars).
- 51 Peg b: 1995 discovery, period 4.23 d (pscomppars); 2019 Nobel Prize in Physics given partly for this discovery (https://en.wikipedia.org/wiki/51_Pegasi_b, citing nobelprize.org).
- Kepler-186 f: 2014, period 129.9 d (pscomppars); first Earth-size planet found in a habitable zone (NASA 2014 announcement, well-established; https://en.wikipedia.org/wiki/Kepler-186f).
- TOI-700 d: period 37.4 d (pscomppars); TESS's first Earth-size habitable-zone planet (NASA, January 2020; https://en.wikipedia.org/wiki/TOI-700_d).
- HD 209458 b: first known transiting exoplanet, transits seen September 1999 (Charbonneau et al. 2000, ApJ 529, L45; Henry et al. 2000). The atmosphere escapes, and the informal nickname "Osiris" was proposed in 2003 by Vidal-Madjar and Lecavelier des Etangs (https://en.wikipedia.org/wiki/HD_209458_b). Note: pscomppars lists the discovery method as Radial Velocity (Keck, 1999), because the planet was first found by radial velocity; the transit came soon after.
- Kepler-16 b: orbits both stars every 228.8 d (pscomppars); the stars orbit each other every 41.08 d (Wikipedia, see section 3).
- 55 Cnc: 2 stars, 7 planets (sy_snum, sy_pnum); e period 0.7365 d (about 17.7 h) and pl_eqt 1958 K (pscomppars). "Hotter than lava": typical basaltic lava erupts at about 1,300 to 1,500 K (well-established).

Wikipedia text is CC BY-SA 4.0; we only used facts from it (no copied text).

## 5. Independent fact check (2027-01-01)

Re-queried pscomppars (same TAP service) for all 9 hosts: all 28 planets, 196 planet fields (period, a, radius, mass, eqT, insol, disc_year), method/facility, ra/dec, sy_dist, distLy and xyz (recomputed) match the file. habitableZone flags match the stated rule. Cross-checked against Wikipedia raw pages (https://en.wikipedia.org/wiki/<page>, CC BY-SA 4.0): Gaia parallaxes for TRAPPIST-1 (80.2123 mas), 51 Peg (64.4048), TOI-700 (32.098), Kepler-16 (13.2893) give distances within 0.5 percent of sy_dist; Kepler-16 AB period 41.0778 d and b period 228.776 d; 55 Cnc = 5 planets around A + 2 around B; TOI-700 e discovered 2023 (NASA 2023-01-09); 2019 Nobel for 51 Peg b; "Osiris" nickname for HD 209458 b.

Fixes made:
- Proxima Cen d `discYear` 2025 -> 2022. Wikipedia (Proxima Centauri d): announced 10 February 2022, confirmed 29 July 2025 (Suarez Mascareno et al. 2025). pscomppars disc_year=2025 reflects the confirmation; kept in a new `discNote`.
- Proxima factKo: "지구만 한 행성" -> "지구와 비슷한 무게의 행성" (Proxima b has no measured radius; pscomppars mass 1.055 Earth, a minimum mass from radial velocity).
- 51 Peg factKo: "목성만 한 행성" -> "목성처럼 커다란 가스 행성" (no measured radius; mass about 0.61 Jupiter per pscomppars and Wikipedia 51 Pegasi b).
- Added `source.radiusNote`: radiusEarth for radial-velocity-only planets (Proxima b/d, 51 Peg b, 55 Cnc b/c/d/f, 55 Cnc B b/c) is a mass-radius estimate in pscomppars, not a measurement.
- Added `source.letterNote`: 55 Cnc B b/c reuse letters b/c; use `name`/`host` as key.
