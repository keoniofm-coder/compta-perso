import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, ArrowUpRight, Check, ChevronLeft, ChevronRight, Info, X, type LucideIcon } from 'lucide-react'
import { formatMoney, formatPct } from '../lib/currency'
import { addMonths, currentMonth, monthLabel } from '../lib/dates'
import { useUI } from '../lib/ui'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/* ---------------- Couleur de la page ---------------- */

/** Couleur de l'onglet affiché (donnée par la navigation) : en-têtes, halos… */
export const ToneContext = createContext('#6a4ff6')
export const useTone = () => useContext(ToneContext)

const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Nombre qui « roule » jusqu'à sa nouvelle valeur. */
export function useCountUp(value: number, enabled = true, duration = 750) {
  const [shown, setShown] = useState(enabled ? 0 : value)
  const current = useRef(enabled ? 0 : value)
  useEffect(() => {
    if (!enabled || reducedMotion() || !Number.isFinite(value)) {
      current.current = value
      setShown(value)
      return
    }
    const from = current.current
    if (from === value) return
    const t0 = performance.now()
    let raf = 0
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / duration)
      const e = 1 - Math.pow(1 - p, 4)
      const x = p >= 1 ? value : from + (value - from) * e
      current.current = x
      setShown(x)
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value, enabled, duration])
  return enabled ? shown : value
}

/* ---------------- Boutons ---------------- */

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft'
type BtnSize = 'sm' | 'md' | 'lg'

const btnBase =
  'inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-200 select-none disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.97] whitespace-nowrap'
const btnVariants: Record<BtnVariant, string> = {
  primary:
    'bg-brand text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_22px_-10px_var(--brand)] hover:brightness-110 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_12px_28px_-10px_var(--brand)] dark:text-[#0d0a24]',
  secondary: 'bg-surface border border-line-strong text-ink hover:bg-surface-2 hover:border-ink/20 shadow-[0_1px_2px_rgba(16,22,40,0.05)]',
  ghost: 'text-ink-2 hover:bg-surface-3 hover:text-ink',
  danger: 'bg-rose-600 text-white hover:bg-rose-500 shadow-[0_8px_22px_-12px_rgba(225,29,72,0.8)]',
  soft: 'bg-brand-soft text-brand-ink hover:bg-brand/15',
}
const btnSizes: Record<BtnSize, string> = {
  sm: 'h-8 px-3 text-[13px]',
  md: 'h-10 px-4 text-[14px]',
  lg: 'h-12 px-5 text-[15px] rounded-2xl',
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: BtnSize; icon?: LucideIcon }) {
  return (
    <button type="button" className={cx(btnBase, btnVariants[variant], btnSizes[size], className)} {...rest}>
      {Icon && <Icon className={size === 'sm' ? 'size-3.5' : 'size-4'} strokeWidth={2.3} />}
      {children}
    </button>
  )
}

export function IconButton({
  icon: Icon,
  label,
  className,
  size = 'md',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string; size?: 'sm' | 'md' }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex items-center justify-center rounded-xl text-ink-2 hover:text-ink hover:bg-surface-3 active:scale-95 transition-all focus-visible:outline-2 focus-visible:outline-brand',
        size === 'sm' ? 'size-8' : 'size-10',
        className,
      )}
      {...rest}
    >
      <Icon className={size === 'sm' ? 'size-4' : 'size-[18px]'} strokeWidth={2} />
    </button>
  )
}

/* ---------------- Cartes & mise en page ---------------- */

export function Card({ className, children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  return (
    <div
      className={cx('card', onClick && 'cursor-pointer card-hover', className)}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => (e.key === 'Enter' || e.key === ' ') && onClick() : undefined}
    >
      {children}
    </div>
  )
}

