import { useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Coins, Pencil, Plus, Receipt, TrendingUp, Wallet, Zap } from 'lucide-react'
import { useSeriesColor } from '../components/charts'
import { Badge, Button, Card, CardHeader, Delta, EmptyState, IconButton, IconChip, Money, PageHeader, Segmented, Select, Stat, cx } from '../components/ui'
import { useDerived, type HoldingStat } from '../lib/calc'
import { formatMoney, formatNumber } from '../lib/currency'
import { dateLabel } from '../lib/dates'
import { ASSET_CLASSES } from '../lib/meta'
import type { HoldingOp } from '../lib/types'
import { openModal } from '../lib/ui'

type Filter = 'all' | 'buy' | 'sell'

interface Trade {
  op: HoldingOp
  hs: HoldingStat
  /** Montant de la ligne, dans la devise de l'actif : frais compris pour un achat, avant frais pour une vente. */
  amount: number
  /** Achat : valeur aujourd'hui de la quantité achetée, et plus-value correspondante. */
  valueNow?: number
  pnl?: number
}

const SHORT_DATE: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: '2-digit' }

function AssetRow({ hs, active, onPick }: { hs: HoldingStat; active: boolean; onPick: () => void }) {
  const col = useSeriesColor()
  const cm = ASSET_CLASSES[hs.holding.assetClass]
  const cur = hs.holding.currency
  const buys = hs.ops.filter((o) => o.kind === 'buy')
  return (
    <div className={cx('flex items-center rounded-xl transition-colors', active ? 'bg-indigo-500/8 ring-1 ring-indigo-500/30' : 'hover:bg-surface-2/70')}>
      <button type="button" onClick={onPick} className="flex-1 min-w-0 grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1.6fr)_1fr_1fr_1fr_1.2fr] items-center gap-3 pl-3 pr-1 py-3 text-left">
        <div className="flex items-center gap-3 min-w-0">
          <IconChip icon={cm.icon} color={col(cm.series)} size="sm" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-ink truncate">{hs.holding.name}</span>
              {hs.holding.symbol && <span className="text-[11px] font-semibold text-muted">{hs.holding.symbol}</span>}
            </div>
            <div className="text-xs text-muted truncate">
              {buys.length} achat{buys.length > 1 ? 's' : ''} · {formatNumber(hs.quantity, 8)} {hs.holding.symbol || 'unités'}
            </div>
          </div>
        </div>
        <div className="hidden md:block text-right">
          <Money value={hs.costBasis} currency={cur} className="text-sm text-ink-2" />
          <div className="text-[11.5px] text-muted">investi</div>
        </div>
        <div className="hidden md:block text-right">
          <Money value={hs.avgCost} currency={cur} className="text-sm text-ink font-medium" />
          <div className="text-[11.5px] text-muted">prix moyen d'entrée</div>
        </div>
        <div className="hidden md:block text-right">
          <Money value={hs.price} currency={cur} className="text-sm text-ink-2" />
          <div className="text-[11.5px]">
            {hs.priceSource === 'live' ? (
              <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-medium"><Zap className="size-3" />cours direct</span>
            ) : (
              <span className="text-muted">dernier cours</span>
            )}
          </div>
        </div>
        <div className="text-right">
          <Money value={hs.value} currency={cur} className="text-sm font-bold text-ink" />
          <div className="flex items-center justify-end gap-1.5 mt-0.5">
            <Money value={hs.unrealized} currency={cur} sign colored className="text-xs font-medium" />
            <Delta value={hs.unrealizedPct} />
          </div>
        </div>
      </button>
      <IconButton icon={Pencil} size="sm" label={`Modifier « ${hs.holding.name} »`} className="mr-2 shrink-0" onClick={() => openModal({ type: 'holding', id: hs.holding.id })} />
    </div>
  )
}

