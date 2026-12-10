import jsPDF from 'jspdf'
import 'jspdf-autotable'
import { usd, fmtDate } from '../utils/pricing'

const BRAND = [15, 76, 129] // #0F4C81
const ACCENT = [16, 185, 129] // #10B981

function header(doc, title, subtitle) {
  doc.setFillColor(...BRAND)
  doc.rect(0, 0, 210, 32, 'F')
  doc.setTextColor(255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.text('MediGo', 14, 14)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text('Servicios Médicos a Domicilio — Ecuador', 14, 20)
  doc.text('medigo.com.ec  |  +593 99 000 0000', 14, 25)
  doc.setFontSize(13)
  doc.setFont('helvetica', 'bold')
  doc.text(title, 196, 14, { align: 'right' })
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.text(subtitle, 196, 20, { align: 'right' })
  doc.setTextColor(0)
}

function footer(doc) {
  doc.setFontSize(7.5)
  doc.setTextColor(120)
  doc.text(
    'Documento generado por MediGo (prototipo demo). No constituye un comprobante fiscal real.',
    14, 285
  )
  doc.setTextColor(0)
}

/**
 * Entrega el PDF según el modo:
 *  - 'save'  → descarga
 *  - 'view'  → abre en una pestaña nueva
 *  - 'print' → abre en una pestaña nueva y lanza el diálogo de impresión
 */
export function deliverPDF(doc, filename, mode = 'save') {
  if (mode === 'save') {
    doc.save(filename)
    return
  }
  if (mode === 'print') doc.autoPrint({ variant: 'javascript' })
  const url = doc.output('bloburl')
  window.open(url, '_blank')
}

/* ─────────────────────────── FACTURA ─────────────────────────── */
export function buildInvoicePDF({ booking, patient, doctor }) {
  const doc = new jsPDF()
  header(doc, 'FACTURA', `${booking.invoiceNo}`)

  let y = 42
  const invName = booking.patientName || patient.name
  const invEmail = booking.emailInvoice || patient.email
  const invAddress = booking.address || patient.address || '—'
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.text('Datos del paciente', 14, y)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  y += 5
  doc.text(`${invName}${booking.relation ? ` (${booking.relation})` : ''}`, 14, y)
  y += 5
  doc.text(`Titular: ${patient.name}  ·  ${patient.phone || ''}`, 14, y)
  y += 5
  doc.text(`${invEmail}`, 14, y)
  y += 5
  doc.text(`Dirección: ${invAddress}`, 14, y)

  let y2 = 42
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.text('Atención médica', 120, y2)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  y2 += 5
  doc.text(`${doctor.name} (${doctor.specialty})`, 120, y2)
  y2 += 5
  doc.text(`Fecha: ${fmtDate(booking.date)}  ·  ${booking.time}`, 120, y2)
  y2 += 5
  doc.text(`Modalidad: ${booking.modality}`, 120, y2)

  doc.autoTable({
    startY: 74,
    head: [['Detalle', 'Cantidad', 'Precio']],
    body: [
      [`Consulta ${booking.modality.toLowerCase()} — ${doctor.specialty}`, '1', usd(booking.basePrice)],
      booking.nightSurcharge > 0
        ? ['Recargo nocturno 24/7 (a domicilio, 22:00–06:00)', '1', usd(booking.nightSurcharge)]
        : null,
    ].filter(Boolean),
    theme: 'striped',
    headStyles: { fillColor: BRAND },
    styles: { fontSize: 9 },
    columnStyles: { 2: { halign: 'right' } },
  })

  let fy = doc.lastAutoTable.finalY + 8
  doc.setFontSize(9)
  const rows = [
    ['Subtotal', usd(booking.subtotal)],
    [`IVA (${booking.ivaPct}%)`, usd(booking.ivaAmount)],
  ]
  rows.forEach(([l, v]) => {
    doc.text(l, 130, fy)
    doc.text(v, 196, fy, { align: 'right' })
    fy += 6
  })
  doc.setFillColor(...ACCENT)
  doc.setDrawColor(...ACCENT)
  doc.roundedRect(126, fy - 4, 70, 12, 2, 2, 'FD')
  doc.setTextColor(255)
  doc.setFont('helvetica', 'bold')
  doc.text('TOTAL', 130, fy + 3.5)
  doc.text(usd(booking.total), 192, fy + 3.5, { align: 'right' })
  doc.setTextColor(0)
  doc.setFont('helvetica', 'normal')

  fy += 18
  doc.setFontSize(8)
  doc.text(
    `Comisión de plataforma (7% de tarifa base): ${usd(booking.appFee)} — retenida por la empresa.`,
    14, fy
  )
  fy += 5
  doc.text(`Ingreso del médico (93% base${booking.nightSurcharge > 0 ? ' + recargo nocturno 100%' : ''}): ${usd(booking.doctorEarning)}.`, 14, fy)
  fy += 5
  const pay =
    booking.paymentMethod === 'transfer'
      ? `Transferencia${booking.voucherRef ? ` (${booking.voucherRef})` : ''}`
      : booking.paymentMethod === 'wallet'
        ? 'Monedero MediGo'
        : 'Tarjeta de débito/crédito'
  doc.text(`Método de pago: ${pay}. Fondos recibidos por la empresa operadora.`, 14, fy)

  footer(doc)
  return doc
}

export function generateInvoicePDF({ booking, patient, doctor, mode = 'save' }) {
  const doc = buildInvoicePDF({ booking, patient, doctor })
  deliverPDF(doc, `Factura_${booking.invoiceNo}.pdf`, mode)
}

/* ─────────────────────────── CERTIFICADO ─────────────────────────── */
export function buildCertificatePDF({ booking, patient, doctor }) {
  const doc = new jsPDF()
  const data = booking.certificateData || {}
  const signed = booking.certificateStatus === 'signed' || (booking.certificate && !booking.certificateStatus)
  header(doc, 'CERTIFICADO MÉDICO', `REF ${booking.invoiceNo}`)

  let y = 46
  doc.setFontSize(9)
  doc.text(`${doctor.city || 'Ecuador'}, ${fmtDate(booking.date)}`, 14, y)

  y += 14
  doc.setFontSize(10.5)
  doc.text('Certifico que el/la paciente:', 14, y)
  y += 8
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text(booking.patientName || patient.name, 14, y)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  if (booking.age) {
    y += 6
    doc.text(`Edad: ${booking.age} años${booking.relation ? `  ·  Parentesco con el titular: ${booking.relation}` : ''}`, 14, y)
  }
  y += 8
  const intro = doc.splitTextToSize(
    `fue atendido/a en modalidad "${booking.modality}" el ${fmtDate(booking.date)}, con motivo de consulta: ${booking.reason}.`,
    182
  )
  doc.text(intro, 14, y)
  y += intro.length * 5 + 6

  doc.setFont('helvetica', 'bold')
  doc.text('Diagnóstico:', 14, y)
  doc.setFont('helvetica', 'normal')
  y += 6
  doc.text(doc.splitTextToSize(data.diagnosis || booking.diagnosis || booking.reason || '—', 182), 14, y)
  y += 12

  const rest = Number(data.restDays || 0)
  doc.setFont('helvetica', 'bold')
  doc.text('Reposo médico:', 14, y)
  doc.setFont('helvetica', 'normal')
  doc.text(rest > 0 ? `${rest} día(s)` : 'No requiere reposo', 50, y)
  y += 10

  doc.autoTable({
    startY: y,
    body: [
      ['Indicaciones / Prescripción', booking.prescription || 'Según criterio médico.'],
      ['Observaciones', data.notes || '—'],
    ],
    theme: 'grid',
    styles: { fontSize: 9 },
    columnStyles: { 0: { cellWidth: 48, fontStyle: 'bold' }, 1: { cellWidth: 134 } },
  })

  const sy = Math.max(doc.lastAutoTable.finalY + 34, 200)
  doc.setDrawColor(120)
  doc.line(115, sy, 195, sy)
  if (signed) {
    // Firma simulada: nombre y apellido del médico en cursiva
    const name = booking.certificateSignedBy || doctor.name
    doc.setFont('times', 'italic')
    doc.setFontSize(20)
    doc.setTextColor(15, 76, 129)
    doc.text(name, 155, sy - 4, { align: 'center' })
    doc.setTextColor(0)
  } else {
    doc.setFont('helvetica', 'italic')
    doc.setFontSize(8)
    doc.setTextColor(180, 83, 9)
    doc.text('Pendiente de firma', 155, sy - 4, { align: 'center' })
    doc.setTextColor(0)
  }
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(doctor.name, 155, sy + 6, { align: 'center' })
  doc.setFontSize(8)
  doc.text(`${doctor.specialty} · Matr. ${doctor.license}`, 155, sy + 11, { align: 'center' })
  doc.text(
    signed
      ? `Firma electrónica simulada${booking.certificateSignedAt ? ' · ' + fmtDate(booking.certificateSignedAt.slice(0, 10)) : ''}`
      : 'Registro SEN / Ecuador',
    155, sy + 16, { align: 'center' }
  )

  footer(doc)
  return doc
}

export function generateCertificatePDF({ booking, patient, doctor, mode = 'save' }) {
  const doc = buildCertificatePDF({ booking, patient, doctor })
  deliverPDF(doc, `Certificado_${booking.id}.pdf`, mode)
}

export { usd, fmtDate }
