import { useId, useState, type ReactNode } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from 'recharts'
import { formatMoney, formatPct } from '../lib/currency'
import { SERIES, type SeriesKey } from '../lib/meta'
import { useUI } from '../lib/ui'
import { cx } from './ui'

export function useSeriesColor() {
  const dark = useUI((s) => s.isDark)
  return (k: SeriesKey) => (dark ? SERIES[k].dark : SERIES[k].light)
}

function useChrome() {
  const dark = useUI((s) => s.isDark)
  return {
    grid: dark ? '#1d2232' : '#eceef3',
    axis: dark ? '#6f788d' : '#9198a9',
    cursor: dark ? 'rgba(160,172,200,0.08)' : 'rgba(16,22,40,0.04)',
    surface: dark ? '#0f121b' : '#ffffff',
  }
}

const compactFmt = (currency: string) => (v: number) => formatMoney(v, currency, { compact: true, decimals: 0 })

interface TipRow {
  label: string
  value: number
  color: string
}

function TipCard({ title, rows, currency, footer }: { title: ReactNode; rows: TipRow[]; currency: string; footer?: ReactNode }) {
  const privacy = useUI((s) => s.privacy)
  return (
    <div className="rounded-2xl border border-line bg-surface/95 backdrop-blur-md px-3.5 py-3 shadow-[var(--shadow-pop)] text-[12.5px] min-w-[11rem]">
      <div className="font-display font-semibold text-[13.5px] text-ink mb-1.5">{title}</div>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-ink-2">
            <span className="size-2 rounded-full ring-2 ring-surface" style={{ background: r.color, boxShadow: `0 0 0 3px ${r.color}26` }} />
            {r.label}
          </span>
          <span className={cx('font-semibold text-ink tnum', privacy && 'blurred')}>{formatMoney(r.value, currency)}</span>
        </div>
      ))}
      {footer && <div className="mt-1.5 pt-1.5 border-t border-line text-ink-2">{footer}</div>}
    </div>
  )
}

/* ---------------- Courbe d'évolution ---------------- */

export function TrendArea({
  data,
  dataKey,
  currency,
  color = 'blue',
  height = 220,
  label = 'Valeur',
  labelKey = 'label',
  white,
  showAxis = true,
  glow,
}: {
  data: Record<string, number | string>[]
  dataKey: string
  currency: string
  color?: SeriesKey
  height?: number
  label?: string
  labelKey?: string
  white?: boolean
  showAxis?: boolean
  /** Couleur du dégradé sous la courbe (mode blanc) */
  glow?: string
}) {
  const id = useId().replace(/:/g, '')
  const col = useSeriesColor()
  const chrome = useChrome()
  const stroke = white ? '#ffffff' : col(color)
  const fillColor = white ? (glow ?? '#c4b5fd') : stroke
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: showAxis ? 0 : 8, bottom: 0 }}>
        <defs>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={fillColor} stopOpacity={white ? 0.42 : 0.24} />
            <stop offset="100%" stopColor={fillColor} stopOpacity={0} />
          </linearGradient>
        </defs>
        {showAxis && <CartesianGrid vertical={false} stroke={white ? 'rgba(255,255,255,0.09)' : chrome.grid} strokeDasharray="3 5" />}
        {showAxis && (
          <XAxis
            dataKey={labelKey}
            tickLine={false}
            axisLine={false}
            tick={{ fill: white ? 'rgba(255,255,255,0.6)' : chrome.axis, fontSize: 11.5 }}
            interval="preserveStartEnd"
            minTickGap={16}
          />
        )}
        {showAxis && (
          <YAxis
            tickLine={false}
            axisLine={false}
            width={62}
            tick={{ fill: white ? 'rgba(255,255,255,0.6)' : chrome.axis, fontSize: 11.5 }}
            tickFormatter={compactFmt(currency)}
            domain={['auto', 'auto']}
          />
        )}
        <Tooltip
          cursor={{ stroke: white ? 'rgba(255,255,255,0.4)' : chrome.axis, strokeWidth: 1, strokeDasharray: '3 3' }}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <TipCard
                title={String(payload[0].payload[labelKey])}
                currency={currency}
                rows={[{ label, value: Number(payload[0].value), color: col(color) }]}
              />
            ) : null
          }
        />
        <Area
          type="monotone"
          dataKey={dataKey}
          stroke={stroke}
          strokeWidth={2.5}
          fill={`url(#g${id})`}
          activeDot={{ r: 5.5, strokeWidth: 3, stroke: white ? 'rgba(255,255,255,0.35)' : chrome.surface, fill: stroke }}
          dot={false}
          isAnimationActive
          animationDuration={900}
          animationEasing="ease-out"
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