export function CardHeader({ title, subtitle, action, icon: Icon }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="flex items-start justify-between gap-3 mb-4">
      <div className="min-w-0">
        <h3 className="font-semibold text-[16.5px] leading-tight text-ink flex items-center gap-2">
          {Icon && <Icon className="size-4 text-muted" />}
          {title}
        </h3>
        {subtitle && <p className="text-[12.5px] text-muted mt-1">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0 flex items-center gap-1 -mt-1">{action}</div>}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  const tone = useTone()
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6 lg:mb-7">
      <div className="min-w-0">
        {eyebrow && (
          <div className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-ink-2 mb-2.5 rounded-full border border-line bg-surface px-2.5 py-1 shadow-[0_1px_2px_rgba(16,22,40,0.04)]">
            <span className="size-2 rounded-full" style={{ background: tone, boxShadow: `0 0 0 3px ${tone}26` }} />
            {eyebrow}
          </div>
        )}
        <h1 className="text-[28px] sm:text-[34px] font-bold leading-[1.06] text-ink">{title}</h1>
        {subtitle && <p className="text-[14px] text-ink-2 mt-2 max-w-2xl leading-relaxed">{subtitle}</p>}
      </div>
      {actions && (
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none -mx-4 px-4 pb-1 -mb-1 sm:mx-0 sm:px-0 sm:pb-0 sm:mb-0 sm:flex-wrap sm:overflow-visible [&>*]:shrink-0">
          {actions}
        </div>
      )}
    </div>
  )
}

