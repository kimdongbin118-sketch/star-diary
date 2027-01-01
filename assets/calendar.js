/* SKY_CALENDAR v1 (2027-01-01) - real-date cozy sky events for the space diary.
 * Offline only: all data bundled. Sources: see assets/SOURCES-calendar.md
 * - meteorShowers: IMO Meteor Shower Calendar 2027 (Table 5 working list). Peak dates are the
 *   IMO 2027 UT values; real peaks drift by about +-1 day from year to year.
 * - eclipses: NASA GSFC eclipse pages (SEdecade2021 / LEdecade2021), greatest-eclipse time in UTC,
 *   dateKst = that instant converted to KST (UTC+9).
 * - seasons: USNO Astronomical Applications API (seasons), UTC -> KST date.
 * - lunar holidays: computed from USNO new-moon times in KST with the Korean lunisolar rule.
 * - colorHint values are ARTISTIC suggestions for the game, not measurements.
 */
(function () {
  'use strict';
  var DAY = 86400000, KST_OFFSET = 9 * 3600000;

  var meteorShowers = [
    { id: 'QUA', nameKo: '사분의자리 유성우', nameEn: 'Quadrantids', start: '12-28', peak: '01-04', end: '01-12',
      zhr: 80, speedKmS: 41, parentKo: '소행성 2003 EH1', radiantRA: 230, radiantDec: 49, colorHint: '#bcd4ff',
      factKo: '새해 첫 유성우예요! 가장 많이 떨어지는 시간이 몇 시간뿐이라 부지런해야 볼 수 있어요.' },
    { id: 'LYR', nameKo: '거문고자리 유성우', nameEn: 'April Lyrids', start: '04-14', peak: '04-23', end: '04-30',
      zhr: 18, speedKmS: 49, parentKo: '대처 혜성 (C/1861 G1)', radiantRA: 271, radiantDec: 34, colorHint: '#fff1c9',
      factKo: '기원전 687년부터 기록이 남은, 가장 오래된 유성우 중 하나예요. 2700년 넘게 사람들이 지켜봤어요!' },
    { id: 'ETA', nameKo: '물병자리 에타 유성우', nameEn: 'Eta Aquariids', start: '04-19', peak: '05-06', end: '05-28',
      zhr: 50, speedKmS: 66, parentKo: '핼리 혜성 (1P/Halley)', radiantRA: 338, radiantDec: -1, colorHint: '#d8f3ff',
      factKo: '핼리 혜성이 남긴 먼지가 초속 66km로 쏟아져요. 여객기보다 260배쯤 빨라요!' },
    { id: 'SDA', nameKo: '남쪽 물병자리 델타 유성우', nameEn: 'Southern Delta Aquariids', start: '07-12', peak: '07-31', end: '08-23',
      zhr: 25, speedKmS: 41, parentKo: '마크홀츠 혜성 (96P, 유력 후보)', radiantRA: 340, radiantDec: -16, colorHint: '#e6f0ff',
      factKo: '한여름 밤의 조용한 유성우예요. 어떤 혜성에서 왔는지는 아직 확실하지 않아서 과학자들이 조사 중이에요.' },
    { id: 'PER', nameKo: '페르세우스자리 유성우', nameEn: 'Perseids', start: '07-17', peak: '08-13', end: '08-24',
      zhr: 110, speedKmS: 59, parentKo: '스위프트-터틀 혜성 (109P)', radiantRA: 48, radiantDec: 58, colorHint: '#fff7d6',
      factKo: '여름방학 최고의 유성우! 엄마 혜성 스위프트-터틀은 약 130년에 한 번 태양을 돌아요.' },
    { id: 'DRA', nameKo: '용자리 유성우', nameEn: 'Draconids', start: '10-06', peak: '10-09', end: '10-10',
      zhr: 5, speedKmS: 20, parentKo: '자코비니-지너 혜성 (21P)', radiantRA: 263, radiantDec: 56, colorHint: '#ffe0c2',
      factKo: '초속 20km로 아주 느긋하게 떨어지는 유성우예요. 해가 진 뒤 초저녁에 보기 좋아요.' },
    { id: 'ORI', nameKo: '오리온자리 유성우', nameEn: 'Orionids', start: '10-02', peak: '10-22', end: '11-07',
      zhr: 20, speedKmS: 66, parentKo: '핼리 혜성 (1P/Halley)', radiantRA: 95, radiantDec: 16, colorHint: '#dff6ff',
      factKo: '핼리 혜성의 먼지를 1년에 두 번 만나는데, 그중 가을 쪽이 바로 이 유성우예요.' },
    { id: 'STA', nameKo: '남쪽 황소자리 유성우', nameEn: 'Southern Taurids', start: '09-20', peak: '11-06', end: '11-20',
      zhr: 7, speedKmS: 27, parentKo: '엥케 혜성 (2P/Encke)', radiantRA: 52, radiantDec: 15, colorHint: '#ffd9a8',
      factKo: '수는 적지만 가끔 아주 밝은 불덩이 유성이 나와요. 그래서 "핼러윈 불덩이"라는 별명이 있어요.' },
    { id: 'NTA', nameKo: '북쪽 황소자리 유성우', nameEn: 'Northern Taurids', start: '10-20', peak: '11-13', end: '12-10',
      zhr: 5, speedKmS: 29, parentKo: '소행성 2004 TG10 (엥케 혜성과 관련 추정)', radiantRA: 58, radiantDec: 22, colorHint: '#ffcf99',
      factKo: '남쪽 황소자리 유성우와 쌍둥이처럼 가을밤을 함께 지켜요. 거의 두 달 가까이 이어져요.' },
    { id: 'LEO', nameKo: '사자자리 유성우', nameEn: 'Leonids', start: '11-06', peak: '11-18', end: '11-30',
      zhr: 15, speedKmS: 71, parentKo: '템펠-터틀 혜성 (55P)', radiantRA: 152, radiantDec: 22, colorHint: '#e9fbff',
      factKo: '초속 71km, 큰 유성우 중 가장 빨라요! 약 33년마다 유성 폭풍이 찾아오기도 해요.' },
    { id: 'GEM', nameKo: '쌍둥이자리 유성우', nameEn: 'Geminids', start: '12-04', peak: '12-14', end: '12-20',
      zhr: 150, speedKmS: 35, parentKo: '소행성 3200 파에톤', radiantRA: 112, radiantDec: 33, colorHint: '#fffbe8',
      factKo: '한 시간에 150개까지! 혜성이 아니라 소행성 파에톤이 남긴 부스러기라 더 특별해요.' },
    { id: 'URS', nameKo: '작은곰자리 유성우', nameEn: 'Ursids', start: '12-17', peak: '12-23', end: '12-26',
      zhr: 10, speedKmS: 33, parentKo: '터틀 혜성 (8P/Tuttle)', radiantRA: 217, radiantDec: 76, colorHint: '#cfe3ff',
      factKo: '동지 무렵 북극성 근처에서 찾아오는 작은 유성우예요. 크리스마스 직전의 선물 같아요.' }
  ];

  /* NASA GSFC: date/timeUtc = greatest eclipse (TD ~ UT; differs ~1 min). regionEn copied from NASA. */
  var eclipses = [
    { date: '2027-02-06', dateKst: '2027-02-07', timeUtc: '16:00', kind: 'annular-solar', asiaInRegion: false,
      regionEn: 'S. America, Antarctica, w & s Africa [Annular: Chile, Argentina, Atlantic]',
      whereKo: '남아메리카 (칠레·아르헨티나에서 금환식)', factKo: '달이 태양을 다 못 가려서 빛나는 반지가 생겨요. 금환식은 최대 7분 51초 동안 이어져요.' },
    { date: '2027-02-20', dateKst: '2027-02-21', timeUtc: '23:14', kind: 'penumbral-lunar', asiaInRegion: true,
      regionEn: 'Americas, Europe, Africa, Asia',
      whereKo: '아메리카·유럽·아프리카·아시아', factKo: '달이 지구의 옅은 그림자를 스치고 지나가요. 달이 아주 살짝 어두워져요.' },
    { date: '2027-07-18', dateKst: '2027-07-19', timeUtc: '16:04', kind: 'penumbral-lunar', asiaInRegion: true,
      regionEn: 'e Africa, Asia, Australia, Pacific',
      whereKo: '동아프리카·아시아·오스트레일리아', factKo: '지구 그림자의 가장자리만 살짝 닿는 아주 얕은 반영월식이에요. 눈으로 알아채기는 어려워요.' },
    { date: '2027-08-02', dateKst: '2027-08-02', timeUtc: '10:07', kind: 'total-solar', asiaInRegion: true,
      regionEn: 'Africa, Europe, Mid East, w & s Asia [Total: Morocco, Spain, Algeria, Libya, Egypt, Saudi Arabia, Yemen, Somalia]',
      whereKo: '스페인·북아프리카·이집트·아라비아 (개기일식)', factKo: '대낮이 밤처럼 깜깜해지는 개기일식! 가장 긴 곳에서는 무려 6분 23초나 해가 숨어요.' },
    { date: '2027-08-17', dateKst: '2027-08-17', timeUtc: '07:14', kind: 'penumbral-lunar', asiaInRegion: false,
      regionEn: 'Pacific, Americas',
      whereKo: '태평양·아메리카', factKo: '보름달이 지구의 옅은 그림자 속을 지나가요. 아메리카 쪽 밤하늘에서 볼 수 있어요.' },
    { date: '2028-01-12', dateKst: '2028-01-12', timeUtc: '04:14', kind: 'partial-lunar', asiaInRegion: false,
      regionEn: 'Americas, Europe, Africa',
      whereKo: '아메리카·유럽·아프리카', factKo: '달의 아주 작은 귀퉁이만 지구 본그림자에 들어가요. 부분식은 약 56분 이어져요.' },
    { date: '2028-01-26', dateKst: '2028-01-27', timeUtc: '15:08', kind: 'annular-solar', asiaInRegion: false,
      regionEn: 'e N. America, C. & S. America, w Europe, nw Africa [Annular: Ecuador, Peru, Brazil, Suriname, Spain, Portugal]',
      whereKo: '남아메리카·스페인·포르투갈 (금환식)', factKo: '불의 반지가 최대 10분 27초나 이어지는 긴 금환일식이에요.' },
    { date: '2028-07-06', dateKst: '2028-07-07', timeUtc: '18:20', kind: 'partial-lunar', asiaInRegion: true,
      regionEn: 'Europe, Africa, Asia, Australia',
      whereKo: '유럽·아프리카·아시아·오스트레일리아', factKo: '달의 일부가 지구 그림자에 쏙 들어가요. 부분식은 2시간 21분 동안 이어져요.' },
    { date: '2028-07-22', dateKst: '2028-07-22', timeUtc: '02:56', kind: 'total-solar', asiaInRegion: true,
      regionEn: 'SE Asia, E. Indies, Australia, N.Z. [Total: Australia, N. Z.]',
      whereKo: '오스트레일리아·뉴질랜드 (개기일식)', factKo: '호주와 뉴질랜드에서 개기일식이 일어나요. 해가 최대 5분 10초 동안 숨어요.' },
    { date: '2028-12-31', dateKst: '2029-01-01', timeUtc: '16:53', kind: 'total-lunar', asiaInRegion: true,
      regionEn: 'Europe, Africa, Asia, Australia, Pacific',
      whereKo: '유럽·아프리카·아시아·태평양', factKo: '한국 시간으로 새해 첫날 새벽의 개기월식! 달이 붉게 물드는 개기식이 1시간 11분 이어져요.' },
    { date: '2029-01-14', dateKst: '2029-01-15', timeUtc: '17:13', kind: 'partial-solar', asiaInRegion: false,
      regionEn: 'N. America, C. America',
      whereKo: '북아메리카·중앙아메리카', factKo: '달이 해를 한 입 베어 문 것처럼 보이는 부분일식이에요.' },
    { date: '2029-06-12', dateKst: '2029-06-12', timeUtc: '04:06', kind: 'partial-solar', asiaInRegion: true,
      regionEn: 'Arctic, Scandanavia, Alaska, n Asia, n Canada',
      whereKo: '북극·스칸디나비아·알래스카·북아시아', factKo: '북쪽 끝 나라들에서 보이는 부분일식이에요. 한여름 백야 속 일식도 있어요.' },
    { date: '2029-06-26', dateKst: '2029-06-26', timeUtc: '03:23', kind: 'total-lunar', asiaInRegion: false,
      regionEn: 'Americas, Europe, Africa, Mid East',
      whereKo: '아메리카·유럽·아프리카·중동', factKo: '달이 지구 그림자 한가운데를 지나가요. 붉은 달이 1시간 42분이나 이어지는 긴 개기월식이에요.' },
    { date: '2029-07-11', dateKst: '2029-07-12', timeUtc: '15:37', kind: 'partial-solar', asiaInRegion: false,
      regionEn: 's Chile, s Argentina',
      whereKo: '칠레·아르헨티나 남부', factKo: '남아메리카 아래쪽에서만 살짝 보이는 작은 부분일식이에요.' },
    { date: '2029-12-05', dateKst: '2029-12-06', timeUtc: '15:03', kind: 'partial-solar', asiaInRegion: false,
      regionEn: 's Argentina, s Chile, Antarctica',
      whereKo: '남아메리카 남부·남극', factKo: '펭귄들이 사는 남극 쪽에서 보이는 부분일식이에요.' },
    { date: '2029-12-20', dateKst: '2029-12-21', timeUtc: '22:43', kind: 'total-lunar', asiaInRegion: true,
      regionEn: 'Americas, Europe, Africa, Asia',
      whereKo: '아메리카·유럽·아프리카·아시아', factKo: '동지 무렵의 개기월식이에요. 달이 54분 동안 붉은 구리빛으로 변해요.' },
    { date: '2030-06-01', dateKst: '2030-06-01', timeUtc: '06:29', kind: 'annular-solar', asiaInRegion: true,
      regionEn: 'Europe, n Africa, Mid East, Asia, Arctic, Alaska [Annular: Algeria, Tunisia, Greece, Turkey, Russia, n. China, Japan]',
      whereKo: '유럽·아시아 (그리스·튀르키예·러시아·중국 북부·일본에서 금환식)', factKo: '이웃 나라 일본과 중국 북부까지 불의 반지가 지나가요. 금환식은 최대 5분 21초예요.' },
    { date: '2030-06-15', dateKst: '2030-06-16', timeUtc: '18:34', kind: 'partial-lunar', asiaInRegion: true,
      regionEn: 'Europe, Africa, Asia, Australia',
      whereKo: '유럽·아프리카·아시아·오스트레일리아', factKo: '보름달의 절반쯤이 지구 그림자에 가려지는 부분월식이에요.' },
    { date: '2030-11-25', dateKst: '2030-11-25', timeUtc: '06:51', kind: 'total-solar', asiaInRegion: false,
      regionEn: 's Africa, s Indian Oc., E. Indies, Australia, Antarctica [Total: Botswana, S. Africa, Australia]',
      whereKo: '남아프리카·오스트레일리아 (개기일식)', factKo: '보츠와나, 남아프리카, 호주에서 해가 3분 44초 동안 사라져요.' },
    { date: '2030-12-09', dateKst: '2030-12-10', timeUtc: '22:28', kind: 'penumbral-lunar', asiaInRegion: true,
      regionEn: 'Americas, Europe, Africa, Asia',
      whereKo: '아메리카·유럽·아프리카·아시아', factKo: '달이 지구의 옅은 그림자에 폭 안겨요. 2030년의 마지막 월식이에요.' }
  ];

  /* md = calendar date of the event as usually cited (UTC/local). mdKst noted where KST differs. */
  var spaceDays = [
    { md: '02-14', year: 1990, nameKo: '창백한 푸른 점 사진의 날', factKo: '보이저 1호가 60억 km 넘게 떨어진 곳에서 지구를 찍었어요. 지구는 작은 점 하나였어요.' },
    { md: '02-18', year: 2021, nameKo: '퍼서비어런스 화성 착륙', factKo: '자동차만 한 탐사차가 화성의 예제로 충돌구에 내렸어요. 옛날 강이 흐르던 곳이에요.' },
    { md: '03-03', year: 1972, nameKo: '파이어니어 10호 발사', factKo: '처음으로 소행성대를 건너고 목성을 찾아간 탐사선이에요. (UTC 3월 3일, 미국 현지 3월 2일)' },
    { md: '04-12', year: 1961, nameKo: '가가린 첫 우주비행', factKo: '유리 가가린이 처음으로 지구를 한 바퀴 돌았어요. 발사부터 착륙까지 108분 걸렸어요.' },
    { md: '04-24', year: 1990, nameKo: '허블 우주망원경 발사', factKo: '거울 지름 2.4m의 허블이 우주왕복선 디스커버리호를 타고 올라갔어요. 지금도 일하고 있어요!' },
    { md: '05-27', year: 2024, nameKo: '우주항공청 개청 (우주항공의 날)', factKo: '한국의 우주항공청이 경남 사천에서 문을 열었어요. 이날은 "우주항공의 날"이 되었어요.' },
    { md: '06-21', year: 2022, nameKo: '누리호 2차 발사 성공', factKo: '순수 국내 기술 로켓 누리호가 오후 4시에 날아올라 위성을 고도 700km 궤도에 올렸어요.' },
    { md: '07-04', year: 1997, nameKo: '마스 패스파인더 화성 착륙', factKo: '10.6kg짜리 꼬마 탐사차 소저너가 화성을 굴러다녔어요. 지구와 달을 벗어나 다른 행성을 달린 첫 탐사차예요.' },
    { md: '07-14', year: 2015, nameKo: '뉴호라이즌스 명왕성 근접 통과', factKo: '명왕성 표면 위 12,500km를 스쳐 지나가며 하트 무늬를 처음 자세히 보여줬어요.' },
    { md: '07-20', year: 1969, mdKst: '07-21', nameKo: '아폴로 11호 달 착륙', factKo: '암스트롱과 올드린이 고요의 바다에 내렸어요. 한국 시간으로는 7월 21일 새벽이었어요.' },
    { md: '08-05', year: 2022, nameKo: '다누리 발사', factKo: '한국 첫 달 탐사선 다누리가 날아올랐어요. 그해 12월 달 궤도에 도착했어요. (한국 시간 기준, UTC로는 8월 4일)' },
    { md: '08-20', year: 1977, nameKo: '보이저 2호 발사', factKo: '천왕성과 해왕성을 둘 다 찾아간 유일한 탐사선이에요. 쌍둥이 보이저 1호보다 16일 먼저 떠났어요.' },
    { md: '09-05', year: 1977, nameKo: '보이저 1호 발사', factKo: '사람이 만든 것 중 가장 멀리 간 물체예요. 2026년 11월 기준 지구에서 약 173 AU 떨어져 있어요.' },
    { md: '09-15', year: 2017, nameKo: '카시니 그랜드 피날레', factKo: '13년 동안 토성을 돈 카시니가 토성 대기로 뛰어들며 임무를 마쳤어요. 토성의 달들을 지키기 위해서였어요.' },
    { md: '10-04', year: 1957, nameKo: '스푸트니크 1호 발사', factKo: '인류 최초의 인공위성이에요. 3주 동안 "삐-삐" 전파를 보냈어요.' },
    { md: '10-04', mdEnd: '10-10', year: 1999, nameKo: '세계 우주 주간', factKo: '매년 10월 4일부터 10일까지 95개가 넘는 나라에서 우주를 축하해요.' },
    { md: '11-02', year: 2000, nameKo: '국제우주정거장 첫 승무원 도착', factKo: '이날부터 우주정거장에는 늘 사람이 살고 있어요. 정거장은 93분마다 지구를 한 바퀴 돌아요.' },
    { md: '12-25', year: 2021, nameKo: '제임스 웹 우주망원경 발사', factKo: '크리스마스에 떠난 웹 망원경은 거울 지름이 허블의 2.7배예요. 적외선으로 첫 별빛을 찾아요.' }
  ];

  /* USNO seasons (UTC) -> KST date; perihelion/aphelion included as bonus cozy days. */
  var seasons = [
    ['perihelion', '근일점', '2027-01-03T02:33Z', '2027-01-03'], ['spring-equinox', '춘분', '2027-03-20T20:25Z', '2027-03-21'],
    ['summer-solstice', '하지', '2027-06-21T14:11Z', '2027-06-21'], ['aphelion', '원일점', '2027-07-05T05:06Z', '2027-07-05'],
    ['autumn-equinox', '추분', '2027-09-23T06:02Z', '2027-09-23'], ['winter-solstice', '동지', '2027-12-22T02:42Z', '2027-12-22'],
    ['perihelion', '근일점', '2028-01-05T12:28Z', '2028-01-05'], ['spring-equinox', '춘분', '2028-03-20T02:17Z', '2028-03-20'],
    ['summer-solstice', '하지', '2028-06-20T20:02Z', '2028-06-21'], ['aphelion', '원일점', '2028-07-03T22:18Z', '2028-07-04'],
    ['autumn-equinox', '추분', '2028-09-22T11:45Z', '2028-09-22'], ['winter-solstice', '동지', '2028-12-21T08:19Z', '2028-12-21'],
    ['perihelion', '근일점', '2029-01-02T18:13Z', '2029-01-03'], ['spring-equinox', '춘분', '2029-03-20T08:02Z', '2029-03-20'],
    ['summer-solstice', '하지', '2029-06-21T01:48Z', '2029-06-21'], ['aphelion', '원일점', '2029-07-06T05:12Z', '2029-07-06'],
    ['autumn-equinox', '추분', '2029-09-22T17:38Z', '2029-09-23'], ['winter-solstice', '동지', '2029-12-21T14:14Z', '2029-12-21'],
    ['perihelion', '근일점', '2030-01-03T10:12Z', '2030-01-03'], ['spring-equinox', '춘분', '2030-03-20T13:52Z', '2030-03-20'],
    ['summer-solstice', '하지', '2030-06-21T07:31Z', '2030-06-21'], ['aphelion', '원일점', '2030-07-04T12:57Z', '2030-07-04'],
    ['autumn-equinox', '추분', '2030-09-22T23:27Z', '2030-09-23'], ['winter-solstice', '동지', '2030-12-21T20:09Z', '2030-12-22']
  ].map(function (r) { return { id: r[0], nameKo: r[1], utc: r[2], dateKst: r[3] }; });

  var seasonFactKo = {
    'perihelion': '오늘 지구가 1년 중 태양에 가장 가까워요. 약 1억 4710만 km예요. 그런데 한국은 한겨울이죠!',
    'aphelion': '오늘 지구가 1년 중 태양에서 가장 멀어요. 약 1억 5210만 km인데도 한국은 한여름이에요.',
    'spring-equinox': '낮과 밤의 길이가 거의 같아지는 날이에요. 이제 낮이 점점 길어져요.',
    'summer-solstice': '1년 중 낮이 가장 긴 날이에요. 별을 보려면 조금 늦게까지 기다려야 해요.',
    'autumn-equinox': '다시 낮과 밤이 비슷해졌어요. 이제부터 별 보는 밤이 길어져요.',
    'winter-solstice': '1년 중 밤이 가장 긴 날이에요. 별 구경하기 딱 좋은 긴긴밤이에요.'
  };

  /* Korean lunisolar holidays: computed from USNO new-moon instants in KST
   * (Seollal = 1st day of 1st month; Chuseok = 15th day of the month containing the September equinox). */
  var lunarHolidays = [
    { year: 2027, seollal: '2027-02-07', chuseok: '2027-09-15' },
    { year: 2028, seollal: '2028-01-27', chuseok: '2028-10-03' },
    { year: 2029, seollal: '2029-02-13', chuseok: '2029-09-22' },
    { year: 2030, seollal: '2030-02-03', chuseok: '2030-09-12' }
  ];

  var fixedDays = [
    { md: '01-01', id: 'new-year', nameKo: '새해', factKo: '새해 복 많이 받아요! 지구가 태양을 한 바퀴 돌고 다시 출발선에 섰어요.' },
    { md: '12-25', id: 'christmas', nameKo: '크리스마스', factKo: '메리 크리스마스! 2021년 오늘 제임스 웹 우주망원경이 우주로 떠났어요.' }
  ];
  var seollalFactKo = '설날이에요! 새해 첫 초승달을 기다리는 날, 음력 1월 1일은 늘 삭(새달) 무렵이에요.';
  var chuseokFactKo = '추석이에요! 음력 8월 15일이라 둥근 보름달에 가까운 달이 떠요. 소원을 빌어 봐요.';

  /* ---------- date helpers (all KST) ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toDate(d) {
    if (d == null) return new Date();
    if (d instanceof Date) return d;
    if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      var p = d.split('-');
      return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 3, 0, 0)); /* 12:00 KST */
    }
    return new Date(d);
  }
  function kstParts(date) {
    var k = new Date(toDate(date).getTime() + KST_OFFSET);
    return { y: k.getUTCFullYear(), m: k.getUTCMonth() + 1, d: k.getUTCDate() };
  }
  function kstYmd(date) { var p = kstParts(date); return p.y + '-' + pad(p.m) + '-' + pad(p.d); }
  function dayNum(y, m, d) { return Math.round(Date.UTC(y, m - 1, d) / DAY); }
  function mdNum(md, y) { var p = md.split('-'); return dayNum(y, +p[0], +p[1]); }
  function ymdNum(s) { var p = s.split('-'); return dayNum(+p[0], +p[1], +p[2]); }

  /* ---------- moon phase (mean synodic month; max error 0.71 day vs USNO 2027 phases) ---------- */
  var REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14), SYNODIC = 29.530588853;
  var MOON_NAMES = ['삭', '초승달', '상현달', '차가는 달', '보름달', '기우는 달', '하현달', '그믐달'];
  function moonPhase(date) {
    var t = toDate(date).getTime();
    var age = ((t - REF_NEW_MOON) / DAY) % SYNODIC;
    if (age < 0) age += SYNODIC;
    var ph = age / SYNODIC;
    var illum = (1 - Math.cos(2 * Math.PI * ph)) / 2;
    var i;
    if (ph < 0.0339 || ph >= 0.9661) i = 0;
    else if (ph < 0.22) i = 1;
    else if (ph < 0.28) i = 2;
    else if (ph < 0.4661) i = 3;
    else if (ph < 0.5339) i = 4;
    else if (ph < 0.72) i = 5;
    else if (ph < 0.78) i = 6;
    else i = 7;
    return { age: Math.round(age * 100) / 100, phase0to1: Math.round(ph * 1000) / 1000,
      illum0to1: Math.round(illum * 1000) / 1000, nameKo: MOON_NAMES[i] };
  }

  /* ---------- meteor activity with year wrap ---------- */
  function showerWindow(s, py) {
    var pk = mdNum(s.peak, py);
    var st = mdNum(s.start, py); if (st > pk) st = mdNum(s.start, py - 1);
    var en = mdNum(s.end, py); if (en < pk) en = mdNum(s.end, py + 1);
    return { start: st, peak: pk, end: en };
  }
  function activeShowers(date) {
    var p = kstParts(date), n = dayNum(p.y, p.m, p.d), out = [];
    meteorShowers.forEach(function (s) {
      for (var py = p.y - 1; py <= p.y + 1; py++) {
        var w = showerWindow(s, py);
        if (n < w.start || n > w.end) continue;
        var dt = n - w.peak, side = dt < 0 ? (w.peak - w.start) : (w.end - w.peak);
        var x = side > 0 ? Math.min(1, Math.abs(dt) / side) : 0;
        var inten = Math.max(0.03, Math.pow(1 - x, 2.5));
        out.push({ id: s.id, nameKo: s.nameKo, intensity: Math.round(inten * 1000) / 1000,
          daysFromPeak: dt, approxZhrNow: Math.round(s.zhr * inten), shower: s });
        break;
      }
    });
    out.sort(function (a, b) { return b.approxZhrNow - a.approxZhrNow; });
    return out;
  }

  function eclipseOn(date) {
    var k = kstYmd(date);
    for (var i = 0; i < eclipses.length; i++) if (eclipses[i].dateKst === k) return eclipses[i];
    return null;
  }
  function nextEclipse(date) {
    var n = ymdNum(kstYmd(date));
    for (var i = 0; i < eclipses.length; i++) {
      var e = ymdNum(eclipses[i].dateKst);
      if (e >= n) return { eclipse: eclipses[i], daysUntil: e - n };
    }
    return null;
  }

  function spaceDayOn(date) {
    var p = kstParts(date), n = dayNum(p.y, p.m, p.d), hits = [];
    spaceDays.forEach(function (s) {
      var md = s.mdKst || s.md;
      if (s.mdEnd) { if (n >= mdNum(s.md, p.y) && n <= mdNum(s.mdEnd, p.y)) hits.push(s); }
      else if (mdNum(md, p.y) === n) hits.push(s);
    });
    if (!hits.length) return null;
    var one = hits.filter(function (h) { return !h.mdEnd; })[0] || hits[0];
    var r = {}; for (var key in one) r[key] = one[key];
    r.yearsAgo = p.y - one.year;
    if (hits.length > 1) r.also = hits.filter(function (h) { return h !== one; });
    return r;
  }

  function specialOn(date) {
    var p = kstParts(date), k = kstYmd(date), md = pad(p.m) + '-' + pad(p.d), out = [];
    fixedDays.forEach(function (f) { if (f.md === md) out.push({ id: f.id, nameKo: f.nameKo, factKo: f.factKo }); });
    lunarHolidays.forEach(function (l) {
      if (l.seollal === k) out.push({ id: 'seollal', nameKo: '설날', factKo: seollalFactKo });
      if (l.chuseok === k) out.push({ id: 'chuseok', nameKo: '추석', factKo: chuseokFactKo });
    });
    seasons.forEach(function (s) {
      if (s.dateKst === k) out.push({ id: s.id, nameKo: s.nameKo, factKo: seasonFactKo[s.id], utc: s.utc });
    });
    return out;
  }

  function today(date) {
    var d = toDate(date);
    return {
      dateKst: kstYmd(d),
      showers: activeShowers(d),
      eclipse: eclipseOn(d),
      spaceDay: spaceDayOn(d),
      special: specialOn(d),
      moon: moonPhase(d),
      nextEclipse: nextEclipse(d)
    };
  }

  window.SKY_CALENDAR = {
    version: 1,
    generated: '2027-01-01',
    dataYears: [2027, 2030],
    meteorShowers: meteorShowers,
    eclipses: eclipses,
    spaceDays: spaceDays,
    seasonal: { seasons: seasons, lunarHolidays: lunarHolidays, fixedDays: fixedDays },
    notes: {
      peakDriftKo: '유성우 극대일은 해마다 하루 정도 달라질 수 있어요.',
      zhr: 'ZHR = ideal-sky hourly rate (IMO 2027); real counts are usually much lower.',
      colorHint: 'artistic, not measured',
      moonPhase: 'mean-motion model; validated vs USNO 2027 phases, max error 0.71 day (25 new/full moons)',
      eclipseDates: 'date/timeUtc = NASA greatest eclipse (UTC); dateKst = KST calendar date of that instant'
    },
    moonPhase: moonPhase,
    activeShowers: activeShowers,
    eclipseOn: eclipseOn,
    nextEclipse: nextEclipse,
    spaceDayOn: spaceDayOn,
    specialOn: specialOn,
    kstYmd: kstYmd,
    today: today
  };
})();
