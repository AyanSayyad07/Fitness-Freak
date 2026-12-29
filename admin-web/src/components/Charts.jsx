import { useState } from 'react'

/**
 * Apple-inspired rounded pill bar chart (supports 1 or 2 series).
 * Built with pure SVG + CSS so no external chart dependencies are required.
 */
export function VerticalBarChart({
  data = [],
  valueFormatter = (v) => String(v),
  primaryLabel = 'Primary',
  secondaryLabel = 'Secondary',
  height = 220,
}) {
  const [hoveredIndex, setHoveredIndex] = useState(null)

  if (!data || data.length === 0) {
    return (
      <div className="ff-chart-empty">
        No chart data available for this period.
      </div>
    )
  }

  const hasSecondary = data.some((d) => d.secondary !== undefined && d.secondary !== null)
  const maxVal = Math.max(
    ...data.flatMap((d) => [Number(d.value) || 0, Number(d.secondary) || 0]),
    1
  )

  const chartItems = data.slice(-10)
  const activeIndex = hoveredIndex !== null && hoveredIndex < chartItems.length
    ? hoveredIndex
    : chartItems.length - 1
  const activeItem = chartItems[activeIndex]

  return (
    <div className="ff-vbar-chart">
      <div className="ff-vbar-legend-row">
        <div className="ff-vbar-legends">
          <span className="ff-vbar-legend">
            <i className="dot primary" />
            {primaryLabel}
          </span>
          {hasSecondary && (
            <span className="ff-vbar-legend">
              <i className="dot secondary" />
              {secondaryLabel}
            </span>
          )}
        </div>

        {activeItem && (
          <div className="ff-vbar-tooltip-pill">
            <span>{activeItem.label}:</span>
            <strong>{valueFormatter(activeItem.value)}</strong>
            {hasSecondary && (
              <>
                <span className="sep">·</span>
                <span className="sec">{valueFormatter(activeItem.secondary)}</span>
              </>
            )}
          </div>
        )}
      </div>

      <div className="ff-vbar-plot" style={{ height: `${height}px` }}>
        <div className="ff-vbar-grid" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>

        <div className="ff-vbar-columns">
          {chartItems.map((item, idx) => {
            const primaryPct = Math.max(
              ((Number(item.value) || 0) / maxVal) * 100,
              Number(item.value) > 0 ? 8 : 3
            )
            const secondaryPct = hasSecondary
              ? Math.max(
                  ((Number(item.secondary) || 0) / maxVal) * 100,
                  Number(item.secondary) > 0 ? 8 : 3
                )
              : 0

            return (
              <button
                type="button"
                key={item.label}
                className={`ff-vbar-col ${activeIndex === idx ? 'is-active' : ''}`}
                onMouseEnter={() => setHoveredIndex(idx)}
                onFocus={() => setHoveredIndex(idx)}
                onClick={() => setHoveredIndex(idx)}
              >
                <div className="ff-vbar-bars">
                  {hasSecondary && (
                    <span
                      className="ff-vbar-pill is-secondary"
                      style={{ height: `${secondaryPct}%` }}
                    />
                  )}
                  <span
                    className="ff-vbar-pill is-primary"
                    style={{ height: `${primaryPct}%` }}
                  />
                </div>
                <span className="ff-vbar-label" title={item.label}>
                  {item.shortLabel || item.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/**
 * Multi-segment SVG Donut / Concentric breakdown chart inspired by the
 * Product Statistic card in the visual reference.
 */
export function RadialBreakdownChart({
  segments = [],
  centerLabel = 'Total',
  centerValue = 0,
  valueFormatter = (v) => String(v),
}) {
  const total = segments.reduce((acc, s) => acc + (Number(s.value) || 0), 0)
  const radius = 58
  const circumference = 2 * Math.PI * radius

  let runningOffset = 0

  return (
    <div className="ff-radial-wrap">
      <div className="ff-radial-ring">
        <svg viewBox="0 0 152 152" className="ff-radial-svg" aria-hidden="true">
          <circle
            cx="76"
            cy="76"
            r={radius}
            fill="none"
            stroke="#eef1f7"
            strokeWidth="14"
          />
          {total > 0 &&
            segments.map((segment) => {
              const val = Math.max(0, Number(segment.value) || 0)
              if (val === 0) return null
              const dash = (val / total) * circumference
              const gap = circumference - dash
              const offset = -runningOffset
              runningOffset += dash

              return (
                <circle
                  key={segment.label}
                  cx="76"
                  cy="76"
                  r={radius}
                  fill="none"
                  stroke={segment.color}
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray={`${Math.max(dash - 4, 2)} ${gap + 4}`}
                  strokeDashoffset={offset}
                  transform="rotate(-90 76 76)"
                />
              )
            })}
        </svg>

        <div className="ff-radial-center">
          <strong>{centerValue}</strong>
          <span>{centerLabel}</span>
        </div>
      </div>

      <div className="ff-radial-legend">
        {segments.map((segment) => {
          const val = Number(segment.value) || 0
          const pct = total > 0 ? Math.round((val / total) * 100) : 0
          return (
            <div className="ff-radial-row" key={segment.label}>
              <div className="ff-radial-row-left">
                <span
                  className="ff-radial-swatch"
                  style={{ background: segment.color }}
                />
                <span>{segment.label}</span>
              </div>
              <div className="ff-radial-row-right">
                <strong>{valueFormatter(val)}</strong>
                <small>{pct}%</small>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Clean proportional horizontal bars for reports & revenue breakdowns.
 */
export function HorizontalBarList({
  data,
  valueFormatter = (v) => String(v),
  emptyText = 'No data available for this period.',
}) {
  const entries = Object.entries(data || {})
  const maxValue = Math.max(...entries.map(([, value]) => Number(value) || 0), 1)

  if (entries.length === 0) {
    return <div className="ff-chart-empty">{emptyText}</div>
  }

  return (
    <div className="ff-hbar-list">
      {entries.map(([label, rawValue]) => {
        const numericValue = Number(rawValue) || 0
        const percentage = Math.max(
          (Math.max(numericValue, 0) / maxValue) * 100,
          numericValue > 0 ? 3 : 0
        )

        return (
          <div className="ff-hbar-row" key={label}>
            <div className="ff-hbar-meta">
              <span>{label.replaceAll('_', ' ')}</span>
              <strong>{valueFormatter(numericValue)}</strong>
            </div>
            <div className="ff-hbar-track">
              <div className="ff-hbar-fill" style={{ width: `${percentage}%` }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}