export function IconChip({ icon: Icon, color, size = 'md', className }: { icon: LucideIcon; color: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const s = size === 'sm' ? 'size-8 rounded-[10px]' : size === 'lg' ? 'size-12 rounded-2xl' : 'size-10 rounded-xl'
  const i = size === 'sm' ? 'size-4' : size === 'lg' ? 'size-6' : 'size-5'
  return (
    <span
      className={cx('inline-flex items-center justify-center shrink-0', s, className)}
      style={{ background: `linear-gradient(160deg, ${color}2b, ${color}14)`, color, boxShadow: `inset 0 0 0 1px ${color}1f` }}
    >
      <Icon className={i} strokeWidth={2.1} />
    </span>
  )
}

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'pos' | 'neg' | 'warn' | 'brand' | 'info'; className?: string }) {
  const tones = {
    neutral: 'bg-surface-3 text-ink-2',
    pos: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
    neg: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
    warn: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    brand: 'bg-brand-soft text-brand-ink',
    info: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
  }
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap', tones[tone], className)}>{children}</span>
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: ReactNode; action?: ReactNode }) {
  const tone = useTone()
  return (
    <div className="flex flex-col items-center text-center py-10 px-6">
      <div className="relative mb-5">
        <div className="absolute inset-0 rounded-3xl blur-xl opacity-50" style={{ background: tone }} />
        <div className="relative size-16 rounded-3xl text-white flex items-center justify-center" style={{ background: `linear-gradient(150deg, ${tone}, color-mix(in srgb, ${tone} 60%, #0d1120))` }}>
          <Icon className="size-7" />
        </div>
      </div>
      <h3 className="font-semibold text-lg text-ink">{title}</h3>
      {text && <p className="text-sm text-ink-2 mt-1.5 max-w-sm leading-relaxed">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Progress({ value, color = 'var(--brand)', className }: { value: number; color?: string; className?: string }) {
  const v = Math.max(0, Math.min(1, value))
  const [w, setW] = useState(0)
  useEffect(() => {
    const r = requestAnimationFrame(() => setW(v))
    return () => cancelAnimationFrame(r)
  }, [v])
  return (
    <div className={cx('h-2 rounded-full bg-surface-3 overflow-hidden', className)}>
      <div className="h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${w * 100}%`, background: color }} />
    </div>
  )
}

/* ---------------- Montants ---------------- */

export function Money({
  value,
  currency,
  sign,
  colored,
  compact,
  className,
  decimals,
  animate,
}: {
  value: number
  currency: string
  sign?: boolean
  colored?: boolean
  compact?: boolean
  className?: string
  decimals?: number
  /** Fait rouler le chiffre jusqu'à sa valeur */
  animate?: boolean
}) {
  const privacy = useUI((s) => s.privacy)
  const shown = useCountUp(value, !!animate)
  const tone = colored ? (value > 0.004 ? 'text-pos' : value < -0.004 ? 'text-neg' : 'text-ink-2') : ''
  return (
    <span className={cx('tnum whitespace-nowrap', tone, privacy && 'blurred', className)}>{formatMoney(shown, currency, { sign, compact, decimals })}</span>
  )
}

export function Delta({ value, className }: { value: number; className?: string }) {
  if (!Number.isFinite(value) || Math.abs(value) < 0.0005) return <Badge className={className}>0 %</Badge>
  return (
    <Badge tone={value > 0 ? 'pos' : 'neg'} className={className}>
      {value > 0 ? '▲' : '▼'} {formatPct(Math.abs(value), false)}
    </Badge>
  )
}

export function Stat({
  label,
  value,
  currency,
  icon,
  color,
  sub,
  colored,
  className,
  onClick,
}: {
  label: string
  value: number
  currency: string
  icon: LucideIcon
  color: string
  sub?: ReactNode
  colored?: boolean
  className?: string
  onClick?: () => void
}) {
  return (
    <Card className={cx('group relative overflow-hidden p-4 sm:p-5', className)} onClick={onClick}>
      <div
        className="absolute -right-10 -top-10 size-28 rounded-full opacity-[0.13] blur-2xl transition-opacity duration-300 group-hover:opacity-25 pointer-events-none"
        style={{ background: color }}
      />
      <div className="relative flex items-center justify-between gap-2 mb-3">
        <span className="text-[13px] font-medium text-ink-2 leading-tight">{label}</span>
        <span className="relative">
          <IconChip icon={icon} color={color} size="sm" className={cx(onClick && 'transition-opacity duration-200 group-hover:opacity-0')} />
          {onClick && (
            <span className="absolute inset-0 inline-flex items-center justify-center rounded-[10px] bg-surface-3 text-ink opacity-0 transition-opacity duration-200 group-hover:opacity-100">
              <ArrowUpRight className="size-4" />
            </span>
          )}
        </span>
      </div>
      <div className="relative num-display text-[22px] sm:text-[27px] leading-none text-ink">
        <Money value={value} currency={currency} colored={colored} animate />
      </div>
      {sub && <div className="relative mt-2 text-[12.5px] text-muted flex items-center gap-1.5 flex-wrap">{sub}</div>}
    </Card>
  )
}

/* ---------------- Cartes « aurore » ---------------- */

export const HERO_TONES = {
  violet: ['#7c5cff', '#22d3ee', '#f472b6'],
  blue: ['#3b82f6', '#22d3ee', '#a78bfa'],
  sky: ['#0ea5e9', '#34d399', '#6366f1'],
  pink: ['#ec4899', '#8b5cf6', '#f59e0b'],
  green: ['#10b981', '#22d3ee', '#a3e635'],
  amber: ['#f59e0b', '#f43f5e', '#8b5cf6'],
  rose: ['#f43f5e', '#f59e0b', '#a855f7'],
  teal: ['#14b8a6', '#6366f1', '#22d3ee'],
} as const
export type HeroTone = keyof typeof HERO_TONES

export function heroStyle(tone: HeroTone | string): CSSProperties {
  const [a1, a2, a3] = tone in HERO_TONES ? HERO_TONES[tone as HeroTone] : [tone, '#22d3ee', '#f472b6']
  return { ['--a1' as string]: a1, ['--a2' as string]: a2, ['--a3' as string]: a3 }
}

export function Hero({ tone = 'violet', className, children }: { tone?: HeroTone | string; className?: string; children: ReactNode }) {
  return (
    <div className={cx('hero p-5 sm:p-7', className)} style={heroStyle(tone)}>
      {children}
    </div>
  )
}

/** Petite tuile vitrée posée sur une carte aurore */
export function HeroTile({ label, children, className, onClick }: { label: ReactNode; children: ReactNode; className?: string; onClick?: () => void }) {
  const Comp = onClick ? 'button' : 'div'
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cx('hero-glass rounded-2xl px-3.5 py-2.5 text-left min-w-0', onClick && 'hover:bg-white/12 transition-colors', className)}
    >
      <div className="text-[11.5px] hero-muted truncate">{label}</div>
      <div className="text-[15px] font-semibold tnum truncate mt-0.5">{children}</div>
    </Comp>
  )
}

export function HeroButton({
  icon: Icon,
  children,
  onClick,
  glass,
  className,
}: {
  icon?: LucideIcon
  children: ReactNode
  onClick?: () => void
  glass?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold text-sm h-11 px-5 transition-all active:scale-[0.97]',
        glass ? 'hero-glass text-white hover:bg-white/15' : 'bg-white text-[#0d1120] shadow-[0_10px_30px_-12px_rgba(0,0,0,0.6)] hover:bg-white/90',
        className,
      )}
    >
      {Icon && <Icon className="size-4" strokeWidth={2.3} />}
      {children}
    </button>
  )
}

