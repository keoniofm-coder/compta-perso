import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { AmountInput, Button, Field, Input, Modal, Segmented, Select, Switch } from '../components/ui'
import { replayHolding, useDerived } from '../lib/calc'
import { formatMoney, formatNumber, parseAmount } from '../lib/currency'
import { today } from '../lib/dates'
import { uid, useData } from '../lib/store'
import type { HoldingOp } from '../lib/types'
import { confirm, openModal, toast } from '../lib/ui'
import { CashImpactPreview } from './InvestForms'
import { ccy } from './shared'

const NEW_ASSET = '__new'

/** Nombre → texte pour un champ montant (virgule décimale, pas de zéros inutiles). */
const fmtInput = (n: number, decimals = 8) => (Number.isFinite(n) && n > 0 ? String(+n.toFixed(decimals)).replace('.', ',') : '')

/**
 * Achat ou vente d'un actif (crypto, action, ETF…), saisi comme dans un tableur :
 * montant, frais, prix d'entrée → quantité calculée (ou l'inverse).
 */
export function TradeForm({ onClose, id, holdingId: holding0, kind: kind0 }: { onClose: () => void; id?: string; holdingId?: string; kind?: 'buy' | 'sell' }) {
  const d = useDerived()
  const existing = id ? d.db.ops[id] : undefined
  const choices = d.holdings.filter((h) => h.holding.mode === 'units' && (!h.holding.archived || h.holding.id === existing?.holdingId))
  const [holdingId, setHoldingId] = useState(existing?.holdingId ?? holding0 ?? choices[0]?.holding.id ?? '')
  const hs = d.holdingById.get(holdingId)
  const [kind, setKind] = useState<'buy' | 'sell'>((existing?.kind as 'buy' | 'sell') ?? kind0 ?? 'buy')
  const [date, setDate] = useState(existing?.date ?? today())
  const [price, setPrice] = useState(existing ? fmtInput(existing.price) : hs?.price ? fmtInput(hs.price, hs.price > 1 ? 2 : 6) : '')
  const [fees, setFees] = useState(existing?.fees ? fmtInput(existing.fees, 2) : '')
  // Le dernier champ saisi entre « montant » et « quantité » pilote l'autre.
  const [driver, setDriver] = useState<'amount' | 'qty'>(existing ? 'qty' : 'amount')
  const [amount, setAmount] = useState('')
  const [qty, setQty] = useState(existing ? fmtInput(existing.quantity) : '')
  const [cashImpact, setCashImpact] = useState(existing ? existing.cashAmount != null : false)
  const [note, setNote] = useState(existing?.note ?? '')
  const [error, setError] = useState('')

  const h = hs?.holding
  const acc = h ? d.db.accounts[h.accountId] : undefined
  const cur = h?.currency ?? d.base
  const isBuy = kind === 'buy'
  const p = parseAmount(price)
  const f = parseAmount(fees)

  let q: number
  let m: number
  if (driver === 'amount') {
    m = parseAmount(amount)
    q = p > 0 ? Math.max(0, isBuy ? m - f : m) / p : 0
  } else {
    q = parseAmount(qty)
    m = q * p + (isBuy ? f : 0)
  }
  const amountValue = driver === 'amount' ? amount : existing || qty ? fmtInput(m, 2) : ''
  const qtyValue = driver === 'qty' ? qty : fmtInput(q)
  const held = h ? replayHolding(h, (hs?.ops ?? []).filter((o) => o.id !== existing?.id), date).qty : 0
  const symbol = h?.symbol || 'unités'

  if (!choices.length) {
    return (
      <Modal title="Ajouter un achat" onClose={onClose} size="sm" footer={<Button variant="primary" icon={Plus} onClick={() => openModal({ type: 'holding' })}>Créer un actif</Button>}>
        <p className="text-sm text-ink-2">
          Crée d'abord l'actif que tu suis (Bitcoin, une action, un ETF…). Tu pourras ensuite y ajouter tous tes achats et ventes.
        </p>
      </Modal>
    )
  }

  const save = () => {
    if (!h || !acc) return setError('Choisis un actif')
    if (!(p > 0)) return setError(isBuy ? "Indique le prix d'entrée" : 'Indique le prix de vente')
    if (!(q > 0)) return setError(isBuy ? 'Indique le montant investi ou la quantité' : 'Indique le montant ou la quantité vendue')
    const gross = q * p
    const op: HoldingOp = {
      ...(existing ?? {}),
      id: existing?.id ?? uid(),
      holdingId: h.id,
      kind,
      date,
      quantity: +q.toFixed(10),
      price: p,
      fees: f,
      amount: undefined,
      cashAmount: cashImpact ? d.convert(isBuy ? -(gross + f) : gross - f, cur, acc.currency) : undefined,
      note: note.trim() || undefined,
      createdAt: existing?.createdAt ?? Date.now(),
    }
    useData.getState().put('ops', op)
    toast(`${isBuy ? 'Achat' : 'Vente'} enregistré${isBuy ? '' : 'e'} : ${formatNumber(q, 8)} ${symbol}`)
    onClose()
  }

  const del = async () => {
    if (!existing) return
    if (!(await confirm({ title: `Supprimer cet${existing.kind === 'buy' ? ' achat' : 'te vente'} ?`, confirmLabel: 'Supprimer', danger: true }))) return
    useData.getState().remove('ops', existing.id)
    onClose()
  }

  return (
    <Modal
      title={existing ? (isBuy ? "Modifier l'achat" : 'Modifier la vente') : isBuy ? 'Nouvel achat' : 'Nouvelle vente'}
      subtitle={h ? `${h.name}${acc ? ` · ${acc.name}` : ''}` : undefined}
      onClose={onClose}
      footer={
        <>
          {existing && <Button variant="ghost" icon={Trash2} className="mr-auto text-rose-600" onClick={del}>Supprimer</Button>}
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={save}>Enregistrer</Button>
        </>
      }
    >
      <div className="space-y-5">
        <Segmented
          className="w-full"
          value={kind}
          onChange={setKind}
          options={[
            { value: 'buy', label: 'Achat' },
            { value: 'sell', label: 'Vente' },
          ]}
        />
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Actif">
            <Select
              value={holdingId}
              onChange={(e) => {
                if (e.target.value === NEW_ASSET) return openModal({ type: 'holding' })
                setHoldingId(e.target.value)
                const next = d.holdingById.get(e.target.value)
                if (!existing && next?.price) setPrice(fmtInput(next.price, next.price > 1 ? 2 : 6))
              }}
            >
              {choices.map((c) => (
                <option key={c.holding.id} value={c.holding.id}>
                  {c.holding.name}{c.holding.symbol ? ` (${c.holding.symbol})` : ''}{c.account ? ` · ${c.account.name}` : ''}
                </option>
              ))}
              {!existing && <option value={NEW_ASSET}>＋ Nouvel actif…</option>}
            </Select>
          </Field>
          <Field label="Date">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={isBuy ? 'Montant investi' : 'Montant de la vente'} hint={isBuy ? 'Frais compris' : 'Avant frais'}>
            <AmountInput
              big
              autoFocus={!existing}
              value={amountValue}
              onChange={(v) => {
                setDriver('amount')
                setAmount(v)
              }}
              currency={ccy(cur)}
            />
          </Field>
          <Field label="Frais" hint="Optionnel">
            <AmountInput big value={fees} onChange={setFees} currency={ccy(cur)} />
          </Field>
          <Field label={isBuy ? `Prix d'entrée (1 ${symbol})` : `Prix de vente (1 ${symbol})`} hint={hs?.price && hs.priceSource === 'live' ? `Cours actuel : ${formatMoney(hs.price, cur)}` : undefined}>
            <AmountInput big value={price} onChange={setPrice} currency={ccy(cur)} />
          </Field>
          <Field
            label={isBuy ? 'Quantité achetée' : 'Quantité vendue'}
            hint={driver === 'amount' && q > 0 ? `Calculée : ${isBuy ? '(montant − frais)' : 'montant'} ÷ prix` : !isBuy ? `Détenu : ${formatNumber(held, 8)} ${symbol}` : undefined}
          >
            <AmountInput
              big
              value={qtyValue}
              onChange={(v) => {
                setDriver('qty')
                setQty(v)
              }}
              currency={h?.symbol ?? ''}
            />
          </Field>
        </div>

        {!isBuy && held > 0 && (
          <button
            type="button"
            onClick={() => {
              setDriver('qty')
              setQty(fmtInput(held))
            }}
            className="-mt-2 h-8 px-3 rounded-full border border-line-strong text-[12.5px] text-ink-2 hover:text-ink hover:border-indigo-400"
          >
            Tout vendre : <b className="text-ink">{formatNumber(held, 8)} {symbol}</b>
          </button>
        )}

        {q > 0 && p > 0 && (
          <div className="rounded-2xl bg-surface-2 border border-line p-4 text-sm text-ink-2 space-y-1">
            {isBuy ? (
              <>
                <div>
                  Tu achètes <b className="text-ink">{formatNumber(q, 8)} {symbol}</b> à <b className="text-ink">{formatMoney(p, cur)}</b>, pour <b className="text-ink">{formatMoney(q * p + f, cur)}</b> au total.
                </div>
                {hs && hs.price > 0 && hs.priceSource === 'live' && (
                  <div className="text-xs text-muted">Valeur au cours actuel : {formatMoney(q * hs.price, cur)}</div>
                )}
              </>
            ) : (
              <div>
                Tu vends <b className="text-ink">{formatNumber(q, 8)} {symbol}</b> à <b className="text-ink">{formatMoney(p, cur)}</b> : tu récupères <b className="text-ink">{formatMoney(q * p - f, cur)}</b>
                {hs && hs.avgCost > 0 && (
                  <>
                    {' '}(prix moyen d'entrée {formatMoney(hs.avgCost, cur)}, soit{' '}
                    <b className={q * (p - hs.avgCost) - f >= 0 ? 'text-pos' : 'text-neg'}>{formatMoney(q * (p - hs.avgCost) - f, cur, { sign: true })}</b>).
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {acc && (
          <Switch
            checked={cashImpact}
            onChange={setCashImpact}
            label={isBuy ? `Payé avec les espèces de ${acc.name}` : `Encaissé sur les espèces de ${acc.name}`}
            hint={isBuy ? "L'argent passe des espèces au placement : le total du compte ne bouge pas, à part les frais. Laisse décoché si tu suis juste tes achats." : "Laisse décoché si tu suis juste tes ventes."}
          />
        )}
        {acc && h && !existing && q > 0 && (
          <CashImpactPreview
            accountId={acc.id}
            date={date}
            on={cashImpact}
            cashDelta={d.convert(isBuy ? -(q * p + f) : q * p - f, cur, acc.currency)}
            positionsDelta={d.convert((isBuy ? 1 : -1) * q * (hs?.price || p), cur, acc.currency)}
            onFixDate={setDate}
          />
        )}

        <Field label="Note" hint="Optionnel">
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex. plateforme, ordre…" />
        </Field>
        {error && <div className="text-sm font-medium text-neg">{error}</div>}
      </div>
    </Modal>
  )
}
