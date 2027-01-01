# SOURCES — assets/calendar.js (window.SKY_CALENDAR)

Access date for every source: **2027-01-01**. The game uses no network at runtime; all values are bundled into `calendar.js`.

## 1. Meteor showers (`meteorShowers`)
- **IMO Meteor Shower Calendar 2027** (International Meteor Organization, IMO INFO(3-26)), Table 5 "Working List of Visual Meteor Showers", plus the text for each shower.
  URL: https://www.imo.net/files/meteor-shower/cal2027.pdf
  Terms: free public PDF from IMO; we use facts only (dates, ZHR, V∞, radiant), with attribution.
  Values used as given: activity start/end, 2027 maximum date (UT), radiant α/δ (degrees, at maximum), V∞ (km/s), ZHR.
  IMO notes that maximum dates are accurate only for 2027. Peaks move by about ±1 day from year to year.
  The Perseid parent's period ("about 130 years") comes from the IMO text. Parent bodies 21P, 55P, 2P/Encke and 8P/Tuttle are also named in the IMO text.
- Parent bodies and extra facts from Wikipedia (CC BY-SA 4.0, facts only, not copied text):
  - Quadrantids: https://en.wikipedia.org/wiki/Quadrantids (2003 EH1, tentative; peak lasts only hours)
  - Lyrids: https://en.wikipedia.org/wiki/Lyrids (C/1861 G1 Thatcher; records go back to 687 BC)
  - Eta Aquariids: https://en.wikipedia.org/wiki/Eta_Aquariids (Halley)
  - Southern Delta Aquariids: https://en.wikipedia.org/wiki/Southern_Delta_Aquariids (96P/Machholz is only a *suspected* parent)
  - Perseids: https://en.wikipedia.org/wiki/Perseids (Swift–Tuttle)
  - Draconids: https://en.wikipedia.org/wiki/Draconids (21P/Giacobini–Zinner)
  - Orionids: https://en.wikipedia.org/wiki/Orionids (Halley)
  - Taurids: https://en.wikipedia.org/wiki/Taurids (S: Encke; N: 2004 TG10; nickname "Halloween fireballs")
  - Leonids: https://en.wikipedia.org/wiki/Leonids (Tempel–Tuttle; meteor storms about every 33 years)
  - Geminids: https://en.wikipedia.org/wiki/Geminids (3200 Phaethon)
  - Ursids: https://en.wikipedia.org/wiki/Ursids (8P/Tuttle)
- Comparison in a factKo: "about 260 times faster than an airliner" uses 66 km/s compared with about 900 km/h (0.25 km/s). 66/0.25 ≈ 264, shown as "about 260 times" (a rounded illustration).
- `colorHint`: **artistic** game colours. They are not measured meteor colours.
- `intensity` / `approxZhrNow` in `today()`: **approximate game model**. It is a smooth curve that is 1 at the IMO peak and falls to a 0.03 floor at the IMO start/end dates. Real activity profiles differ by shower.

## 2. Eclipses 2027–2030 (`eclipses`)
- NASA GSFC Eclipse Web Site (Fred Espenak), "Solar Eclipses: 2021 - 2030": https://eclipse.gsfc.nasa.gov/SEdecade/SEdecade2021.html
- NASA GSFC, "Lunar Eclipses: 2021 - 2030": https://eclipse.gsfc.nasa.gov/LEdecade/LEdecade2021.html
  Terms: NASA public domain web content. The site asks for the credit "Eclipse Predictions by Fred Espenak, NASA's GSFC".
  Values used as given: calendar date and time of greatest eclipse, eclipse type, central or totality duration, and geographic region text (copied as `regionEn`).
  `dateKst` is our conversion of the greatest-eclipse time to UTC+9. NASA times are in TD, which differs from UT by about 1 minute. No dates change because of this.
  `asiaInRegion` simply means the NASA region text contains "Asia". It does **not** guarantee that the eclipse is visible from Korea.
  Check: the total solar eclipse of 2027-08-02 (greatest eclipse 10:07:49, totality up to 6m23s) is in the NASA list and is included.