/** Pastille de variation sur fond aurore */
export function HeroDelta({ value, children }: { value: number; children?: ReactNode }) {
  const up = value >= 0
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold text-[12.5px]', up ? 'bg-emerald-400/20 text-emerald-200' : 'bg-rose-400/20 text-rose-200')}>
        {up ? '▲' : '▼'} {formatPct(Math.abs(value), false)}
      </span>
      {children && <span className="hero-muted">{children}</span>}
    </span>
  )
}

/* ---------------- Formulaires ---------------- */

export function Field({ label, hint, children, className, error }: { label?: ReactNode; hint?: ReactNode; children: ReactNode; className?: string; error?: string }) {
  return (
    <label className={cx('block', className)}>
      {label && <span className="block text-[13px] font-semibold text-ink-2 mb-1.5">{label}</span>}
      {children}
      {error ? <span className="block text-xs text-neg mt-1.5">{error}</span> : hint && <span className="block text-xs text-muted mt-1.5 leading-relaxed">{hint}</span>}
    </label>
  )
}

const inputCls =
  'w-full h-11 rounded-xl bg-surface-2 border border-line-strong px-3.5 text-[15px] text-ink placeholder:text-muted outline-none transition-all hover:border-ink/20 focus:bg-surface focus:border-brand focus:ring-4 focus:ring-brand/15'

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(inputCls, className)} {...rest} />
}

export function TextArea({ className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(inputCls, 'h-auto min-h-20 py-2.5 resize-y', className)} {...rest} />
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select className={cx(inputCls, 'appearance-none pr-9 cursor-pointer', className)} {...rest}>
        {children}
      </select>
      <ChevronRight className="size-4 rotate-90 text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
    </div>
  )
}

export function AmountInput({
  value,
  onChange,
  currency,
  big,
  autoFocus,
  placeholder = '0',
  className,
}: {
  value: string
  onChange: (v: string) => void
  currency?: string
  big?: boolean
  autoFocus?: boolean
  placeholder?: string
  className?: string
}) {
  return (
    <div className={cx('relative', className)}>
      <input
        inputMode="decimal"
        autoFocus={autoFocus}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.replace(/[^0-9.,\-\s]/g, ''))}
        className={cx(inputCls, 'tnum pr-16', big && 'h-16 text-[32px] num-display rounded-2xl')}
      />
      {currency && <span className={cx('absolute right-3.5 top-1/2 -translate-y-1/2 font-semibold text-muted', big ? 'text-lg' : 'text-sm')}>{currency}</span>}
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  size = 'md',
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: ReactNode; icon?: LucideIcon; activeClass?: string }[]
  className?: string
  size?: 'sm' | 'md'
}) {
  // Pastille qui glisse sous l'option choisie
  const ref = useRef<HTMLDivElement>(null)
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)
  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    const place = () => {
      const el = root.querySelector<HTMLElement>('[aria-selected="true"]')
      setPill(el ? { left: el.offsetLeft, width: el.offsetWidth } : null)
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(root)
    return () => ro.disconnect()
  }, [value, options.length])
  return (
    <div ref={ref} className={cx('relative inline-flex p-1 rounded-xl bg-surface-3 gap-1', className)} role="tablist">
      {pill && (
        <span
          aria-hidden
          className="absolute top-1 bottom-1 rounded-[9px] bg-surface shadow-[0_1px_2px_rgba(16,22,40,0.08),0_4px_12px_-6px_rgba(16,22,40,0.2)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ left: pill.left, width: pill.width }}
        />
      )}
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cx(
              'relative z-[1] flex-1 inline-flex items-center justify-center gap-1.5 rounded-[9px] font-semibold transition-colors whitespace-nowrap',
              size === 'sm' ? 'h-7 px-2.5 text-[12.5px]' : 'h-9 px-3 text-[13.5px]',
              active ? cx('text-ink', o.activeClass, !pill && 'bg-surface shadow-sm') : 'text-muted hover:text-ink',
            )}
          >
            {o.icon && <o.icon className="size-4" />}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode }) {
  const id = useId()
  return (
    <div className="flex items-start justify-between gap-4 py-1">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-sm font-semibold text-ink">{label}</span>
        {hint && <span className="block text-xs text-muted mt-0.5 leading-relaxed">{hint}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx('relative shrink-0 w-11 h-[26px] rounded-full transition-colors duration-300 mt-0.5', checked ? 'bg-brand' : 'bg-surface-3 border border-line-strong')}
      >
        <span
          className={cx(
            'absolute top-[3px] size-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.25)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
            checked ? 'left-[21px]' : 'left-[3px]',
          )}
        />
      </button>
    </div>
  )
}