/* ---------------- Barres groupées ---------------- */

export interface BarSeries {
  key: string
  label: string
  color: SeriesKey
}

export function GroupedBars({
  data,
  series,
  currency,
  height = 240,
  labelKey = 'label',
  stacked,
  footer,
}: {
  data: Record<string, number | string>[]
  series: BarSeries[]
  currency: string
  height?: number
  labelKey?: string
  stacked?: boolean
  footer?: (row: Record<string, number | string>) => ReactNode
}) {
  const col = useSeriesColor()
  const chrome = useChrome()
  return (
    <div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mb-3">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-2">
            <span className="size-2.5 rounded-[4px]" style={{ background: col(s.color) }} />
            {s.label}
          </span>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barGap={3} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke={chrome.grid} strokeDasharray="3 5" />
          <XAxis dataKey={labelKey} tickLine={false} axisLine={false} tick={{ fill: chrome.axis, fontSize: 11.5 }} interval="preserveStartEnd" minTickGap={8} />
          <YAxis tickLine={false} axisLine={false} width={62} tick={{ fill: chrome.axis, fontSize: 11.5 }} tickFormatter={compactFmt(currency)} />
          <ReferenceLine y={0} stroke={chrome.axis} strokeOpacity={0.5} />
          <Tooltip
            cursor={{ fill: chrome.cursor }}
            content={({ active, payload }) =>
              active && payload?.length ? (
                <TipCard
                  title={String(payload[0].payload[labelKey])}
                  currency={currency}
                  rows={series.map((s) => ({ label: s.label, value: Number(payload[0].payload[s.key] ?? 0), color: col(s.color) }))}
                  footer={footer?.(payload[0].payload)}
                />
              ) : null
            }
          />
          {series.map((s, i) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              stackId={stacked ? 'a' : undefined}
              fill={col(s.color)}
              radius={stacked ? (i === series.length - 1 ? [6, 6, 0, 0] : [0, 0, 0, 0]) : [6, 6, 2, 2]}
              maxBarSize={stacked ? 34 : 22}
              stroke={stacked ? chrome.surface : undefined}
              strokeWidth={stacked ? 1 : 0}
              animationDuration={600}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/* ---------------- Courbes multiples ---------------- */

export function SeriesLines({
  data,
  series,
  currency,
  height = 260,
  labelKey = 'label',
  footer,
}: {
  data: Record<string, number | string>[]
  series: BarSeries[]
  currency: string
  height?: number
  labelKey?: string
  footer?: (row: Record<string, number | string>) => ReactNode
}) {
  const col = useSeriesColor()
  const chrome = useChrome()
  const gid = useId().replace(/:/g, '')
  return (
    <div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mb-3">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-2">
            <span className="h-[3px] w-3.5 rounded-full" style={{ background: col(s.color) }} />
            {s.label}
          </span>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`${gid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={col(s.color)} stopOpacity={0.18} />
                <stop offset="100%" stopColor={col(s.color)} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} stroke={chrome.grid} strokeDasharray="3 5" />
          <XAxis dataKey={labelKey} tickLine={false} axisLine={false} tick={{ fill: chrome.axis, fontSize: 11.5 }} interval="preserveStartEnd" minTickGap={8} padding={{ left: 8, right: 8 }} />
          <YAxis tickLine={false} axisLine={false} width={62} tick={{ fill: chrome.axis, fontSize: 11.5 }} tickFormatter={compactFmt(currency)} />
          <Tooltip
            cursor={{ stroke: chrome.axis, strokeDasharray: '3 3' }}
            content={({ active, payload }) =>
              active && payload?.length ? (
                <TipCard
                  title={String(payload[0].payload[labelKey])}
                  currency={currency}
                  rows={series.map((s) => ({ label: s.label, value: Number(payload[0].payload[s.key] ?? 0), color: col(s.color) }))}
                  footer={footer?.(payload[0].payload)}
                />
              ) : null
            }
          />
          {series.map((s) => (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={col(s.color)}
              strokeWidth={2.25}
              fill={`url(#${gid}-${s.key})`}
              dot={false}
              activeDot={{ r: 5.5, stroke: chrome.surface, strokeWidth: 2.5 }}
              animationDuration={900}
              animationEasing="ease-out"
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

/* ---------------- Ligne simple ---------------- */

export function SimpleLine({
  data,
  dataKey,
  currency,
  color = 'blue',
  height = 200,
  labelKey = 'label',
  label = 'Solde',
}: {
  data: Record<string, number | string>[]
  dataKey: string
  currency: string
  color?: SeriesKey
  height?: number
  labelKey?: string
  label?: string
}) {
  const col = useSeriesColor()
  const chrome = useChrome()
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={chrome.grid} strokeDasharray="3 5" />
        <XAxis dataKey={labelKey} tickLine={false} axisLine={false} tick={{ fill: chrome.axis, fontSize: 11.5 }} interval="preserveStartEnd" minTickGap={12} />
        <YAxis tickLine={false} axisLine={false} width={62} tick={{ fill: chrome.axis, fontSize: 11.5 }} tickFormatter={compactFmt(currency)} domain={['auto', 'auto']} />
        <Tooltip
          cursor={{ stroke: chrome.axis, strokeDasharray: '3 3' }}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <TipCard title={String(payload[0].payload[labelKey])} currency={currency} rows={[{ label, value: Number(payload[0].value), color: col(color) }]} />
            ) : null
          }
        />
        <Line type="monotone" dataKey={dataKey} stroke={col(color)} strokeWidth={2.25} dot={{ r: 3, strokeWidth: 0, fill: col(color) }} activeDot={{ r: 5, stroke: chrome.surface, strokeWidth: 2 }} />
      </LineChart>
    </ResponsiveContainer>
  )
}

/* ---------------- Donut ---------------- */

export interface DonutSlice {
  key: string
  label: string
  value: number
  color: string
  sub?: ReactNode
  onClick?: () => void
}

export function Donut({ slices, currency, centerLabel, centerValue, size = 190 }: { slices: DonutSlice[]; currency: string; centerLabel?: string; centerValue?: number; size?: number }) {
  const chrome = useChrome()
  const privacy = useUI((s) => s.privacy)
  const [hover, setHover] = useState<string | null>(null)
  const positive = slices.filter((s) => s.value > 0)
  const total = positive.reduce((s, x) => s + x.value, 0)
  if (!positive.length) return <div className="text-sm text-muted text-center py-10">Rien à afficher pour l'instant</div>
  const active = positive.find((s) => s.key === hover)
  return (
    <div className="@container">
      <div className="flex flex-col @md:flex-row items-center gap-5">
        <div className="relative shrink-0" style={{ width: size, height: size }} onMouseLeave={() => setHover(null)}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={positive}
                dataKey="value"
                nameKey="label"
                innerRadius="70%"
                outerRadius="100%"
                paddingAngle={positive.length > 1 ? 2 : 0}
                stroke={chrome.surface}
                strokeWidth={2}
                cornerRadius={6}
                animationDuration={900}
                onMouseEnter={(_, i) => setHover(positive[i]?.key ?? null)}
              >
                {positive.map((s) => (
                  <Cell
                    key={s.key}
                    fill={s.color}
                    onClick={s.onClick}
                    style={{ cursor: s.onClick ? 'pointer' : 'default', outline: 'none', transition: 'opacity .25s', opacity: hover && hover !== s.key ? 0.3 : 1 }}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-7">
            <span className="text-[11.5px] text-muted font-medium truncate max-w-full">{active ? active.label : centerLabel ?? 'Total'}</span>
            <span key={active?.key ?? 'total'} className={cx('font-display text-[19px] font-bold text-ink tnum anim-fade-in leading-tight', privacy && 'blurred')}>
              {formatMoney(active ? active.value : (centerValue ?? total), currency, { compact: true })}
            </span>
            {active && <span className="text-[11px] font-semibold text-muted tnum">{formatPct(active.value / total, false)}</span>}
          </div>
        </div>
        <ul className="w-full space-y-0.5 min-w-0">
          {positive
            .slice()
            .sort((a, b) => b.value - a.value)
            .map((s) => (
              <li
                key={s.key}
                className={cx(
                  'flex items-center gap-2.5 text-[13px] rounded-xl px-2.5 py-2 -mx-2.5 transition-all',
                  hover === s.key ? 'bg-surface-2' : hover ? 'opacity-55' : '',
                  s.onClick && 'cursor-pointer',
                )}
                onMouseEnter={() => setHover(s.key)}
                onMouseLeave={() => setHover(null)}
                onClick={s.onClick}
              >
                <span className="size-2.5 rounded-full shrink-0" style={{ background: s.color, boxShadow: `0 0 0 3px ${s.color}24` }} />
                <span className="text-ink-2 truncate flex-1">{s.label}</span>
                <span className="text-muted tnum text-xs">{formatPct(s.value / total, false)}</span>
                <span className={cx('font-semibold text-ink tnum', privacy && 'blurred')}>{formatMoney(s.value, currency, { compact: true })}</span>
              </li>
            ))}
        </ul>
      </div>
    </div>
  )
}

/* ---------------- Barre segmentée ---------------- */

export function SegmentBar({ parts, className }: { parts: { key: string; value: number; color: string; label: string }[]; className?: string }) {
  const total = parts.reduce((s, p) => s + Math.max(0, p.value), 0)
  return (
    <div className={cx('flex h-2.5 w-full overflow-hidden rounded-full bg-surface-3 gap-[3px]', className)}>
      {total > 0 &&
        parts
          .filter((p) => p.value > 0)
          .map((p) => <div key={p.key} title={p.label} style={{ width: `${(p.value / total) * 100}%`, background: p.color }} className="h-full rounded-full transition-all duration-700 hover:brightness-110" />)}
    </div>
  )
}

export function Sparkline({ values, color = '#ffffff', height = 40 }: { values: number[]; color?: string; height?: number }) {
  const data = values.map((v, i) => ({ i, v }))
  const id = useId().replace(/:/g, '')
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 2 }}>
        <defs>
          <linearGradient id={`s${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <YAxis hide domain={['dataMin', 'dataMax']} />
        <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill={`url(#s${id})`} dot={false} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

/** Mini-courbe légère (SVG pur), pour les listes. */
export function MiniSpark({ values, color, width = 72, height = 26, className }: { values: number[]; color: string; width?: number; height?: number; className?: string }) {
  const id = useId().replace(/:/g, '')
  if (values.length < 2) return <span className={className} style={{ width, height, display: 'inline-block' }} />
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const pts = values.map((v, i) => [(i / (values.length - 1)) * width, height - 3 - ((v - min) / span) * (height - 6)] as const)
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `${line} L${width},${height} L0,${height} Z`
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden>
      <defs>
        <linearGradient id={`m${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.25} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#m${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={2.5} fill={color} />
    </svg>
  )
}
