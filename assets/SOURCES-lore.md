# SOURCES — assets/lore.js (window.SPACE_LORE v1)

## 글에 대하여
- 별자리 신화(constellations[].myth), 전설(legends[].textKo), 동양 별 이름 설명(eastern)은 모두 이 게임을 위해 새로 쓴 한국어 글입니다. 신화·전설 자체는 공공 영역이며, 기존 번역문이나 다른 게임의 문장·캐릭터·이름을 옮기지 않았습니다.
- 동양 별 이름(28수, 북하·남하·천랑·헌원·대각·오거·관삭·조보·대릉·천진·우추·제좌 등)은 전통 중국 별자리 체계(Wikipedia "Chinese constellations", 각 별 문서의 "traditional Chinese name" 항목)를 참고했습니다.
- 별자리 역사: Ptolemy, Almagest (c. 150 CE, 48 constellations); IAU 88 constellations (1922), boundaries by E. Delporte (1930) — https://www.iau.org/public/themes/constellations/ ; 황도 별자리의 바빌로니아 기원(MUL.APIN) — Wikipedia "Babylonian star catalogues".

## 별자리 선(lines) 좌표
- 주요 별의 J2000 RA/Dec(도)를 직접 입력한 뒤, assets/stars.js (HYG v4.1, David Nash / Astronexus, CC BY-SA 4.0)의 직교 좌표에서 RA/Dec를 계산해 0.3도 안의 가장 가까운 5.5등급보다 밝은 별 좌표로 보정했습니다(31개 별자리 전 점 일치, 0.3도 넘게 떨어진 점 0개).
- Ori, UMa, Cas, Cyg, Sco, Lyr, Cru, Leo의 기존 선(DEEP_SKY.constellationLines)은 그대로 또는 같은 별을 써서 확장했습니다(UMa는 곰 몸통·다리 추가).

## 확인한 출처 (2027-01-02 조회)
| 키 (trivia.src) | 확인한 값 | URL |
|---|---|---|
| NASA Planetary Fact Sheet | 행성 지름·중력·하루·공전·온도·위성 수 (토성 274, 목성 95 등) | https://nssdc.gsfc.nasa.gov/planetary/factsheet/ |
| NASA Sun Facts | 지름 109배, 질량 99.8%, 표면 약 5,500°C·중심 1,500만°C, 빛 8분 20초, 나이 46억 년 | https://science.nasa.gov/sun/facts/ |
| NASA Moon Facts | 3.8 cm/년 멀어짐, 발자국 보존 | https://science.nasa.gov/moon/facts/ |
| NASA Solar System Exploration | 목성 대적점, 명왕성 하트(2015) | https://science.nasa.gov/jupiter/ , https://science.nasa.gov/dwarf-planets/pluto/ |
| NASA Milky Way / Hubble | 지름 10만 광년, 별 1,000억~4,000억, 안드로메다 충돌(2012 Hubble 발표) | https://science.nasa.gov/resource/the-milky-way-galaxy/ , https://science.nasa.gov/missions/hubble/ |
| NASA / EHT 2022 | 궁수자리 A* 약 400만 태양질량 | https://science.nasa.gov/resource/black-hole-at-the-center-of-our-galaxy/ |
| NASA WMAP / ESA Planck | 우주 나이 약 138억 년 | https://map.gsfc.nasa.gov/universe/uni_age.html |
| NASA Proxima Centauri | 4.2광년 | https://science.nasa.gov/resource/proxima-centauri/ |
| NASA Neutron Stars | 각설탕 크기 약 10억 톤 | https://science.nasa.gov/universe/neutron-stars/ |
| NASA Voyager / Golden Record | 1977-09-05 발사, 2012-08-25 성간 우주, 55개 언어 인사말, 약 90분 음악 | https://science.nasa.gov/mission/voyager/voyager-1/ , https://science.nasa.gov/mission/voyager/golden-record-contents/ |
| NASA Webb | 2021-12-25 발사, 거울 6.5 m·18조각, L2 약 150만 km | https://science.nasa.gov/mission/webb/ (교차 확인: Wikipedia "James Webb Space Telescope") |
| NASA Hubble | 1990년 발사 | https://science.nasa.gov/mission/hubble/ |
| NASA ISS Facts | 약 400 km, 시속 2만 8천 km, 하루 약 15.5바퀴, 길이 109 m, 2000-11-02부터 상주 | https://www.nasa.gov/international-space-station/space-station-facts-and-figures/ (교차 확인: Wikipedia "International Space Station") |
| NASA ISS Water Recovery | 물 재활용 98% (2023-06-20 발표) | https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station/ |
| NASA Human Research / ISS Exercise | 키 최대 약 3%, 하루 약 2시간 운동 | https://www.nasa.gov/hrp/ |
| NASA Apollo | 1969-07-20, 달을 걸은 12명 | https://www.nasa.gov/mission/apollo-11/ |
| IAU Constellations | 88개(1922), 경계(1930) | https://www.iau.org/public/themes/constellations/ |
| Wikipedia: Nuri (rocket) | 47.2 m, 3단, 2022-06-21 첫 성공, 3차 2023-05-25 위성 8기, 4차 2025-11-27(한국 시각) 차세대중형위성 3호+큐브위성 12기, 모두 13기 | https://en.wikipedia.org/wiki/Nuri_(rocket) (교차 확인: 뉴시스·머니투데이·한국경제 2025-11-27~28 보도, 항우연 발표 "13기 위성 모두 사출") |
| Wikipedia: Naro-1 | 2009·2010 실패, 2013-01-30 성공 | https://en.wikipedia.org/wiki/Naro-1 |
| Wikipedia: Danuri | 2022-08-04 발사, 2022-12 달 궤도, 고도 약 100 km 극궤도, 장비 6개(섀도캠 NASA) | https://en.wikipedia.org/wiki/Danuri |
| Wikipedia: KITSAT-1 | 우리별 1호, 1992-08-10(UTC) 발사 | https://en.wikipedia.org/wiki/Kitsat-1 |
| Wikipedia: Yi So-yeon | 2008-04-08~19, 약 11일 | https://en.wikipedia.org/wiki/Yi_So-yeon |
| Wikipedia: Korea AeroSpace Administration | 2024-05-27 개청, 사천 | https://en.wikipedia.org/wiki/Korea_AeroSpace_Administration |
| Wikipedia: Cheomseongdae | 선덕여왕(632~647), 9.17 m, 27단, 약 362개 돌(음력 일 년과 연결하는 설명이 일반적, 365~366개로 보는 해석도 있음), 국보 | https://en.wikipedia.org/wiki/Cheomseongdae |
| Wikipedia: Cheonsang Yeolcha Bunyajido | 1395년, 별 1,467개, 별자리 264개(국내 자료는 약 282~295개로 세기도 해 "264~290여 개"로 표기), 국보. 2007년 발행 현행 만 원권 뒷면 배경 그림(한국은행) | https://en.wikipedia.org/wiki/Cheonsang_Yeolcha_Bunyajido |
| Wikipedia: Olympus Mons | 약 21.9 km(평원 기준), 에베레스트 약 2.5배 | https://en.wikipedia.org/wiki/Olympus_Mons |
| Wikipedia: Pleiades | 약 444광년, 나이 약 1억 년, 일본명 스바루, 마오리명 마타리키 | https://en.wikipedia.org/wiki/Pleiades |
| Wikipedia: Matariki | 6월 말~7월 중순 새해, 2022-06-24 첫 공휴일 | https://en.wikipedia.org/wiki/Matariki |
| Wikipedia: Emu in the sky | 석탄자루 성운=머리, 은하수 검은 띠=몸 | https://en.wikipedia.org/wiki/Emu_in_the_sky |
| Wikipedia: Sirius, Vega, Altair, Betelgeuse, Polaris, Andromeda Galaxy, Almagest, Pluto, Halley's Comet, Sputnik 1, Yuri Gagarin, Kármán line, Speed of light, Light-year, Axial precession, Leap year, Naked eye | 각 문서 첫머리의 거리·연도·값 | https://en.wikipedia.org/wiki/<문서명> |

