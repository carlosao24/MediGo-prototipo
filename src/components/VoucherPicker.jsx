import React, { useRef, useState } from 'react'
import { FileCheck2, Upload, CheckCircle2, Plus } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { usd, fmtDate } from '../utils/pricing'
import { Button, Badge, Card } from './ui'

/**
 * Selector de voucher de transferencia reutilizable:
 * - Vouchers demo precargados (un clic para elegir).
 * - Subir archivo propio (data URL en memoria del prototipo).
 * onSave(voucher) recibe el voucher elegido.
 */
export default function VoucherPicker({ selectedId, onSelect }) {
  const { state, addVoucher } = useApp()
  const fileRef = useRef(null)
  const [uploaded, setUploaded] = useState(null)

  const vouchers = state.vouchers || []

  function pick(v) {
    onSelect?.(v)
  }

  function onFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const v = {
        id: 'up-' + Date.now(),
        bank: 'Archivo propio',
        reference: file.name,
        amount: null,
        date: new Date().toISOString().slice(0, 10),
        image: reader.result,
      }
      setUploaded(v)
      addVoucher(v)
      onSelect?.(v)
    }
    reader.readAsDataURL(file)
  }

  const list = uploaded ? [uploaded, ...vouchers] : vouchers

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
          <FileCheck2 size={13} className="text-emerald2" /> Vouchers de transferencia
        </h4>
        <Badge color="slate">{list.length} disponibles</Badge>
      </div>
      <div className="grid grid-cols-1 gap-2">
        {list.map((v) => (
          <button
            key={v.id}
            onClick={() => pick(v)}
            className={`flex items-center gap-3 p-2.5 rounded-2xl border-2 text-left transition ${selectedId === v.id ? 'border-emerald2 bg-emerald-50' : 'border-slate-200 hover:border-primary/40'}`}
          >
            <img src={v.image} alt="" className="w-16 h-11 rounded-lg object-cover border border-slate-200" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-700 truncate">{v.bank}</p>
              <p className="text-[10px] text-slate-400 font-mono break-words">
                {v.reference} · {v.date ? fmtDate(v.date) : ''} {v.amount ? `· ${usd(v.amount)}` : ''}
              </p>
            </div>
            {selectedId === v.id && <CheckCircle2 size={18} className="text-emerald2 shrink-0" />}
          </button>
        ))}
        {list.length === 0 && (
          <p className="text-xs text-slate-400">Sin vouchers disponibles. Sube uno o resetea los datos demo.</p>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/*,.pdf" className="hidden" onChange={onFile} />
      <Button size="sm" variant="outline" className="w-full" onClick={() => fileRef.current?.click()}>
        <Upload size={13} /> Subir voucher propio
      </Button>
    </div>
  )
}
