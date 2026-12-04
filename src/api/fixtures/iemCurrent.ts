import type { RawIemCurrents } from '../../domain/iem';

/** A report taken five minutes ago, to the minute: the fixtures are
 *  anchored to now, as fixtures/_time.ts has it. */
const reportTime = (): string => new Date(Math.floor((Date.now() - 5 * 60_000) / 60_000) * 60_000).toISOString();

/** A low report in the same shape, for looking at the cards a fair day
 *  never draws (the maintainer, 2026-12-04, of the Flight category card's
 *  comparison, which the usual fixture cannot show: "or expand the test
 *  data"): mist at 2 1/2 SM under an overcast at 400 ft, a light wind. It
 *  is LIFR by its ceiling and under both of 105.17's visibility rows, so
 *  the visibility, flight-category and sky-cover flags all fire and no
 *  wind flag does. A fixture build shows it when built with
 *  `VITE_FIXTURE_SCENARIO=ifr`. */
export const IEM_CURRENT_IFR_FIXTURE: RawIemCurrents = {
  data: [
    {
      station: 'PMV',
      utc_valid: reportTime(),
      raw: 'KPMV 271320Z AUTO 16006KT 2 1/2SM BR OVC004 12/11 A2996 RMK AO2 T01170111',
      tmpf: 53.0,
      dwpf: 52.0,
      drct: 160.0,
      sknt: 6.0,
      gust: null,
      vsby: 2.5,
      alti: 29.96,
      wxcodes: 'BR',
      skyc1: 'OVC',
      skyl1: 400,
      skyc2: null,
      skyl2: null,
      skyc3: null,
      skyl3: null,
      skyc4: null,
      skyl4: null,
    },
  ],
};

/** Sample IEM currents answer for KPMV, the shape of
 *  api/1/currents.json?station=PMV&network=NE_ASOS. The same sky, wind and
 *  temperatures as the NWS fixture, one report later (5 min ago against its
 *  20), which is how the two feeds usually stand: IEM has the newest report
 *  and NWS the one before. That keeps fixture mode showing IEM as the source
 *  and NWS's older time on Data health, and the advisory output unchanged. */
const IEM_CURRENT_FAIR_FIXTURE: RawIemCurrents = {
  data: [
    {
      station: 'PMV',
      utc_valid: reportTime(),
      raw: 'KPMV 271320Z AUTO 19012G22KT 10SM FEW035 BKN045 28/19 A2996 RMK AO2 T02780189',
      tmpf: 82.0,
      dwpf: 66.0,
      drct: 190.0,
      sknt: 12.0,
      gust: 22.0,
      vsby: 10.0,
      alti: 29.96,
      wxcodes: null,
      skyc1: 'FEW',
      skyl1: 3500,
      skyc2: 'BKN',
      skyl2: 4500,
      skyc3: null,
      skyl3: null,
      skyc4: null,
      skyl4: null,
    },
  ],
};

/** The report a fixture build shows: the fair one, unless the build asked
 *  for the low one. Tests leave the variable unset and get the fair one. */
export const IEM_CURRENT_FIXTURE: RawIemCurrents =
  import.meta.env.VITE_FIXTURE_SCENARIO === 'ifr' ? IEM_CURRENT_IFR_FIXTURE : IEM_CURRENT_FAIR_FIXTURE;
