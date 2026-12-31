import React, { useMemo, useRef, useState } from 'react';
import { exportPosterAsPng } from './exportPosterImage';
import {
  MONTH_META,
  computeLiveMetrics,
  type LiveEventItem,
  type LiveYearArchive,
} from './liveArchiveUtils';

export type PosterSkin = 'neon' | 'acid';

interface LivePosterViewerProps {
  archives: LiveYearArchive[];
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

const StarburstIcon: React.FC = () => (
  <svg width={64} height={64} viewBox="0 0 100 100" aria-hidden="true">
    <path
      d="M50 2 L58 34 L86 14 L66 42 L98 50 L66 58 L86 86 L58 66 L50 98 L42 66 L14 86 L34 58 L2 50 L34 42 L14 14 L42 34 Z"
      fill="#1e40ff"
      stroke="#0a0a0d"
      strokeWidth="2.5"
    />
    <circle cx="50" cy="50" r="11" fill="#b8ff00" stroke="#0a0a0d" strokeWidth="2.5" />
  </svg>
);

const BarcodeSvg: React.FC<{ color: string; height: number }> = ({ color, height }) => {
  const bars = [2, 1, 3, 1, 2, 2, 1, 4, 1, 2, 1, 3, 2, 1, 2, 1, 1, 3, 2, 2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 4, 1, 2, 1, 2, 3];
  const rects: { x: number; w: number }[] = [];
  let cursor = 0;
  bars.forEach((w, idx) => {
    if (idx % 2 === 0) rects.push({ x: cursor, w: w * 2 });
    cursor += w * 2 + 1.5;
  });
  const width = Math.ceil(cursor);

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={0} width={r.w} height={height} fill={color} />
      ))}
    </svg>
  );
};