function TradeRow({ t }: { t: Trade }) {
  const cur = t.hs.holding.currency
  const buy = t.op.kind === 'buy'
  const symbol = t.hs.holding.symbol || ''
  return (
    <button
      type="button"
      onClick={() => openModal({ type: 'trade', id: t.op.id })}
      className="w-full grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[84px_minmax(0,1.3fr)_1fr_0.7fr_1fr_1fr_1.1fr] items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-2/70 transition-colors border-t border-line first:border-t-0"
    >
      {/* Mobile : résumé sur deux lignes */}
      <div className="md:hidden min-w-0">
        <div className="flex items-center gap-2 text-sm">
          <Badge tone={buy ? 'brand' : 'warn'}>{buy ? 'Achat' : 'Vente'}</Badge>
          <span className="font-medium text-ink truncate">{t.hs.holding.name}</span>
        </div>
        <div className="text-xs text-muted mt-0.5 truncate">
          {dateLabel(t.op.date, SHORT_DATE)} · {formatNumber(t.op.quantity, 8)} {symbol} à {formatMoney(t.op.price, cur)}
          {t.op.fees ? ` · frais ${formatMoney(t.op.fees, cur)}` : ''}
        </div>
      </div>
      <div className="md:hidden text-right">
        <Money value={buy ? t.amount : t.amount - t.op.fees} currency={cur} className="text-sm font-semibold text-ink" />
        {t.pnl != null && <div className="text-xs"><Money value={t.pnl} currency={cur} sign colored /></div>}
      </div>

      {/* Ordinateur : colonnes façon tableur */}
      <span className="hidden md:block text-sm text-ink-2 tnum">{dateLabel(t.op.date, SHORT_DATE)}</span>
      <span className="hidden md:flex items-center gap-2 min-w-0">
        <Badge tone={buy ? 'brand' : 'warn'}>{buy ? 'Achat' : 'Vente'}</Badge>
        <span className="text-sm font-medium text-ink truncate">{t.hs.holding.name}</span>
      </span>
      <Money value={t.amount} currency={cur} className="hidden md:block text-right text-sm font-semibold text-ink" />
      <span className="hidden md:block text-right text-sm text-ink-2">{t.op.fees ? formatMoney(t.op.fees, cur) : '—'}</span>
      <Money value={t.op.price} currency={cur} className="hidden md:block text-right text-sm text-ink-2" />
      <span className="hidden md:block text-right text-sm text-ink-2 tnum truncate">{formatNumber(t.op.quantity, 8)} {symbol}</span>
      <span className="hidden md:block text-right">
        {t.valueNow != null && t.pnl != null ? (
          <>
            <Money value={t.valueNow} currency={cur} className="text-sm text-ink" />
            <div className="text-xs">
              <Money value={t.pnl} currency={cur} sign colored /> <span className={t.pnl >= 0 ? 'text-pos' : 'text-neg'}>({t.amount ? formatPctShort(t.pnl / t.amount) : '—'})</span>
            </div>
          </>
        ) : (
          <span className="text-xs text-muted">reçu {formatMoney(t.amount - t.op.fees, cur)}</span>
        )}
      </span>
    </button>
  )
}

