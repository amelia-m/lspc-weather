import { useEffect, useMemo, useState } from 'react';
import { SITE } from './config/site';
import {
  resolveThresholds,
  withOverrides,
  editedLimits,
  hasWindLimit,
  sanitizeOverrides,
  WIND_PROFILE_IDS,
  type Overrides,
  isOwnLimitKey,
  ownLimits,
  EDITABLE_LIMITS,
  type EditableLimit,
  profileLabel,
  profileShortLabel,
  WAIVER_TIERS,
  toLicense,
  type License,
  type Thresholds,
  type WindProfileId,
} from './config/thresholds';
import { useWeatherData } from './hooks/useWeatherData';
import { useWindsHour } from './hooks/useWindsHour';
import { AdvisoryPanel } from './components/AdvisoryPanel';
import { MetarPanel } from './components/MetarPanel';
import { CeilingSkyPanel } from './components/CeilingSkyPanel';
import { PrecipPanel } from './components/PrecipPanel';
import { RadarPanel } from './components/RadarPanel';
import { SectionalPanel } from './components/SectionalPanel';
import { PilotLinksPanel } from './components/PilotLinksPanel';
import { NearbyMetarsPanel } from './components/NearbyMetarsPanel';
import {
  advisoriesFor,
  VIEW_CARDS,
  VIEW_HASH,
  VIEW_SHOWS_WEATHER,
  routeOf,
  routeShowsWeather,
  VIEW_LABEL,
  VIEW_USES_PROFILE,
  type CardId,
  type View,
} from './config/views';
import { HourlyForecastPanel } from './components/HourlyForecastPanel';
import { DailyForecastPanel } from './components/DailyForecastPanel';
import { DEFAULT_EXIT_FT_AGL, DriftPanel } from './components/DriftPanel';
import { clearanceBelowCloudFt, exitCloudLineFtAgl } from './domain/hourlySky';
import { TafPanel } from './components/TafPanel';
import { toSpeedUnit, type SpeedUnit, type TempUnit } from './domain/units';
import type { WindsMethod } from './domain/types';
import { SurfaceWindObserved } from './components/SurfaceWindPanel';
import { WindsAloftPanel } from './components/WindsAloftPanel';
import { DensityAltitudePanel } from './components/DensityAltitudePanel';
import { SunPanel } from './components/SunPanel';
import { WingLoadingPanel } from './components/WingLoadingPanel';
import { CanopyRiskPanel } from './components/CanopyRiskPanel';
import { CanopyPointer } from './components/CanopyPointer';
import { AboutPage } from './components/AboutPage';
import { SharePage } from './components/SharePage';
import { SectionBar } from './components/SectionBar';
import { TrialLayout } from './components/TrialLayout';
import { CardAnchor } from './components/common/cardAnchor';
import { VIEW_SECTIONS } from './config/sections';
import { isBetaPath, trialPageOf } from './domain/trialNav';
import { DashboardDisclaimer } from './components/DashboardDisclaimer';
import { ProfileSelector } from './components/ProfileSelector';
import { AppFooter } from './components/AppFooter';
import { DataFreshness } from './components/DataFreshness';
import { SettingsPanel } from './components/SettingsPanel';
import { MasonryGrid } from './components/common/MasonryGrid';
import { CitationsPage } from './components/CitationsPage';
import { ParityPage } from './components/ParityPage';
import { WindErrorsPage } from './components/WindErrorsPage';
import { WindsMethodPage } from './components/WindsMethodPage';
import type { ParitySummary } from './domain/paritySummary';
import type { WindErrorsData } from './domain/windErrors';
import { useSiteJson } from './hooks/useSiteJson';
import { UnitToggle } from './components/common/UnitToggle';
import { deriveProvenance } from './domain/sourceProvenance';
import { TAF_RELAY_SET } from './config/tafRelay';
import { countPage } from './api/pageCount';
import { clearLogs, getLogs, loadPersistedLogs, type SourceLog } from './api/sourceLog';
import { openMeteoUsage } from './api/openMeteoUsage';
// localStorage can throw (private mode, disabled cookies, quota). Every
// access goes through these guards so a storage failure degrades to
// in-memory state instead of a white screen on mount.
import { safeLocalGet, safeLocalSet } from './api/safeStorage';


