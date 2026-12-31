import { useMemo, useState, type ReactNode } from 'react'
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarClock,
  CandlestickChart,
  CheckCircle2,
  Hourglass,
  PiggyBank,
  Plus,
  Split,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { Donut, SeriesLines, TrendArea, useSeriesColor } from '../components/charts'
import { AccountIcon, TxRow } from '../components/common'
import { Button, Card, CardHeader, Delta, EmptyState, Hero, HeroDelta, HeroTile, Money, Progress, Stat, cx } from '../components/ui'
import { activeMonths, courantMonths, monthlyFlows, netWorthHistory, occurrences, pendingTotals, useDerived, wealthComposition } from '../lib/calc'
import { formatMoney, formatPct } from '../lib/currency'
import { addMonths, currentMonth, lastDayOf, monthLabel, monthShortYear } from '../lib/dates'
import { ACCOUNT_TYPES, categoryMeta } from '../lib/meta'
import { useSettings } from '../lib/store'
import { navigate, openModal, useUI } from '../lib/ui'

function greeting() {
  const h = new Date().getHours()
  return h < 5 ? 'Bonne nuit' : h < 18 ? 'Salut' : 'Bonsoir'
}

const PERIODS = [
  { v: 6, l: '6 mois' },
  { v: 12, l: '1 an' },
  { v: 24, l: '2 ans' },
]

function TodoCard({ icon: Icon, color, title, text, onClick, action }: { icon: LucideIcon; color: string; title: ReactNode; text: ReactNode; onClick: () => void; action?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group card card-hover flex items-center gap-3 p-3.5 pr-4 text-left min-w-[260px] flex-1 snap-start"
    >
      <span className="relative inline-flex size-11 rounded-2xl items-center justify-center shrink-0" style={{ background: `${color}1c`, color }}>
        <Icon className="size-5" />
        <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-surface live-dot" style={{ background: color, color }} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold text-ink leading-tight">{title}</span>
        <span className="block text-[12.5px] text-ink-2 mt-0.5 truncate">{text}</span>
      </span>
      <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink-2 group-hover:text-ink transition-colors shrink-0">
        {action}
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </button>
  )
}

