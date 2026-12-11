import React from 'react'
import { Eye, Printer, Download, Lock } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { generateInvoicePDF } from './pdf'
import { Button, Badge } from './ui'

/**
 * Acciones sobre la factura emitida (PDF de solo lectura): ver, imprimir, descargar.
 * Se usa en Admin; paciente y médico tienen sus propios accesos con el mismo generador.
 */
export default function InvoiceButtons({ booking, compact = false }) {
  const { state } = useApp()
  const args = { booking, patient: state.users[booking.patientId], doctor: state.users[booking.doctorId] }
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge color="slate"><Lock size={10} /> {booking.invoiceNo}</Badge>
      <Button size="sm" variant="outline" onClick={() => generateInvoicePDF({ ...args, mode: 'view' })}>
        <Eye size={13} /> {compact ? '' : 'Ver'}
      </Button>
      <Button size="sm" variant="outline" onClick={() => generateInvoicePDF({ ...args, mode: 'print' })}>
        <Printer size={13} /> {compact ? '' : 'Imprimir'}
      </Button>
      <Button size="sm" variant="outline" onClick={() => generateInvoicePDF(args)}>
        <Download size={13} /> {compact ? '' : 'PDF'}
      </Button>
    </div>
  )
}