## 전설(legends) 참고 문헌 (줄거리 확인용, 문장은 새로 씀)
- 견우와 직녀·칠석·오작교, 해와 달이 된 오누이, 칠성신: 한국민족문화대백과사전 (encykorea.aks.ac.kr) 해당 항목
- 연오랑 세오녀: 『삼국유사』 기이편
- 삼성과 상성(參商): 『춘추좌씨전』 소공 원년 고신씨의 두 아들 이야기
- 항아·후예: 『회남자』 등 중국 고전 / Wikipedia "Chang'e", "Hou Yi"
- 타나바타: Wikipedia "Tanabata"; 마타리키: Wikipedia "Matariki"; 하늘의 에뮤: Wikipedia "Emu in the sky"
- 누트: Wikipedia "Nut (goddess)"; 솔과 마니: 『산문 에다』 / Wikipedia "Sól", "Máni"
- 야카나: Wikipedia "Inca astronomy" (Yacana, 켄타우루스자리 α·β가 눈)
- 플레이아데스·헤라의 젖·그리스 별자리 신화: 에라토스테네스(전승) 『카타스테리스모이』, 히기누스 『천문학』 / Wikipedia 각 별자리 문서
- 마야의 금성(약 584일 주기): Wikipedia "Dresden Codex"

## 한계
- 2027-01-02 사실 보정: 탈레스는 "항해가"가 아니라 철학자(칼리마코스·디오게네스 라에르티오스 전승: 뱃사람들에게 작은곰자리로 길을 찾으라고 권함). 남십자자리는 남반구 가을~겨울(대략 3~7월) 저녁에 가장 높이 떠요.
- 위성 수(토성 270개 넘음 등)는 발견이 계속되어 바뀔 수 있어 "2025년 기준"으로 적었습니다.
- 베텔게우스 크기(약 700배)·북극성 거리(약 430광년)는 측정마다 차이가 있는 근사값입니다.
- 한국에서 본 "보기 좋은 계절"은 저녁 9시 무렵 기준의 일반적인 안내입니다.