const PROFILE_KEY = 'lspc:windProfile';
/** The student choice last made (BSR or a waiver tier), so Licensed and back
 *  returns to it; see ProfileSelector. */
const LAST_STUDENT_KEY = 'lspc:lastStudentProfile';
const LAST_TIER_KEY = 'lspc:lastWaiverTier';
/** The license chosen under Licensed; see ProfileSelector. */
const LICENSE_KEY = 'lspc:license';
const OVERRIDES_KEY = 'lspc:thresholdOverrides';
const UNIT_KEY = 'lspc:windUnit';
const TEMP_UNIT_KEY = 'lspc:tempUnit';
const WINDS_METHOD_KEY = 'lspc:windsMethod';


/** Validate a persisted profile id; anything unknown falls back to 'student'. */
function toWindProfileId(raw: string | null): WindProfileId {
  return WIND_PROFILE_IDS.includes(raw as WindProfileId) ? (raw as WindProfileId) : 'student';
}

/** Which page or dashboard tab is showing. A hash rather than a router: the
 *  app is a single page served from a GitHub Pages subpath, and `#citations`,
 *  `#parity`, `#wind-errors`, `#winds-method`, `#about`, `#share`, `#pilots` or `#canopy` needs no server rewrite, no dependency, and
 *  survives a reload and a shared link. No hash is the Jumpers tab. */
/** The address's `#` part, kept current. */
function useHash(): string {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onHashChange = (): void => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  return hash;
}

/** The parity page with its data: the summary the parity-summary workflow
 *  last published beside the site. */
function ParityRoute(): JSX.Element {
  const { state, data } = useSiteJson<ParitySummary>('parity/summary.json');
  return <ParityPage summary={data} state={state} />;
}

/** The wind-errors page with its data: the file scripts/windErrorsData.ts
 *  last wrote beside the site. */
function WindErrorsRoute(): JSX.Element {
  const { state, data } = useSiteJson<WindErrorsData>('wind-errors/summary.json');
  return <WindErrorsPage data={data} state={state} />;
}

