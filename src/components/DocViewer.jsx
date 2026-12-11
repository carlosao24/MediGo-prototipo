import React from 'react'
import { Modal, Badge } from './ui'

// Visor de documentos de respaldo (títulos / permisos) de un médico
export default function DocViewer({ doc, onClose }) {
  return (
    <Modal open={!!doc} onClose={onClose} title={doc?.type || 'Documento'}>
      {doc && (
        <div className="space-y-3">
          <img src={doc.url} alt={doc.type} className="w-full rounded-2xl border border-slate-200 object-contain max-h-80 bg-slate-50" />
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-mono text-slate-500 break-all">{doc.code}</span>
            <Badge color={doc.verified ? 'emerald' : 'amber'}>{doc.verified ? 'Verificado' : 'Por verificar'}</Badge>
          </div>
        </div>
      )}
    </Modal>
  )
}