export const LivePosterViewer: React.FC<LivePosterViewerProps> = ({ archives }) => {
  const sortedArchives = useMemo(
    () => [...archives].sort((a, b) => b.year - a.year),
    [archives]
  );

  const [selectedYear, setSelectedYear] = useState<number>(sortedArchives[0]?.year ?? 2026);
  const [skin, setSkin] = useState<PosterSkin>('neon');
  const [wideLayout, setWideLayout] = useState(false);
  const [compact, setCompact] = useState(false);
  const [activeArtist, setActiveArtist] = useState<string | null>(null);
  const [exportStatus, setExportStatus] = useState<'idle' | 'exporting' | 'saved' | 'error'>('idle');
  const posterRef = useRef<HTMLElement | null>(null);

  const archive = useMemo(
    () => sortedArchives.find((a) => a.year === selectedYear) ?? sortedArchives[0],
    [sortedArchives, selectedYear]
  );

  const metrics = useMemo(() => computeLiveMetrics(archive), [archive]);

  const toggleArtist = (name: string) => {
    setActiveArtist((prev) => (prev === name ? null : name));
  };

  const handleCardClick = (ev: LiveEventItem) => {
    if (ev.keys.length === 0) return;
    toggleArtist(ev.keys[0]);
  };

  const handleExportPng = async () => {
    if (!posterRef.current || exportStatus === 'exporting') return;
    setExportStatus('exporting');
    try {
      await exportPosterAsPng(posterRef.current, {
        year: archive.year,
        skin,
        activeArtist,
      });
      setExportStatus('saved');
      window.setTimeout(() => setExportStatus('idle'), 2000);
    } catch {
      setExportStatus('error');
      window.setTimeout(() => setExportStatus('idle'), 2800);
    }
  };

  const activeCount = useMemo(() => {
    if (!activeArtist) return 0;
    return archive.events.filter((e) => e.keys.includes(activeArtist)).length;
  }, [activeArtist, archive.events]);

  const nextYear = (sortedArchives[0]?.year ?? 2026) + 1;
  const posterModifiers = [
    wideLayout ? 'poster--wide' : '',
    compact ? 'poster--compact' : '',
    activeArtist ? 'poster--filtered' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="live-poster-section">
      {/* Unified Controls Toolbar (auto-hidden when printing) */}
      <div className={`live-toolbar no-print ${wideLayout ? 'live-toolbar--wide' : ''}`}>
        <div className="live-toolbar-group">
          {/* Dynamic Year Selector (auto-grows when 2027.json is added) */}
          <div className="live-year-tabs" role="group" aria-label="Select archive year">
            {sortedArchives.map((item) => (
              <button
                key={item.year}
                type="button"
                className={`live-pill-btn ${selectedYear === item.year ? 'live-pill-btn--active' : ''}`}
                onClick={() => {
                  setSelectedYear(item.year);
                  setActiveArtist(null);
                }}
              >
                {item.year} ({item.events.length})
              </button>
            ))}
            <span className="live-pill-upcoming" title="Drop src/content/live/2027.json to activate">
              {nextYear} · LOGGING
            </span>
          </div>

          {/* Dual Poster Skin Switcher */}
          <div className="live-skin-switch" role="group" aria-label="Select poster visual skin">
            <button
              type="button"
              id="poster-skin-neon"
              className={`live-skin-btn ${skin === 'neon' ? 'live-skin-btn--neon-active' : ''}`}
              onClick={() => setSkin('neon')}
              aria-pressed={skin === 'neon'}
            >
              NEON ODYSSEY
            </button>
            <button
              type="button"
              id="poster-skin-acid"
              className={`live-skin-btn ${skin === 'acid' ? 'live-skin-btn--acid-active' : ''}`}
              onClick={() => setSkin('acid')}
              aria-pressed={skin === 'acid'}
            >
              ACID FLYER
            </button>
          </div>
        </div>

        <div className="live-toolbar-group">
          <button
            type="button"
            className={`live-ctrl-btn ${!wideLayout ? 'live-ctrl-btn--active' : ''}`}
            onClick={() => setWideLayout(false)}
            aria-pressed={!wideLayout}
          >
            2 COLS
          </button>
          <button
            type="button"
            className={`live-ctrl-btn ${wideLayout ? 'live-ctrl-btn--active' : ''}`}
            onClick={() => setWideLayout(true)}
            aria-pressed={wideLayout}
          >
            3 COLS
          </button>
          <button
            type="button"
            className={`live-ctrl-btn ${compact ? 'live-ctrl-btn--active' : ''}`}
            onClick={() => setCompact((v) => !v)}
            aria-pressed={compact}
          >
            COMPACT
          </button>
          <button
            type="button"
            id="poster-export-png"
            className={`live-ctrl-btn live-ctrl-btn--export ${exportStatus === 'saved' ? 'live-ctrl-btn--saved' : ''}`}
            onClick={handleExportPng}
            disabled={exportStatus === 'exporting'}
          >
            {exportStatus === 'exporting'
              ? 'EXPORTING...'
              : exportStatus === 'saved'
                ? 'SAVED PNG ✓'
                : exportStatus === 'error'
                  ? 'EXPORT FAILED'
                  : 'SAVE PNG'}
          </button>
          <button
            type="button"
            className="live-ctrl-btn live-ctrl-btn--print"
            onClick={() => window.print()}
          >
            PRINT / PDF
          </button>
        </div>

        <div className="live-filter-bar">
          {activeArtist ? (
            <>
              <span className="live-filter-active">
                FILTERED: <strong>{activeArtist}</strong> ({activeCount} SHOW{activeCount > 1 ? 'S' : ''})
              </span>
              <button
                type="button"
                className="live-clear-btn"
                onClick={() => setActiveArtist(null)}
              >
                CLEAR ×
              </button>
            </>
          ) : (
            <span className="live-filter-hint">
              Click any artist chip or show card to highlight all appearances across {archive.year}.
            </span>
          )}
        </div>
      </div>

      {/* =================================================================
          SKIN 1: NEON ODYSSEY (Faithful to 2026-live-poster-neon & ref img)
          ================================================================= */}
      {skin === 'neon' ? (
        <article
          ref={posterRef}
          className={`live-poster poster-neon ${posterModifiers}`}
          aria-label={archive.neonTitle}
        >
          <div className="neon-inner">
            <div className="neon-kicker">
              <span>OFFICIAL PERSONAL LIVE ARCHIVE</span>
              <span className="tabular-nums">{archive.dateRange}</span>
              <span>{archive.statusLabel}</span>
            </div>

            <header className="neon-title-wrap">
              <h2 className="neon-title">{archive.neonTitle}</h2>
              <p className="neon-subtitle">{archive.neonSubtitle}</p>
            </header>

            <div className="neon-stats">
              <div className="neon-stat-card">
                <div className="neon-stat-num tabular-nums">{metrics.totalShows}</div>
                <div className="neon-stat-label">總參加場次 SHOWS</div>
              </div>
              <div className="neon-stat-card">
                <div className="neon-stat-num tabular-nums">{metrics.uniqueVenues}</div>
                <div className="neon-stat-label">巡禮場館 VENUES</div>
              </div>
              <div className="neon-stat-card">
                <div className="neon-stat-num tabular-nums">{metrics.totalArtists}+</div>
                <div className="neon-stat-label">演出藝人 ARTISTS</div>
              </div>
              <div className="neon-stat-card">
                <div className="neon-stat-num tabular-nums">{metrics.completedMonths}/12</div>
                <div className="neon-stat-label">全年全勤 MONTHS</div>
              </div>
            </div>

            {/* Tiered Festival Billing — Exact visual match to reference image */}
            <div className="neon-billing">
              <div className="neon-billing-label">
                ★ {archive.year} FEATURED LINEUP &amp; ATTENDANCE ★
              </div>

              <div className="neon-tier-1">
                {metrics.tier1.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    className={`neon-artist-chip ${activeArtist === item.name ? 'active-filter' : ''}`}
                    onClick={() => toggleArtist(item.name)}
                  >
                    {item.name}
                    <sup>×{item.count}</sup>
                  </button>
                ))}
              </div>

              <div className="neon-tier-2">
                {metrics.tier2.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    className={`neon-artist-chip ${activeArtist === item.name ? 'active-filter' : ''}`}
                    onClick={() => toggleArtist(item.name)}
                  >
                    {item.name}
                    {item.count > 1 ? ` ×${item.count}` : ''}
                  </button>
                ))}
              </div>

              <div className="neon-tier-3">
                {metrics.tier3.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    className={`neon-artist-chip ${activeArtist === item.name ? 'active-filter' : ''}`}
                    onClick={() => toggleArtist(item.name)}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            {/* 12-Month Breakdown Grid */}
            <div className="neon-months-grid">
              {MONTH_META.map((mm) => {
                const list = archive.events.filter((e) => e.m === mm.m);
                if (list.length === 0) return null;
                return (
                  <section key={mm.m} className="neon-month-block">
                    <div className="neon-month-head">
                      <span className="neon-month-name">
                        {pad2(mm.m)} / {mm.en}
                      </span>
                      <span className="neon-month-count tabular-nums">
                        {list.length} SHOW{list.length > 1 ? 'S' : ''}
                      </span>
                    </div>
                    <div>
                      {list.map((ev) => {
                        const isMatch = Boolean(activeArtist && ev.keys.includes(activeArtist));
                        return (
                          <div
                            key={ev.id}
                            className={`neon-show-item event-node ${isMatch ? 'is-match' : ''}`}
                            onClick={() => handleCardClick(ev)}
                          >
                            <div className="neon-date-badge tabular-nums">
                              {pad2(ev.m)}.{ev.d}
                            </div>
                            <div className="neon-show-info">
                              <div className="neon-artist">
                                {ev.artist}
                                {ev.kind === 'fest' && <span className="neon-fest-tag">FEST</span>}
                                {ev.kind === 'joint' && (
                                  <span className="neon-joint-tag">JOINT</span>
                                )}
                              </div>
                              <div className="neon-event event-subtitle">{ev.event}</div>
                              <div className="neon-venue">◎ {ev.venue}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>

            <footer className="neon-footer">
              <div>
                <div className="neon-footer-open">{archive.openingNote}</div>
                <div>{archive.finaleNote}</div>
              </div>
              <div className="neon-footer-right">
                <span className="tabular-nums">{archive.catalogCode}</span>
                <BarcodeSvg color="#00f0ff" height={28} />
              </div>
            </footer>
          </div>
        </article>
      ) : (
        /* =================================================================
           SKIN 2: ACID FLYER (Faithful to 2026-live-poster-acid)
           ================================================================= */
        <article
          ref={posterRef}
          className={`live-poster poster-acid ${posterModifiers}`}
          aria-label={archive.acidTitle}
        >
          <div className="acid-top-bar">
            <span>SYS.LOG // LIVE_ARCHIVE_{archive.year}</span>
            <span>STATUS: {metrics.completedMonths}/12 MONTHS COMPLETE</span>
            <span className="tabular-nums">RECORDS: {metrics.totalShows}</span>
          </div>

          <header className="acid-hero">
            <div>
              <h2 className="acid-title">
                {archive.year} <span className="acid-title-blue">LIVE</span>
                <br />
                FLYER LOG
              </h2>
              <p className="acid-subtitle">
                // {archive.dateRange} · {metrics.totalShows} SHOWS · {metrics.uniqueVenues} VENUES ·{' '}
                {metrics.completedMonths} MONTHS COMPLETE
              </p>
            </div>
            <div className="acid-hero-burst">
              <StarburstIcon />
            </div>
          </header>

          <div className="acid-ticker">
            {archive.tickerHighlights.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>

          <div className="acid-stats-bar">
            <div className="acid-stat">
              <div className="acid-stat-val tabular-nums">{metrics.totalShows}</div>
              <div className="acid-stat-lbl">TOTAL GIGS</div>
            </div>
            <div className="acid-stat">
              <div className="acid-stat-val tabular-nums">{metrics.uniqueVenues}</div>
              <div className="acid-stat-lbl">UNIQUE VENUES</div>
            </div>
            <div className="acid-stat">
              <div className="acid-stat-val tabular-nums">{metrics.totalArtists}+</div>
              <div className="acid-stat-lbl">ARTISTS SEEN</div>
            </div>
            <div className="acid-stat">
              <div className="acid-stat-val tabular-nums">
                {Math.round((metrics.completedMonths / 12) * 100)}%
              </div>
              <div className="acid-stat-lbl">MONTHLY STREAK</div>
            </div>
          </div>

          <div className="acid-chips">
            {metrics.acidFeaturedChips.map((chip) => (
              <button
                key={chip.name}
                type="button"
                className={`acid-artist-chip ${activeArtist === chip.name ? 'active-filter' : ''}`}
                onClick={() => toggleArtist(chip.name)}
              >
                #{chip.name}
                {chip.count > 1 ? `(${chip.count})` : ''}
              </button>
            ))}
          </div>

          <div className="acid-grid">
            {archive.events.map((ev) => {
              const isMatch = Boolean(activeArtist && ev.keys.includes(activeArtist));
              return (
                <div
                  key={ev.id}
                  className={`acid-card event-node ${isMatch ? 'is-match' : ''}`}
                  onClick={() => handleCardClick(ev)}
                >
                  <div className="acid-card-top">
                    <span className="acid-date-pill tabular-nums">{ev.date}</span>
                    <span className="acid-code tabular-nums">
                      [{pad2(ev.id)}/{metrics.totalShows}]
                      {ev.kind === 'fest' ? ' ★FEST' : ''}
                    </span>
                  </div>
                  <div className="acid-artist">{ev.artist}</div>
                  <div className="acid-event event-subtitle">{ev.event}</div>
                  <div className="acid-venue">@ {ev.venue}</div>
                </div>
              );
            })}
          </div>

          <footer className="acid-footer">
            <span>{archive.acidFooter}</span>
            <BarcodeSvg color="#b8ff00" height={24} />
          </footer>
        </article>
      )}
    </div>
  );
};