export function MonthPicker({ value, onChange, className }: { value: string; onChange: (m: string) => void; className?: string }) {
  const isCurrent = value === currentMonth()
  return (
    <div className={cx('inline-flex items-center gap-1 rounded-2xl bg-surface border border-line-strong p-1 shadow-[0_1px_2px_rgba(16,22,40,0.05)]', className)}>
      <IconButton icon={ChevronLeft} label="Mois précédent" size="sm" onClick={() => onChange(addMonths(value, -1))} />
      <button
        type="button"
        onClick={() => onChange(currentMonth())}
        className="min-w-[9.5rem] text-center font-display text-[15px] font-semibold text-ink px-2 leading-tight"
        title="Revenir au mois en cours"
      >
        <span key={value} className="inline-block anim-fade-in">{monthLabel(value)}</span>
        {!isCurrent && <span className="block font-sans text-[10.5px] font-semibold text-brand-ink">revenir à ce mois-ci</span>}
      </button>
      <IconButton icon={ChevronRight} label="Mois suivant" size="sm" onClick={() => onChange(addMonths(value, 1))} />
    </div>
  )
}

/* ---------------- Fenêtres ---------------- */

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer,
  size = 'md',
  icon,
}: {
  title: ReactNode
  subtitle?: ReactNode
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  icon?: ReactNode
}) {
  const sheet = useRef<HTMLDivElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  const [closing, setClosing] = useState(false)
  const [entered, setEntered] = useState(false)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  // Fermeture animée (fond, croix, Échap, glisser vers le bas)
  const requestClose = () => {
    if (closing) return
    if (reducedMotion()) return closeRef.current()
    setClosing(true)
    setTimeout(() => closeRef.current(), 190)
  }
  const requestRef = useRef(requestClose)
  requestRef.current = requestClose

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && requestRef.current()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [])

  // Sur mobile : on attrape la poignée / l'en-tête et on tire vers le bas pour fermer
  const drag = useRef<{ y: number; t: number; dy: number } | null>(null)
  const onPointerDown = (e: React.PointerEvent) => {
    if (window.innerWidth >= 640 || (e.target as HTMLElement).closest('button')) return
    drag.current = { y: e.clientY, t: performance.now(), dy: 0 }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    if (sheet.current) sheet.current.style.transition = 'none'
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current || !sheet.current) return
    const dy = Math.max(0, e.clientY - drag.current.y)
    drag.current.dy = dy
    sheet.current.style.transform = `translateY(${dy}px)`
    if (backdrop.current) backdrop.current.style.opacity = String(Math.max(0.2, 1 - dy / 500))
  }
  const onPointerUp = () => {
    const d = drag.current
    drag.current = null
    if (!d || !sheet.current) return
    const speed = d.dy / Math.max(1, performance.now() - d.t)
    sheet.current.style.transition = 'transform 0.3s cubic-bezier(0.22,1,0.36,1)'
    if (d.dy > 110 || (speed > 0.6 && d.dy > 30)) {
      sheet.current.style.transform = 'translateY(105%)'
      if (backdrop.current) backdrop.current.style.opacity = '0'
      setTimeout(() => closeRef.current(), 220)
    } else {
      sheet.current.style.transform = ''
      if (backdrop.current) backdrop.current.style.opacity = ''
    }
  }

  const width = size === 'sm' ? 'sm:max-w-md' : size === 'lg' ? 'sm:max-w-3xl' : 'sm:max-w-xl'
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6">
      <div
        ref={backdrop}
        className={cx('absolute inset-0 bg-[#05060c]/55 backdrop-blur-[3px] transition-opacity duration-200', closing ? 'opacity-0' : 'anim-fade-in')}
        onClick={requestClose}
      />
      <div
        ref={sheet}
        role="dialog"
        aria-modal="true"
        onAnimationEnd={(e) => e.target === e.currentTarget && setEntered(true)}
        className={cx(
          'relative w-full bg-surface border border-line flex flex-col max-h-[92dvh] shadow-[var(--shadow-pop)]',
          'rounded-t-[28px] sm:rounded-[28px]',
          closing ? 'transition-all duration-200 ease-in translate-y-8 opacity-0 sm:translate-y-2 sm:scale-[0.98]' : !entered && 'anim-sheet sm:anim-pop',
          width,
        )}
      >
        <div onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} className="touch-none sm:touch-auto">
          <div className="sm:hidden mx-auto mt-2.5 h-1.5 w-11 rounded-full bg-line-strong" />
          <div className="flex items-start gap-3 px-5 sm:px-7 pt-4 sm:pt-6 pb-4">
            {icon}
            <div className="min-w-0 flex-1">
              <h2 className="text-[20px] font-bold leading-tight text-ink">{title}</h2>
              {subtitle && <p className="text-[13px] text-ink-2 mt-1 leading-relaxed">{subtitle}</p>}
            </div>
            <IconButton icon={X} label="Fermer" onClick={requestClose} className="-mr-2 -mt-1 bg-surface-2" />
          </div>
        </div>
        <div className="px-5 sm:px-7 pb-5 overflow-y-auto overscroll-contain flex-1">{children}</div>
        {footer && (
          <div className="px-5 sm:px-7 py-4 border-t border-line flex flex-wrap items-center justify-end gap-2 safe-bottom bg-surface-2/60 rounded-b-[28px]">{footer}</div>
        )}
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmHost() {
  const spec = useUI((s) => s.confirmSpec)
  if (!spec) return null
  return (
    <Modal
      title={spec.title}
      size="sm"
      onClose={() => spec.resolve(false)}
      icon={
        <span className={cx('size-11 rounded-2xl flex items-center justify-center shrink-0', spec.danger ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400' : 'bg-brand-soft text-brand-ink')}>
          <AlertTriangle className="size-5" />
        </span>
      }
      footer={
        <>
          <Button variant="ghost" onClick={() => spec.resolve(false)}>
            Annuler
          </Button>
          <Button variant={spec.danger ? 'danger' : 'primary'} onClick={() => spec.resolve(true)}>
            {spec.confirmLabel ?? 'Confirmer'}
          </Button>
        </>
      }
    >
      {spec.message && <p className="text-sm text-ink-2 leading-relaxed">{spec.message}</p>}
    </Modal>
  )
}

export function ToastHost() {
  const toasts = useUI((s) => s.toasts)
  const dismiss = useUI((s) => s.dismiss)
  return createPortal(
    <div className="fixed z-[60] left-1/2 -translate-x-1/2 bottom-28 lg:bottom-6 flex flex-col items-center gap-2 w-[calc(100%-2rem)] max-w-md pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto anim-pop w-full flex items-center gap-3 rounded-2xl bg-[#0d1120]/95 text-white dark:bg-white/95 dark:text-[#0d1120] backdrop-blur-md px-4 py-3 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.5)] ring-1 ring-white/10 cursor-pointer"
          onClick={() => dismiss(t.id)}
        >
          <span
            className={cx(
              'size-7 rounded-full flex items-center justify-center shrink-0',
              t.tone === 'error' ? 'bg-rose-500' : t.tone === 'info' ? 'bg-sky-500' : 'bg-emerald-500',
            )}
          >
            {t.tone === 'error' ? <X className="size-4 text-white" /> : t.tone === 'info' ? <Info className="size-4 text-white" /> : <Check className="size-4 text-white" strokeWidth={3} />}
          </span>
          <span className="text-sm font-medium leading-snug">{t.message}</span>
        </div>
      ))}
    </div>,
    document.body,
  )
}

export function useMediaQuery(q: string) {
  const [m, setM] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches)
  useEffect(() => {
    const mq = matchMedia(q)
    const fn = () => setM(mq.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [q])
  return m
}