const formatPctShort = (v: number) => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(1).replace('.', ',')} %`

export function Trades() {
  const d = useDerived()
  const [asset, setAsset] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  // Actifs suivis à l'unité qui ont au moins un achat ou une vente.
  const assets = useMemo(
    () => d.holdings.filter((h) => h.holding.mode === 'units' && h.ops.some((o) => o.kind === 'buy' || o.kind === 'sell')).sort((a, b) => b.valueBase - a.valueBase),
    [d],
  )

  const trades = useMemo(() => {
    const out: Trade[] = []
    for (const hs of assets) {
      for (const op of hs.ops) {
        if (op.kind !== 'buy' && op.kind !== 'sell') continue
        const gross = op.quantity * op.price
        if (op.kind === 'buy') {
          const amount = gross + (op.fees || 0)
          const valueNow = hs.price > 0 ? op.quantity * hs.price : undefined
          out.push({ op, hs, amount, valueNow, pnl: valueNow != null ? valueNow - amount : undefined })
        } else out.push({ op, hs, amount: gross })
      }
    }
    return out.sort((a, b) => (a.op.date < b.op.date ? 1 : a.op.date > b.op.date ? -1 : (b.op.createdAt ?? 0) - (a.op.createdAt ?? 0)))
  }, [assets])

  const visible = trades.filter((t) => (!asset || t.hs.holding.id === asset) && (filter === 'all' || t.op.kind === filter))
  const byYear = useMemo(() => {
    const m = new Map<string, Trade[]>()
    for (const t of visible) m.set(t.op.date.slice(0, 4), [...(m.get(t.op.date.slice(0, 4)) ?? []), t])
    return [...m.entries()]
  }, [visible])

  const scope = asset ? assets.filter((a) => a.holding.id === asset) : assets
  const scopeTrades = trades.filter((t) => !asset || t.hs.holding.id === asset)
  const base = (v: number, t: Trade) => d.convert(v, t.hs.holding.currency)
  const invested = scopeTrades.filter((t) => t.op.kind === 'buy').reduce((s, t) => s + base(t.amount, t), 0)
  const fees = scopeTrades.reduce((s, t) => s + base(t.op.fees || 0, t), 0)
  const value = scope.reduce((s, h) => s + h.valueBase, 0)
  const cost = scope.reduce((s, h) => s + h.costBase, 0)
  const realized = scope.reduce((s, h) => s + d.convert(h.realized, h.holding.currency), 0)
  const single = asset ? assets.find((a) => a.holding.id === asset) : undefined
  // Totaux d'une année dans la devise de l'actif si on regarde un seul actif, sinon dans la devise principale.
  const yearCur = single?.holding.currency ?? d.base
  const yearSum = (list: Trade[]) => list.filter((t) => t.op.kind === 'buy').reduce((s, t) => s + (single ? t.amount : base(t.amount, t)), 0)

  return (
    <div>
      <PageHeader
        eyebrow="Achats & ventes"
        title="Suivi de tes achats"
        subtitle="Crypto, actions, ETF… ce que tu as acheté, à quel prix, et où tu en es aujourd'hui."
        actions={
          <>
            <Button icon={ArrowUpRight} onClick={() => openModal({ type: 'trade', kind: 'sell', holdingId: asset || undefined })}>Vente</Button>
            <Button variant="primary" icon={Plus} onClick={() => openModal({ type: 'trade', kind: 'buy', holdingId: asset || undefined })}>Achat</Button>
          </>
        }
      />

      {assets.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            icon={Receipt}
            title="Aucun achat pour l'instant"
            text="Ajoute ton premier achat : le montant investi, les frais et le prix d'entrée. La quantité est calculée toute seule, et tu vois ta plus-value en direct."
            action={<Button variant="primary" icon={Plus} onClick={() => openModal({ type: 'trade', kind: 'buy' })}>Ajouter un achat</Button>}
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
            <Stat label="Total investi" value={invested} currency={d.base} icon={Wallet} color="#6366f1" sub={`${scopeTrades.filter((t) => t.op.kind === 'buy').length} achats, frais compris`} />
            <Stat label="Frais payés" value={fees} currency={d.base} icon={Coins} color="#f59e0b" sub={invested ? `${((fees / invested) * 100).toFixed(1).replace('.', ',')} % du total investi` : undefined} />
            <Stat label="Valeur aujourd'hui" value={value} currency={d.base} icon={TrendingUp} color="#10b981" sub={single ? `${formatNumber(single.quantity, 8)} ${single.holding.symbol || 'unités'} détenus` : 'Au dernier cours connu'} />
            <Stat
              label="Plus-value"
              value={value - cost}
              currency={d.base}
              icon={value - cost >= 0 ? ArrowUpRight : ArrowDownRight}
              color={value - cost >= 0 ? '#10b981' : '#f43f5e'}
              colored
              sub={realized ? <>Latente · déjà encaissé : {formatMoney(realized, d.base, { sign: true })}</> : cost ? `${formatPctShort((value - cost) / cost)} sur ce que tu détiens` : undefined}
            />
          </div>

          <Card className="p-4 sm:p-5 mb-6">
            <div className="px-1 mb-2">
              <CardHeader title="Par actif" subtitle="Clique sur un actif pour ne voir que ses achats et ventes" />
            </div>
            <div className="space-y-1">
              {assets.map((hs) => (
                <AssetRow key={hs.holding.id} hs={hs} active={asset === hs.holding.id} onPick={() => setAsset(asset === hs.holding.id ? '' : hs.holding.id)} />
              ))}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="p-5 sm:px-6 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <CardHeader title="Historique des transactions" subtitle="Clique sur une ligne pour la modifier ou la supprimer" />
              <div className="flex flex-wrap items-center gap-2">
                <Select value={asset} onChange={(e) => setAsset(e.target.value)} className="h-9 w-48 text-sm">
                  <option value="">Tous les actifs</option>
                  {assets.map((a) => (
                    <option key={a.holding.id} value={a.holding.id}>{a.holding.name}</option>
                  ))}
                </Select>
                <Segmented
                  size="sm"
                  value={filter}
                  onChange={setFilter}
                  options={[
                    { value: 'all', label: 'Tout' },
                    { value: 'buy', label: 'Achats' },
                    { value: 'sell', label: 'Ventes' },
                  ]}
                />
              </div>
            </div>
            <div className="hidden md:grid grid-cols-[84px_minmax(0,1.3fr)_1fr_0.7fr_1fr_1fr_1.1fr] gap-3 px-4 pb-2 text-[11.5px] uppercase tracking-wider font-semibold text-muted">
              <span>Date</span>
              <span>Actif</span>
              <span className="text-right">Montant</span>
              <span className="text-right">Frais</span>
              <span className="text-right">Prix</span>
              <span className="text-right">Quantité</span>
              <span className="text-right">Aujourd'hui</span>
            </div>
            {byYear.length === 0 ? (
              <p className="px-6 py-8 text-center text-sm text-muted">Aucune transaction avec ces filtres.</p>
            ) : (
              byYear.map(([year, list]) => (
                <div key={year}>
                  <div className="flex items-center justify-between px-4 py-2 bg-surface-2/80 border-y border-line text-[13px]">
                    <span className="font-bold text-ink">{year}</span>
                    <span className="text-ink-2">
                      Investi : <b className="text-ink">{formatMoney(yearSum(list), yearCur)}</b>
                      <span className="text-muted"> · {list.length} transaction{list.length > 1 ? 's' : ''}</span>
                    </span>
                  </div>
                  <div>
                    {list.map((t) => (
                      <TradeRow key={t.op.id} t={t} />
                    ))}
                  </div>
                </div>
              ))
            )}
          </Card>
        </>
      )}
    </div>
  )
}