export function Dashboard() {
  const d = useDerived()
  const settings = useSettings()
  const privacy = useUI((s) => s.privacy)
  const col = useSeriesColor()
  const base = d.base
  const pendingSum = pendingTotals(d)
  const month = currentMonth()
  const [period, setPeriod] = useState(12)

  const history = useMemo(() => netWorthHistory(d, period), [d, period])
  const flows = useMemo(() => monthlyFlows(d, activeMonths(d, 12)), [d])
  const thisFlow = flows[flows.length - 1]
  const occ = useMemo(() => occurrences(d, month), [d, month])
  const pendingOcc = occ.filter((o) => o.status !== 'done')
  const lateOcc = occ.filter((o) => o.status === 'late')

  const nw = d.totals.netWorth
  const prev = history.length > 1 ? history[history.length - 2].netWorth : 0
  const nwDelta = prev ? (nw - prev) / Math.abs(prev) : 0
  const first = history[0]?.netWorth ?? nw
  const periodChange = nw - first

  const courants = d.accounts.filter((s) => s.account.type === 'courant' && !s.account.archived)
  const prevMonth = addMonths(month, -1)
  const unclosed = courants.filter((s) => {
    const [cm] = courantMonths(d, s.account.id, [prevMonth])
    const updatedSince = s.lastCheckpoint && s.lastCheckpoint.date >= lastDayOf(prevMonth)
    return !cm?.checkpoint && !updatedSince && s.account.initialDate <= `${prevMonth}-28`
  })

  const pnl = d.totals.holdingsValue - d.totals.holdingsCost
  const pnlPct = d.totals.holdingsCost ? pnl / d.totals.holdingsCost : 0

  const slices = wealthComposition(d.totals).map((s) => ({ ...s, color: col(s.series) }))

  const recent = d.transactions.slice(-6).reverse()
  const topAccounts = d.accounts.filter((s) => !s.account.archived).sort((a, b) => b.totalBase - a.totalBase).slice(0, 6)
  const name = settings.displayName ?? ''
  const savingRate = thisFlow.income > 0 ? thisFlow.net / thisFlow.income : 0
  const flowMax = Math.max(thisFlow.income, thisFlow.expense, 1)
  const topCats = Object.entries(thisFlow.byCategory)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)

  if (!d.accounts.length) {
    return (
      <div>
        <Card className="p-6">
          <EmptyState
            icon={Wallet}
            title="Aucun compte pour l'instant"
            text="Commence par ajouter tes comptes : courant, épargne, crypto, compte pro…"
            action={
              <Button variant="primary" icon={Plus} onClick={() => openModal({ type: 'account' })}>
                Ajouter un compte
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  const todos: ReactNode[] = []
  if (unclosed.length)
    todos.push(
      <TodoCard
        key="close"
        icon={Wallet}
        color="#0ea5e9"
        title={`Clôturer ${monthLabel(prevMonth).toLowerCase()}`}
        text="Dis ce qu'il te reste sur ton compte courant"
        action="Clôturer"
        onClick={() => openModal({ type: 'checkpoint', accountId: unclosed[0].account.id, month: prevMonth })}
      />,
    )
  if (pendingOcc.length)
    todos.push(
      <TodoCard
        key="fixes"
        icon={CalendarClock}
        color={lateOcc.length ? '#f43f5e' : '#f59e0b'}
        title={`${pendingOcc.length} fixe${pendingOcc.length > 1 ? 's' : ''} à valider`}
        text={lateOcc.length ? `dont ${lateOcc.length} en retard` : `${occ.length - pendingOcc.length}/${occ.length} déjà validées ce mois-ci`}
        action="Voir"
        onClick={() => navigate('/fixes')}
      />,
    )
  if (d.pending.length && (pendingSum.owedToMe > 0 || pendingSum.iOwe > 0))
    todos.push(
      <TodoCard
        key="pending"
        icon={Hourglass}
        color="#f59e0b"
        title={`${d.pending.length} somme${d.pending.length > 1 ? 's' : ''} en attente`}
        text={
          <>
            {pendingSum.owedToMe > 0 && (
              <>
                On te doit <Money value={pendingSum.owedToMe} currency={base} className="font-semibold text-pos" />
              </>
            )}
            {pendingSum.owedToMe > 0 && pendingSum.iOwe > 0 && ' · '}
            {pendingSum.iOwe > 0 && (
              <>
                Tu dois <Money value={pendingSum.iOwe} currency={base} className="font-semibold text-neg" />
              </>
            )}
          </>
        }
        onClick={() => navigate('/mouvements')}
      />,
    )

  return (
    <div className="space-y-5 lg:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-[13px] font-medium text-muted capitalize">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1 className="text-[30px] sm:text-[36px] font-bold leading-[1.05] text-ink mt-1">
            {greeting()}
            {name ? ` ${name}` : ''} <span className="inline-block origin-[70%_70%] animate-[wave_2.2s_ease-in-out_1]">👋</span>
          </h1>
        </div>
        <div className="flex gap-2">
          <Button icon={Split} onClick={() => openModal({ type: 'split' })}>
            Répartir une rentrée
          </Button>
          <Button variant="primary" icon={Plus} className="hidden sm:inline-flex" onClick={() => openModal({ type: 'tx', kind: 'expense' })}>
            Mouvement
          </Button>
        </div>
      </div>

      {todos.length > 0 && <div className="flex gap-3 overflow-x-auto scrollbar-none snap-x -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">{todos}</div>}

      <div className="grid lg:grid-cols-3 gap-5 lg:gap-6">
        {/* Patrimoine net */}
        <Hero tone="violet" className="lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-[13px] font-semibold hero-muted">Patrimoine net</div>
              <div className={cx('num-display text-[44px] sm:text-[58px] leading-none mt-2', privacy && 'blurred')}>
                <Money value={nw} currency={base} decimals={0} animate />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                <HeroDelta value={nwDelta}>vs fin {monthLabel(prevMonth).split(' ')[0].toLowerCase()}</HeroDelta>
                {history.length > 2 && (
                  <span className={cx('text-sm hero-muted tnum', privacy && 'blurred')}>
                    {formatMoney(periodChange, base, { sign: true, decimals: 0 })} sur {PERIODS.find((p) => p.v === period)?.l}
                  </span>
                )}
              </div>
            </div>
            <div className="inline-flex p-1 rounded-xl hero-glass gap-0.5">
              {PERIODS.map((p) => (
                <button
                  key={p.v}
                  type="button"
                  onClick={() => setPeriod(p.v)}
                  className={cx('h-7 px-2.5 rounded-lg text-[12px] font-semibold transition-all', period === p.v ? 'bg-white text-[#0d1120] shadow' : 'text-white/70 hover:text-white')}
                >
                  {p.l}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 -mx-2">
            <TrendArea data={history.map((h) => ({ label: monthShortYear(h.month), value: h.netWorth }))} dataKey="value" currency={base} white height={200} label="Patrimoine net" />
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-3 mt-3">
            <HeroTile label="Comptes" onClick={() => navigate('/comptes')}>
              <Money value={d.totals.accounts} currency={base} compact decimals={0} />
            </HeroTile>
            <HeroTile label="Biens" onClick={() => navigate('/patrimoine')}>
              <Money value={d.totals.assets} currency={base} compact decimals={0} />
            </HeroTile>
            <HeroTile label="Dettes" onClick={() => navigate('/patrimoine')}>
              <Money value={-d.totals.liabilities} currency={base} compact decimals={0} />
            </HeroTile>
          </div>
        </Hero>

        {/* Ce mois-ci */}
        <Card className="p-5 sm:p-6 flex flex-col">
          <CardHeader title={monthLabel(month)} subtitle="Hors virements entre tes comptes" />
          <div className="space-y-4">
            {[
              { l: 'Entrées', v: thisFlow.income, icon: ArrowDownLeft, c: '#10b981' },
              { l: 'Sorties', v: thisFlow.expense, icon: ArrowUpRight, c: '#f43f5e' },
            ].map((x) => (
              <div key={x.l}>
                <div className="flex items-center gap-2.5 mb-2">
                  <span className="size-7 rounded-lg flex items-center justify-center" style={{ background: `${x.c}1c`, color: x.c }}>
                    <x.icon className="size-4" strokeWidth={2.4} />
                  </span>
                  <span className="flex-1 text-sm font-medium text-ink-2">{x.l}</span>
                  <Money value={x.v} currency={base} className="font-semibold text-ink" animate />
                </div>
                <Progress value={x.v / flowMax} color={x.c} className="h-1.5" />
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-2xl bg-surface-2 border border-line p-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-[12.5px] font-medium text-muted">Solde du mois</div>
                <Money value={thisFlow.net} currency={base} sign colored className="num-display text-[26px] leading-none mt-1.5 block" animate />
              </div>
              {thisFlow.income > 0 && (
                <div className="text-right">
                  <div className="text-[12.5px] font-medium text-muted">Taux d'épargne</div>
                  <div className={cx('num-display text-[20px] leading-none mt-1.5', savingRate >= 0.2 ? 'text-pos' : savingRate >= 0 ? 'text-amber-600 dark:text-amber-400' : 'text-neg')}>
                    {formatPct(savingRate, false)}
                  </div>
                </div>
              )}
            </div>
          </div>
          {topCats.length > 0 && (
            <div className="mt-5">
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted mb-2">Plus gros postes</div>
              <div className="space-y-2.5">
                {topCats.map(([k, v]) => {
                  const m = categoryMeta(k)
                  return (
                    <div key={k} className="flex items-center gap-2.5 text-[13px]">
                      <span className="size-6 rounded-md flex items-center justify-center shrink-0" style={{ background: `${m.color}1c`, color: m.color }}>
                        <m.icon className="size-3.5" />
                      </span>
                      <span className="flex-1 min-w-0 truncate text-ink-2">{m.label}</span>
                      <span className="text-[11.5px] text-muted tnum">{formatPct(v / Math.max(1, thisFlow.expense), false)}</span>
                      <Money value={v} currency={base} className="font-semibold text-ink" decimals={0} />
                    </div>
                  )
                })}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => navigate('/fixes')}
            className="group mt-auto pt-5 w-full flex items-center gap-3 text-left"
          >
            <span className={cx('size-10 rounded-xl flex items-center justify-center shrink-0', pendingOcc.length ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400' : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400')}>
              {pendingOcc.length ? <CalendarClock className="size-5" /> : <CheckCircle2 className="size-5" />}
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-ink">{pendingOcc.length ? `${pendingOcc.length} échéance${pendingOcc.length > 1 ? 's' : ''} à valider` : 'Fixes du mois à jour'}</div>
              <div className="text-xs text-muted">{lateOcc.length ? `${lateOcc.length} en retard` : `${occ.length - pendingOcc.length}/${occ.length} validées`}</div>
            </div>
            <ArrowRight className="size-4 text-muted transition-transform group-hover:translate-x-0.5" />
          </button>
        </Card>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Stat label="Disponible" value={d.totals.liquid} currency={base} icon={Wallet} color="#2a78d6" sub="Comptes courants & bancaires" onClick={() => navigate('/comptes')} />
        <Stat label="Épargne" value={d.totals.savings} currency={base} icon={PiggyBank} color="#1baf7a" sub="Livrets & comptes d'épargne" onClick={() => navigate('/comptes')} />
        <Stat
          label="Placements & crypto"
          value={d.totals.invested + d.totals.crypto}
          currency={base}
          icon={CandlestickChart}
          color="#6250d6"
          onClick={() => navigate('/placements')}
          sub={
            d.totals.holdingsCost > 0 ? (
              <>
                <Delta value={pnlPct} /> <Money value={pnl} currency={base} sign colored compact />
              </>
            ) : (
              'Positions & espèces investies'
            )
          }
        />
        <Stat label="Trésorerie agence" value={d.totals.pro} currency={base} icon={BriefcaseBusiness} color="#e87ba4" sub="Comptes pro" onClick={() => navigate('/agence')} />
      </div>

      <div className="grid lg:grid-cols-3 gap-5 lg:gap-6">
        <Card className="p-5 sm:p-6 lg:col-span-2">
          <CardHeader
            title="Entrées & sorties"
            subtitle="12 derniers mois, perso + pro, dépenses courantes incluses"
            action={
              <Button size="sm" variant="ghost" onClick={() => navigate('/mouvements')}>
                Détail <ArrowRight className="size-3.5" />
              </Button>
            }
          />
          <SeriesLines
            data={flows.map((f) => ({ label: monthLabel(f.month, 'short'), income: f.income, expense: f.expense, net: f.net }))}
            series={[
              { key: 'income', label: 'Entrées', color: 'aqua' },
              { key: 'expense', label: 'Sorties', color: 'red' },
            ]}
            currency={base}
            height={300}
            footer={(row) => (
              <span>
                Solde : <b className={Number(row.net) >= 0 ? 'text-pos' : 'text-neg'}>{formatMoney(Number(row.net), base, { sign: true })}</b>
              </span>
            )}
          />
        </Card>
        <Card className="p-5 sm:p-6">
          <CardHeader
            title="Répartition"
            subtitle="Survole pour le détail"
            action={
              <Button size="sm" variant="ghost" onClick={() => navigate('/patrimoine')}>
                Voir <ArrowRight className="size-3.5" />
              </Button>
            }
          />
          <Donut slices={slices} currency={base} centerLabel="Actifs bruts" centerValue={d.totals.grossAssets} size={180} />
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-5 lg:gap-6">
        <Card className="p-5 sm:p-6">
          <CardHeader
            title="Mes comptes"
            action={
              <Button size="sm" variant="ghost" onClick={() => navigate('/comptes')}>
                Tous <ArrowRight className="size-3.5" />
              </Button>
            }
          />
          <div className="space-y-0.5 -mx-2.5">
            {topAccounts.map((s) => {
              const share = d.totals.grossAssets > 0 ? Math.max(0, s.totalBase) / d.totals.grossAssets : 0
              return (
                <a key={s.account.id} href={`#/comptes/${s.account.id}`} className="group flex items-center gap-3 rounded-2xl px-2.5 py-2.5 hover:bg-surface-2 transition-colors">
                  <AccountIcon account={s.account} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-semibold text-ink truncate">{s.account.name}</div>
                    <div className="text-xs text-muted truncate">
                      {ACCOUNT_TYPES[s.account.type].label}
                      {s.account.institution ? ` · ${s.account.institution}` : ''}
                      {share > 0.005 && ` · ${formatPct(share, false)} du total`}
                    </div>
                  </div>
                  <div className="text-right">
                    <Money value={s.total} currency={s.account.currency} className="text-[14px] font-semibold text-ink" />
                    {s.account.currency !== base && (
                      <div className="text-xs text-muted">
                        <Money value={s.totalBase} currency={base} />
                      </div>
                    )}
                  </div>
                  <ArrowRight className="size-4 text-muted opacity-0 -ml-1 transition-all group-hover:opacity-100 group-hover:ml-0" />
                </a>
              )
            })}
          </div>
        </Card>
        <Card className="p-5 sm:p-6">
          <CardHeader
            title="Derniers mouvements"
            action={
              <Button size="sm" variant="ghost" onClick={() => navigate('/mouvements')}>
                Tout voir <ArrowRight className="size-3.5" />
              </Button>
            }
          />
          {recent.length ? (
            <div className="-mx-3">
              {recent.map((t) => (
                <TxRow key={t.id} t={t} showDate />
              ))}
            </div>
          ) : (
            <EmptyState icon={AlertCircle} title="Aucun mouvement" text="Ajoute ta première entrée ou sortie." />
          )}
        </Card>
      </div>
    </div>
  )
}