export default function App(): JSX.Element {
  const hash = useHash();
  const route = routeOf(hash);
  // One GoatCounter view per page shown, the `#` pages included
  // (docs/page-counts.md). Counted only on the deployed site, never under
  // automation; the cleanup drops a count still waiting on a background tab.
  useEffect(() => countPage(route), [route]);
  /* Rehydrate the source log from localStorage before the first fetch runs, so
     a reload while chasing a flaky upstream keeps the history that explains it,
     and publish it on window for devtools. There is deliberately no in-page log
     viewer: the winds-aloft card states its own forecast valid time and Data
     health names the provider per source, which covers the everyday "why does
     this disagree with another tool" question without a debug surface. */
  useEffect(() => {
    loadPersistedLogs();
    window.LSPC_DEBUG = { getLogs, clearLogs };
    return () => {
      delete window.LSPC_DEBUG;
    };
  }, []);

  const [profile, setProfile] = useState<WindProfileId>(() =>
    toWindProfileId(safeLocalGet(PROFILE_KEY)),
  );
  useEffect(() => {
    safeLocalSet(PROFILE_KEY, profile);
  }, [profile]);
  // The student choice and the waiver tier last made, so Licensed and back,
  // or BSR and back to the waiver, returns to them (ProfileSelector). The
  // profile itself is the truth when it is a student one.
  const [lastStudent, setLastStudent] = useState<WindProfileId>(() => {
    if (profile !== 'licensed') return profile;
    const stored = toWindProfileId(safeLocalGet(LAST_STUDENT_KEY));
    return stored !== 'licensed' ? stored : 'student';
  });
  const [lastTier, setLastTier] = useState<WindProfileId>(() => {
    if (profile.startsWith('waiver')) return profile;
    const stored = toWindProfileId(safeLocalGet(LAST_TIER_KEY));
    return stored.startsWith('waiver') ? stored : WAIVER_TIERS[0].id;
  });
  const chooseProfile = (p: WindProfileId): void => {
    setProfile(p);
    if (p !== 'licensed') {
      setLastStudent(p);
      safeLocalSet(LAST_STUDENT_KEY, p);
    }
    if (p.startsWith('waiver')) {
      setLastTier(p);
      safeLocalSet(LAST_TIER_KEY, p);
    }
  };

  // Stored when a jumper picks one, so storage holds no license nobody chose.
  // A student profile leaves it as it is and does not pass it on (the drift
  // card's `license` below), so Licensed and back returns to it.
  const [license, setLicense] = useState<License>(() => toLicense(safeLocalGet(LICENSE_KEY)));
  const chooseLicense = (l: License): void => {
    setLicense(l);
    safeLocalSet(LICENSE_KEY, l);
  };

  const [overrides, setOverrides] = useState<Overrides>(() => {
    try {
      return sanitizeOverrides(JSON.parse(safeLocalGet(OVERRIDES_KEY) ?? '{}'));
    } catch {
      return {};
    }
  });
  useEffect(() => {
    safeLocalSet(OVERRIDES_KEY, JSON.stringify(overrides));
  }, [overrides]);

  // Validated like every other stored key: storage is user-writable.
  const [unit, setUnit] = useState<SpeedUnit>(() => toSpeedUnit(safeLocalGet(UNIT_KEY)));
  // The exit altitude, one figure for the Drift card and the hourly chart's
  // sky panel, whose dotted line is that exit plus 105.17's distance below
  // cloud (src/domain/hourlySky.ts). Not kept in storage, as the card's
  // own was not.
  const [exitFt, setExitFt] = useState(DEFAULT_EXIT_FT_AGL);
  const exitLine = useMemo(
    () => ({
      exitFtAgl: exitFt,
      clearanceFt: clearanceBelowCloudFt(exitFt, SITE.dz.elevationFt),
      lineFtAgl: exitCloudLineFtAgl(exitFt, SITE.dz.elevationFt),
    }),
    [exitFt],
  );
  useEffect(() => {
    safeLocalSet(UNIT_KEY, unit);
  }, [unit]);
  // °F unless a reader chose °C. Before this setting the cards disagreed
  // (Current conditions and density altitude printed °C, the outlook °F,
  // winds aloft both), so either default changes some card; °F is the unit
  // most jumpers here read a temperature in.
  const [tempUnit, setTempUnit] = useState<TempUnit>(() => (safeLocalGet(TEMP_UNIT_KEY) === 'C' ? 'C' : 'F'));
  useEffect(() => {
    safeLocalSet(TEMP_UNIT_KEY, tempUnit);
  }, [tempUnit]);
  const temp = { tempUnit, onTempUnitChange: setTempUnit };

  const base = useMemo(() => resolveThresholds(profile), [profile]);
  const profileOverride = overrides[profile];
  const thresholds = useMemo<Thresholds>(
    () => withOverrides(base, profileOverride),
    [base, profileOverride],
  );
  const modified = !!profileOverride && Object.keys(profileOverride).length > 0;

  // null clears an own limit. A value equal to the published one is no
  // edit and is dropped; an own limit is kept whatever its value, since it
  // replaces no published figure (Licensed's 25 kt is only the card's bar
  // scale, and a reader whose limit is 25 kt has still set one).
  const setThreshold = (key: EditableLimit, value: number | null): void =>
    setOverrides((prev) => {
      const next: Partial<Thresholds> = { ...(prev[profile] ?? {}) };
      if (value == null || (!isOwnLimitKey(base, key) && value === (base[key] as number))) delete next[key];
      else (next[key] as number) = value;
      const out = { ...prev, [profile]: next };
      if (Object.keys(next).length === 0) delete out[profile];
      return out;
    });
  const resetProfile = (): void =>
    setOverrides((prev) => {
      const out = { ...prev };
      delete out[profile];
      return out;
    });

  const view: View = route === 'pilots' || route === 'canopy' ? route : 'jumpers';
  // The bar that jumps between a tab's sections (option B of
  // docs/mockups/layout-options-2026-11-25.html): the layout since
  // 2026-11-27, after a trial at beta/ that the maintainer and an instructor
  // looked at. A tab with no sections (Canopy) has no bar.
  const showBar = VIEW_SECTIONS[view].length > 0;
  // The Pilots tab has no Settings, so its flags fire on the profile's
  // published figures, not on edits a reader made for a jumper profile on
  // the other tab: an edit there would otherwise move the visibility flag a
  // pilot sees, from a control the pilot cannot see. (The profile itself
  // only sets the jumper wind flags, which that tab leaves off.)
  const advisoryThresholds = VIEW_USES_PROFILE[view] ? thresholds : base;
  const { snapshot, advisories, status, lastUpdated, refresh } = useWeatherData(advisoryThresholds, unit, routeShowsWeather(route));
  // This browser's Open-Meteo calls, summed on each source status change
  // (any source's poll or pending flip, several times per Open-Meteo poll)
  // rather than on every render: an Open-Meteo fetch ends in a status
  // change, so the count follows the request just made, and a fortnight
  // of records is not re-summed on a unit or profile switch.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the two are the trigger, not inputs: the records live in the api module
  const usage = useMemo(() => openMeteoUsage(), [status, lastUpdated]);
  // Every level by default; "as Schulze" rebuilds the table his way so a
  // reader can check one against the other (WindsAloftPanel).
  const [windsMethod, setWindsMethod] = useState<WindsMethod>(() =>
    safeLocalGet(WINDS_METHOD_KEY) === 'schulze' ? 'schulze' : 'all',
  );
  useEffect(() => {
    safeLocalSet(WINDS_METHOD_KEY, windsMethod);
  }, [windsMethod]);
  const winds = useWindsHour(snapshot, windsMethod);
  const provenance = useMemo(() => deriveProvenance(snapshot, TAF_RELAY_SET), [snapshot]);

  // Every hook above runs in both views, so switching routes cannot change hook
  // order. The weather is not fetched on a page that shows none (these, and
  // the Canopy tab: `routeShowsWeather`); what was fetched before is kept, so
  // someone who ducks in to check a reference comes back to the page as they
  // left it, and the polls resume on their own intervals.
  if (route === 'citations') return <CitationsPage />;
  if (route === 'parity') return <ParityRoute />;
  if (route === 'wind-errors') return <WindErrorsRoute />;
  if (route === 'winds-method') return <WindsMethodPage />;
  if (route === 'about') return <AboutPage />;
  if (route === 'share') return <SharePage />;

  const cards: Record<CardId, JSX.Element> = {
    metar: <MetarPanel current={snapshot.current} unit={unit} onUnitChange={setUnit} {...temp} />,
    ceilingSky: (
      <CeilingSkyPanel
        current={snapshot.current}
        hourly={snapshot.hourly}
        omClouds={snapshot.openMeteoClouds ?? null}
        nbm={snapshot.nbm ?? null}
        nbs={snapshot.nbs ?? null}
        thresholds={advisoryThresholds}
      />
    ),
    windsAloft: (
      <WindsAloftPanel
        levels={winds.levels}
        source={snapshot.windsAloftSource}
        validity={winds.validity}
        hourNav={winds.nav}
        unit={unit}
        onUnitChange={setUnit}
        {...temp}
        method={windsMethod}
        onMethodChange={setWindsMethod}
        schulzeAvailable={winds.schulzeAvailable}
        schulzeGroundFtMsl={winds.schulzeGroundFtMsl}
        /* On the Jumpers tab the observed surface wind and its limits
           head the card, which is then the Wind card (the maintainer,
           2026-12-04), and the card does not draw the report a second time
           under the table. The Pilots tab leaves jumper limits off, as its
           flag list does, and keeps the table with the report under it. */
        surface={
          VIEW_USES_PROFILE[view] ? (
            <SurfaceWindObserved
              current={snapshot.current}
              thresholds={thresholds}
              label={profileShortLabel(profile)}
              unit={unit}
            />
          ) : null
        }
        observed={snapshot.current}
        limits={VIEW_USES_PROFILE[view] ? thresholds : null}
      />
    ),
    drift: (
      <DriftPanel
        levels={winds.levels}
        source={snapshot.windsAloftSource}
        validMs={winds.validity?.validMs ?? null}
        hourNav={winds.nav}
        license={profile === 'licensed' ? license : null}
        exitFt={exitFt}
        onExitChange={setExitFt}
      />
    ),
    hourly: (
      <HourlyForecastPanel
        hourly={snapshot.hourly}
        unit={unit}
        onUnitChange={setUnit}
        limits={thresholds}
        profile={profileLabel(profile)}
        exitLine={VIEW_CARDS[view].includes('drift') ? exitLine : null}
      />
    ),
    daily: (
      <DailyForecastPanel
        daily={snapshot.daily}
        source={snapshot.dailySource}
        hourly={snapshot.hourly}
        unit={unit}
        onUnitChange={setUnit}
        {...temp}
        limits={thresholds}
        profile={profileLabel(profile)}
      />
    ),
    precip: <PrecipPanel hourly={snapshot.hourly} current={snapshot.current} />,
    densityAltitude: <DensityAltitudePanel da={snapshot.densityAltitude} {...temp} />,
    sun: <SunPanel sun={snapshot.sun} />,
    wingLoading: <WingLoadingPanel />,
    canopyRisk: <CanopyRiskPanel />,
    radar: <RadarPanel />,
    sectional: <SectionalPanel />,
    taf: <TafPanel taf={snapshot.taf} status={status.taf} tempUnit={temp.tempUnit} />,
    pilotLinks: <PilotLinksPanel />,
    nearbyMetars: <NearbyMetarsPanel />,
  };

  const header = (
      <header className="app-head app-head-dash">
        <div>
          <h1>LSPC Weather</h1>
          <p className="app-sub">
            {SITE.dz.name} ({SITE.dz.icao}) · Weeping Water, NE · obs from {SITE.metarStation.id}
          </p>
        </div>
        {/* The kt/mph switch sits on each card that shows a wind speed AND
            here, because one card cannot host its own copy: "Conditions to
            note" prints wind in the active unit but renders through
            AdvisoryPanel, not Panel, so it has nowhere to put a toggle. On a
            375-px phone that panel is the one on screen at load while the
            nearest card toggle is below the fold, a reader who needs mph to
            check a flag against a limit quoted in mph would have to scroll past
            the flag to find the switch (on the Jumpers tab; the Pilots list
            carries no wind flag, but the cards there print speeds). Beside it stay the controls with no
            per-card home at all: the wind-limit profile and waiver tier are
            page-wide policy, not a display preference. They are a jumper's
            limits, so the Pilots tab shows neither (VIEW_USES_PROFILE).
            The profile's groups share a box of their own since 2026-12-02,
            so that below 900 px the stylesheet can set them side by side
            under the subtitle and lift the unit switch beside the title
            (app.css, `.app-head-dash`: the maintainer, of a phone
            screenshot, "so it doesn't take up so much headroom"). */}
        <div className="toggles">
          {VIEW_USES_PROFILE[view] && (
            <div className="profile-toggles">
              <ProfileSelector
                profile={profile}
                lastStudent={lastStudent}
                lastTier={lastTier}
                onChange={chooseProfile}
                license={license}
                onLicenseChange={chooseLicense}
              />
            </div>
          )}
          {/* Rendered outside a UnitToggleScope, so it names itself "Wind speed
              unit": there is no card heading up here to borrow. */}
          {VIEW_SHOWS_WEATHER[view] && <UnitToggle unit={unit} onChange={setUnit} />}
        </div>
      </header>
  );
  const flags = {
    advisories: advisoriesFor(view, advisories),
    profile: profileLabel(profile),
    student: profile !== 'licensed',
    /* Not "is the wind high": whether there is a limit to flag it
       against: a published one, or the reader's own on Licensed. With
       neither the Jumpers list cannot carry the sustained wind at any
       speed and says so: in its empty state, or, beside an own gust
       ceiling (ownLimits), in either state. The Pilots list carries no
       jumper wind flag on any profile and says that instead (forPilots).
       The same test gates the wind flag and the card's band. */
    hasWindLimit: hasWindLimit(advisoryThresholds),
    editedLimits: editedLimits(advisoryThresholds).map((k) => EDITABLE_LIMITS[k].label),
    ownLimits: ownLimits(advisoryThresholds).map((k) => EDITABLE_LIMITS[k].ownLabel),
    forPilots: !VIEW_USES_PROFILE[view],
    report: snapshot.current ? { station: snapshot.current.station, observedAt: snapshot.current.observedAt } : null,
  };
  const dataHealth = (
    <DataFreshness
      status={status}
      provenance={provenance}
      lastUpdated={lastUpdated}
      onRefresh={refresh}
      openMeteoUsage={usage}
      reportAt={snapshot.current?.observedAt ?? null}
    />
  );
  const settings = (
    <SettingsPanel
      thresholds={thresholds}
      base={base}
      label={profileLabel(profile)}
      modified={modified}
      onChange={setThreshold}
      onReset={resetProfile}
    />
  );

  // The trial layout (option C): the same cards on five short pages, served
  // from beta/ (vite.config.ts). The path is read once: it does not change
  // while the page is open.
  if (isBetaPath(window.location.pathname)) {
    return (
      <TrialLayout
        page={trialPageOf(hash)}
        header={header}
        flags={VIEW_SHOWS_WEATHER[view] ? flags : null}
        cards={cards}
        settings={VIEW_USES_PROFILE[view] ? settings : null}
        dataHealth={dataHealth}
        base={import.meta.env.BASE_URL}
      />
    );
  }

  return (
    <div className={showBar ? 'app has-section-bar' : 'app'}>
      {header}

      {/* Links, not buttons: each tab is an address (#pilots, or none for
          Jumpers), so the browser's back button, a reload, and a shared link
          all land on the same tab. */}
      <nav className="view-tabs" aria-label="Dashboard view">
        {(Object.keys(VIEW_CARDS) as View[]).map((v) => (
          <a
            key={v}
            href={VIEW_HASH[v] || '#'}
            className={v === view ? 'active' : ''}
            aria-current={v === view ? 'page' : undefined}
          >
            {VIEW_LABEL[v]}
          </a>
        ))}
      </nav>

      <DashboardDisclaimer />

      {VIEW_SHOWS_WEATHER[view] && <AdvisoryPanel {...flags} />}

      {/* The cards each tab shows, in its order: src/config/views.ts. Order
          matters most on mobile, where the grid is a single linear column; at
          wider widths MasonryGrid drops each card into the shortest column, so
          a later card can sit above an earlier one. The key includes the view
          so switching tabs remounts the grid and it packs afresh. */}
      <MasonryGrid key={view}>
        {VIEW_CARDS[view].map((id) => (
          <CardAnchor.Provider key={id} value={id}>
            {cards[id]}
          </CardAnchor.Provider>
        ))}
      </MasonryGrid>

      {/* Where the Wing loading card went, said once where it was: the foot
          of the Jumpers tab's cards, and outside the grid, whose children
          stay the cards. */}
      {view === 'jumpers' && <CanopyPointer />}

      {VIEW_SHOWS_WEATHER[view] && dataHealth}

      {VIEW_USES_PROFILE[view] && settings}

      <AppFooter />
      {showBar && <SectionBar sections={VIEW_SECTIONS[view]} />}
    </div>
  );
}

/** Console-only handle on the fetch history. Declared optional because the
 *  property exists only while App is mounted, notably absent if the
 *  ErrorBoundary caught a crash during the first render, which is exactly when
 *  someone would reach for it. */
declare global {
  interface Window {
    LSPC_DEBUG?: { getLogs: () => readonly SourceLog[]; clearLogs: () => void };
  }
}