## 3. Space anniversaries (`spaceDays`)
All from Wikipedia (CC BY-SA 4.0, facts only), fetched through the MediaWiki API:
| Event | Date used | Source |
|---|---|---|
| Sputnik 1 | 1957-10-04 (beeped for 3 weeks) | https://en.wikipedia.org/wiki/Sputnik_1 |
| Vostok 1 / Gagarin | 1961-04-12 (108 min flight) | https://en.wikipedia.org/wiki/Vostok_1 |
| Apollo 11 landing | 1969-07-20 20:17 UTC (KST date 07-21, `mdKst`) | https://en.wikipedia.org/wiki/Apollo_11 |
| Voyager 1 launch | 1977-09-05 (173.02 AU as of Nov 2026) | https://en.wikipedia.org/wiki/Voyager_1 |
| Voyager 2 launch | 1977-08-20 (only probe to visit Uranus and Neptune; launched 16 days before V1) | https://en.wikipedia.org/wiki/Voyager_2 |
| Hubble launch (STS-31) | 1990-04-24 (2.4 m mirror) | https://en.wikipedia.org/wiki/STS-31 , https://en.wikipedia.org/wiki/Hubble_Space_Telescope |
| JWST launch | 2021-12-25 (mirror diameter 2.7× Hubble) | https://en.wikipedia.org/wiki/James_Webb_Space_Telescope |
| New Horizons Pluto flyby | 2015-07-14 11:49 UTC, 12,500 km | https://en.wikipedia.org/wiki/New_Horizons |
| Cassini Grand Finale | 2017-09-15 (in orbit 2004–2017) | https://en.wikipedia.org/wiki/Cassini–Huygens , https://en.wikipedia.org/wiki/Cassini_retirement |
| Pale Blue Dot | 1990-02-14 (over 6 billion km) | https://en.wikipedia.org/wiki/Pale_Blue_Dot |
| ISS first crew (Expedition 1 docking) | 2000-11-02 | https://en.wikipedia.org/wiki/Expedition_1 , ISS 93-min orbit: https://en.wikipedia.org/wiki/International_Space_Station |
| Pioneer 10 launch | 1972-03-03 01:49 UTC (March 2 local) | https://en.wikipedia.org/wiki/Pioneer_10 |
| Mars Pathfinder landing | 1997-07-04 (Sojourner 10.6 kg) | https://en.wikipedia.org/wiki/Mars_Pathfinder |
| Perseverance landing | 2021-02-18 (Jezero crater) | https://en.wikipedia.org/wiki/Perseverance_(rover) |
| Nuri 2nd launch success | 2022-06-21 16:00 KST, 700 km orbit | https://ko.wikipedia.org/wiki/누리호 |
| Danuri launch | 2022-08-05 KST (2022-08-04 UTC); lunar orbit 2022-12-16 | https://ko.wikipedia.org/wiki/다누리 , https://en.wikipedia.org/wiki/Korea_Pathfinder_Lunar_Orbiter |
| KASA founding | 2024-05-27, Sacheon; 05-27 designated 우주항공의 날 | https://ko.wikipedia.org/wiki/대한민국_우주항공청 , https://en.wikipedia.org/wiki/Korea_AeroSpace_Administration |
| World Space Week | 10-04 to 10-10, more than 95 nations | https://en.wikipedia.org/wiki/World_Space_Week |

Note: the World Space Week entry has `year: 1999`. That is the year the UN General Assembly declared the week. This is a well-established fact (UN resolution 54/68), but the Wikipedia intro we fetched did not state the year.

## 4. Seasons and holidays (`seasonal`)
- **USNO Astronomical Applications API**, Earth's seasons and apsides 2027–2030: https://aa.usno.navy.mil/api/seasons?year=2027 (and 2028, 2029, 2030). Terms: US Government public domain.
  Equinoxes, solstices, perihelion and aphelion are given in UTC; `dateKst` = UTC + 9 h.
- Perihelion 147.095 and aphelion 152.100 million km: NASA NSSDC Earth Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html (public domain). The factKo rounds these to 1억 4710만 km and 1억 5210만 km.
- **설날 / 추석 2027–2030**: computed by us from USNO new-moon instants (https://aa.usno.navy.mil/api/moon/phases/year?year=2027 … 2030) converted to KST, using the Korean lunisolar rule:
  - 설날 = the first new moon (KST date) on or after Jan 21.
  - 추석 = the new-moon date of the lunar month containing the September equinox (KST), plus 14 days.
  - Results: 2027-02-07/09-15, 2028-01-27/10-03, 2029-02-13/09-22, 2030-02-03/09-12.
  - Cross-check against timeanddate.com (https://www.timeanddate.com/holidays/south-korea/2027 …2030). All four 추석 dates agree, and 설날 2027 and 2029 agree. **For 2028 and 2030, timeanddate labels 01-26 and 02-04 as "Seollal".** Our KST calculation gives 2028-01-27, because the new moon is at 2028-01-26 15:12 UTC = 01-27 00:12 KST. It gives 2030-02-03, because the new moon is at 2030-02-02 16:07 UTC = 02-03 01:07 KST. We believe the KST values are the correct Korean dates; timeanddate appears to show China-time or holiday-period labels. These have **not** been checked against KASI directly (the KASI API needs a key).
- Fixed days: 01-01 새해 and 12-25 크리스마스 (calendar facts).

## 5. Moon phase (`moonPhase`)
- Model: mean synodic month 29.530588853 days, with a reference new moon at 2000-01-06 18:14 UTC (a standard reference epoch, as specified in the task).
- Checked against all 25 USNO 2027 new and full moons (https://aa.usno.navy.mil/api/moon/phases/year?year=2027). **The largest error was 0.71 day**, at the 2027-10-29 new moon. Examples: new moon 2027-02-06 +0.15 d; new moon 2027-08-02 −0.27 d; full moon 2027-09-15 −0.03 d; full moon 2027-12-13 +0.09 d.
- The 8 Korean phase names are binned by phase fraction. 삭 and 보름달 each cover ±1 day around the ideal phase, and 상현/하현 cover ±0.06 of the cycle. This binning is a game convention.

## 6. Independent fact check (2027-01-01)
Re-fetched and compared: IMO cal2027.pdf Table 5 (all 12 showers: activity dates, peak, radiant, V, ZHR), NASA GSFC SEdecade2021 / LEdecade2021 (all 20 eclipses: date, time, type, duration, region, KST date), USNO seasons API 2027-2030 (all 24 instants), USNO moon phases 2027-2030 (Seollal/Chuseok re-derived; also consistent with the "2nd new moon after the winter solstice" rule), Wikipedia extracts for Mars Pathfinder, Vostok 1, New Horizons, Voyager 1, Pale Blue Dot, JWST, Cassini-Huygens, Expedition 1. No numeric errors found.
- Fix (wording only): Mars Pathfinder factKo "지구-달 밖의 첫 탐사차" changed to "지구와 달을 벗어나 다른 행성을 달린 첫 탐사차", matching Wikipedia "the first rover to operate outside the Earth-Moon system".
- Note: Sojourner mass is 10.6 kg in the Mars Pathfinder article intro, 10.5 kg in its body text; 10.6 kg kept.
