import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  MOCK_USERS,
  INITIAL_BOOKINGS,
  INITIAL_CONFIG,
  MOCK_VOUCHERS,
  INITIAL_MEMBERSHIP_PAYMENTS,
  INITIAL_REVIEW_LOG,
} from '../data/mockData'
import { computeBookingMoney } from '../utils/pricing'
import { planById, renewedUntil, DAY_MS } from '../utils/membership'

const LS_KEY = 'medigo_demo_v7'

const AppContext = createContext(null)

function seed() {
  return {
    users: JSON.parse(JSON.stringify(MOCK_USERS)),
    bookings: JSON.parse(JSON.stringify(INITIAL_BOOKINGS)),
    vouchers: JSON.parse(JSON.stringify(MOCK_VOUCHERS)),
    followUps: [],
    membershipPayments: JSON.parse(JSON.stringify(INITIAL_MEMBERSHIP_PAYMENTS)),
    payouts: [],
    reviewLog: JSON.parse(JSON.stringify(INITIAL_REVIEW_LOG)),
    activityLog: [],
    config: { ...INITIAL_CONFIG },
    companyBalance: 1250.75,
    companyRevenue: 894.5,
    notifications: [],
    counters: { invoice: 11, booking: 11 },
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && parsed.users && parsed.bookings && parsed.config) return parsed
    }
  } catch {
    /* corrupted — reseed */
  }
  return seed()
}

export function AppProvider({ children }) {
  const [state, setState] = useState(loadState)
  const [currentUser, setCurrentUser] = useState(null)

  // Re-render periódico: las membresías pasan solas a prórroga / inactivo con el tiempo
  const [, setTick] = useState(0)
  useEffect(() => {
    const i = setInterval(() => setTick((t) => t + 1), 30000)
    return () => clearInterval(i)
  }, [])

  // persist
  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(state))
  }, [state])

  // ── Cross-tab / cross-role real-time sync ──
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === LS_KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue))
        } catch { /* ignore */ }
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // keep currentUser fresh with latest state
  useEffect(() => {
    if (!currentUser) return
    const fresh = state.users[currentUser.id]
    if (fresh && fresh !== currentUser) setCurrentUser(fresh)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.users])

  const actions = useMemo(() => {
    const update = (fn) => setState((s) => fn(s))
    return {
      // ── Auth (usuario o email, insensible a mayúsculas) ──
      login(identifier, password) {
        const q = identifier.trim().toLowerCase()
        const u = Object.values(state.users).find(
          (x) =>
            (x.username?.toLowerCase() === q || x.email?.toLowerCase() === q) &&
            x.password === password
        )
        if (u) {
          setCurrentUser(u)
          return { ok: true, user: u }
        }
        return { ok: false, error: 'Usuario o contraseña incorrectos' }
      },
      loginAs(userId) {
        const u = state.users[userId]
        if (u) setCurrentUser(u)
      },
      logout() {
        setCurrentUser(null)
      },

      resetDemo() {
        localStorage.removeItem('medigo_demo_v1')
        localStorage.removeItem('medigo_demo_v2')
        localStorage.removeItem('medigo_demo_v3')
        localStorage.removeItem('medigo_demo_v4')
        localStorage.removeItem('medigo_demo_v5')
        localStorage.removeItem('medigo_demo_v6')
        localStorage.removeItem('medigo_demo_v7')
        setState(seed())
        setCurrentUser(null)
      },

      // ── Bookings ──
      createBooking({ patient, doctor, form, money, paymentMethod, voucher, invoiceDownloadedAt }) {
        const id = 'bk' + String(state.counters.booking).padStart(3, '0')
        const invoiceNo = 'INV-' + String(state.counters.invoice).padStart(4, '0')
        const booking = {
          id,
          patientId: patient.id,
          // Datos de la persona atendida
          patientName: form.patientName,
          relation: form.relation,
          age: form.age,
          emailInvoice: form.emailInvoice,
          address: form.address,
          doctorId: doctor.id,
          modality: form.modality,
          date: form.date,
          time: form.time,
          reason: form.reason,
          status: 'pending',
          ...money,
          paymentMethod,
          invoiceNo,
          voucherRef: voucher ? `${voucher.bank} · ${voucher.reference}` : null,
          voucherImage: voucher && /^https?:/.test(voucher.image || '') ? voucher.image : null,
          certificateStatus: 'none',
          certificateRequested: !!form.certificateRequested,
          invoiceDownloadedAt: invoiceDownloadedAt || null,
          prescription: null,
          certificate: false,
          rating: null,
          review: null,
          createdAt: new Date().toISOString(),
        }
        update((s) => ({
          ...s,
          bookings: [booking, ...s.bookings],
          counters: { ...s.counters, booking: s.counters.booking + 1, invoice: s.counters.invoice + 1 },
        }))
        return booking
      },

      updateBooking(id, patch) {
        update((s) => ({
          ...s,
          bookings: s.bookings.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        }))
      },

      // Doctor completes a visit: diagnosis, prescription and money settlement
      completeVisit(id, { prescription, diagnosis, clinicalNotes = '' }) {
        update((s) => {
          const b = s.bookings.find((x) => x.id === id)
          if (!b) return s
          const doc = s.users[b.doctorId]
          return {
            ...s,
            bookings: s.bookings.map((x) =>
              x.id === id
                ? { ...x, status: 'completed', prescription, diagnosis, clinicalNotes, completedAt: new Date().toISOString() }
                : x
            ),
            users: {
              ...s.users,
              [doc.id]: { ...doc, balance: +(doc.balance + b.doctorEarning).toFixed(2) },
            },
            companyRevenue: +(s.companyRevenue + b.appFee + b.ivaAmount).toFixed(2),
          }
        })
      },

      rateBooking(id, rating, review) {
        update((s) => ({
          ...s,
          bookings: s.bookings.map((b) => (b.id === id ? { ...b, rating, review } : b)),
        }))
      },

      // ── Wallet ──
      topUpWallet(userId, amount) {
        update((s) => {
          const u = s.users[userId]
          return {
            ...s,
            users: { ...s.users, [userId]: { ...u, wallet: +(u.wallet + amount).toFixed(2) } },
          }
        })
      },

      payFromWallet(userId, amount) {
        update((s) => {
          const u = s.users[userId]
          return {
            ...s,
            users: { ...s.users, [userId]: { ...u, wallet: +(u.wallet - amount).toFixed(2) } },
          }
        })
      },

      // ── Vouchers reutilizables ──
      addVoucher(v) {
        update((s) => ({
          ...s,
          vouchers: [...(s.vouchers || []), { ...v, id: 'vc' + Date.now() }],
        }))
      },

      // ── Patient profile ──
      updatePatient(id, patch) {
        update((s) => ({
          ...s,
          users: { ...s.users, [id]: { ...s.users[id], ...patch } },
        }))
      },

      // ── Doctor profile ──
      updateDoctor(id, patch) {
        update((s) => ({
          ...s,
          users: { ...s.users, [id]: { ...s.users[id], ...patch } },
        }))
      },

      // ── Admin ──
      setIva(pct) {
        update((s) => ({ ...s, config: { ...s.config, ivaPct: pct } }))
      },
      setNightSurcharge(amount) {
        update((s) => ({ ...s, config: { ...s.config, nightSurcharge: amount } }))
      },
      setDoctorAvailability(id, available) {
        update((s) => ({
          ...s,
          users: { ...s.users, [id]: { ...s.users[id], available } },
        }))
      },
      // Admin (único lugar de la app): poner al médico Activo o Inactivo
      setDoctorActive(id, active, by = 'Admin') {
        update((s) => ({
          ...s,
          users: { ...s.users, [id]: { ...s.users[id], active } },
          activityLog: [
            { id: 'ac' + Date.now(), type: 'active', doctorId: id, to: active, by, date: new Date().toISOString() },
            ...(s.activityLog || []),
          ],
        }))
      },

      // Admin: marcar liquidación realizada (93% + recargos nocturnos pendientes)
      settleDoctorPayout(doctorId) {
        update((s) => {
          const list = s.bookings.filter((b) => b.doctorId === doctorId && b.status === 'completed' && !b.settled)
          if (list.length === 0) return s
          const amount = +list.reduce((t, b) => t + b.doctorEarning, 0).toFixed(2)
          const night = +list.reduce((t, b) => t + (b.nightSurcharge || 0), 0).toFixed(2)
          const doc = s.users[doctorId]
          const now = new Date().toISOString()
          const ids = new Set(list.map((b) => b.id))
          const payout = {
            id: 'po' + Date.now(),
            doctorId,
            amount,
            night,
            base: +(amount - night).toFixed(2),
            count: list.length,
            frequency: doc.payoutFrequency || 'monthly',
            bookingIds: [...ids],
            date: now,
          }
          return {
            ...s,
            bookings: s.bookings.map((b) => (ids.has(b.id) ? { ...b, settled: true, settledAt: now } : b)),
            payouts: [payout, ...(s.payouts || [])],
            companyBalance: +(s.companyBalance - amount).toFixed(2),
          }
        })
      },
      // ── Registro público de médicos (queda pendiente hasta aprobación) ──
      registerDoctor(data) {
        const username = (data.username || '').trim().toLowerCase()
        if (!username || Object.values(state.users).some((u) => u.username?.toLowerCase() === username)) {
          return { ok: false, error: 'Ese usuario ya existe. Elige otro.' }
        }
        const id = 'reg' + Date.now()
        update((s) => ({
          ...s,
          users: {
            ...s.users,
            [id]: {
              id,
              role: 'doctor',
              username,
              password: data.password,
              name: data.name.trim(),
              email: data.email || `${username}@medigo.com`,
              phone: data.phone || '',
              avatar: data.avatar,
              specialty: data.specialty,
              city: data.city,
              license: data.license || 'SEN-PENDIENTE',
              bio: data.bio || `${data.specialty} en ${data.city}.`,
              rating: 0,
              reviews: 0,
              is24_7: !!data.is24_7,
              modalidad: data.modalidad,
              basePrice: Number(data.basePrice),
              scheduleStart: data.is24_7 ? '00:00' : data.scheduleStart,
              scheduleEnd: data.is24_7 ? '23:59' : data.scheduleEnd,
              documents: data.documents,
              available: true,
              approved: false,
              registrationStatus: 'pending',
              membership: null,
              payoutFrequency: 'monthly',
              balance: 0,
              registeredAt: new Date().toISOString(),
            },
          },
        }))
        return { ok: true, id, username }
      },

      // ── Registro público de pacientes (cuenta activa al instante) ──
      registerPatient(data) {
        const username = (data.username || '').trim().toLowerCase()
        if (!username || Object.values(state.users).some((u) => u.username?.toLowerCase() === username)) {
          return { ok: false, error: 'Ese usuario ya existe. Elige otro.' }
        }
        const id = 'pat' + Date.now()
        update((s) => ({
          ...s,
          users: {
            ...s.users,
            [id]: {
              id,
              role: 'patient',
              username,
              password: data.password,
              name: data.name.trim(),
              email: data.email.trim(),
              phone: data.phone || '',
              avatar: `https://i.pravatar.cc/80?img=${(Date.now() % 60) + 1}`,
              address: '',
              birthdate: data.birthdate || '',
              bloodType: '',
              allergies: '',
              wallet: 0,
              family: [],
            },
          },
        }))
        return { ok: true, id, username }
      },

      // Verificador Médico: aprobar o rechazar a un médico postulante (con observación opcional).
      // Al aprobar se habilita el panel y entra al catálogo (30 días de bienvenida).
      reviewDoctor(id, decision, note = '', by = 'Verificador Médico') {
        update((s) => {
          const u = s.users[id]
          if (!u) return s
          const approve = decision === 'approved'
          const entry = {
            id: 'rv' + Date.now(),
            doctorId: id,
            decision,
            note: note.trim(),
            by,
            date: new Date().toISOString(),
          }
          const next = approve
            ? {
                ...u,
                approved: true,
                registrationStatus: 'approved',
                reviewNote: entry.note,
                documents: (u.documents || []).map((d) => ({ ...d, verified: true })),
                membership: u.membership || {
                  plan: 'welcome',
                  paidUntil: new Date(Date.now() + 30 * DAY_MS).toISOString(),
                },
              }
            : { ...u, approved: false, registrationStatus: 'rejected', reviewNote: entry.note }
          return { ...s, users: { ...s.users, [id]: next }, reviewLog: [entry, ...(s.reviewLog || [])] }
        })
      },

      // ── Membresía: pago con tarjeta o transferencia (todo ingresa a la empresa) ──
      payMembership(doctorId, planId, method, voucher, extra = {}) {
        const plan = planById(planId)
        update((s) => {
          const u = s.users[doctorId]
          const paidUntil = renewedUntil(u, planId)
          const payment = {
            id: 'mp' + Date.now(),
            receiptNo: 'REC-' + String((s.membershipPayments || []).length + 1).padStart(4, '0'),
            doctorId,
            plan: planId,
            amount: plan.price,
            method,
            voucherRef: voucher ? `${voucher.bank} · ${voucher.reference}` : null,
            voucherImage: voucher && (/^https?:/.test(voucher.image || '') || (voucher.image || '').length < 300000) ? voucher.image : null,
            cardLast4: method === 'card' ? (extra.cardLast4 || '4242') : null,
            date: new Date().toISOString(),
            paidUntil,
          }
          return {
            ...s,
            users: { ...s.users, [doctorId]: { ...u, membership: { plan: planId, paidUntil } } },
            membershipPayments: [payment, ...(s.membershipPayments || [])],
            companyRevenue: +(s.companyRevenue + plan.price).toFixed(2),
            companyBalance: +(s.companyBalance + plan.price).toFixed(2),
          }
        })
      },

      // Simulación para probar prórroga/vencimiento sobre el médico indicado
      simulateMembership(doctorId, kind) {
        update((s) => {
          const u = s.users[doctorId]
          const now = Date.now()
          const cur = u.membership?.paidUntil ? new Date(u.membership.paidUntil).getTime() : now
          let next = cur
          if (kind === 'in4days') next = now + 4 * DAY_MS - 60000
          if (kind === 'expireNow') next = now - 60000
          if (kind === 'day1') next = cur - DAY_MS
          if (kind === 'day3') next = cur - 3 * DAY_MS
          return {
            ...s,
            users: {
              ...s.users,
              [doctorId]: { ...u, membership: { plan: u.membership?.plan || 'monthly', paidUntil: new Date(next).toISOString() } },
            },
          }
        })
      },

      // ── Certificado médico express: entregar y firmar ──
      deliverCertificate(bookingId, data) {
        update((s) => ({
          ...s,
          bookings: s.bookings.map((b) =>
            b.id === bookingId
              ? { ...b, certificate: true, certificateStatus: 'delivered', certificateData: data, certificateDeliveredAt: new Date().toISOString() }
              : b
          ),
        }))
      },
      signCertificate(bookingId) {
        update((s) => {
          const b = s.bookings.find((x) => x.id === bookingId)
          const doc = b && s.users[b.doctorId]
          if (!b || !doc) return s
          return {
            ...s,
            bookings: s.bookings.map((x) =>
              x.id === bookingId
                ? { ...x, certificateStatus: 'signed', certificateSignedBy: doc.name, certificateSignedAt: new Date().toISOString() }
                : x
            ),
          }
        })
      },

      // ── Seguimiento (próxima atención) por paciente atendido ──
      setFollowUp({ doctorId, patientId, patientName, relation, date, time }) {
        const id = `fu-${doctorId}-${patientId}-${patientName}`
        update((s) => ({
          ...s,
          followUps: [
            { id, doctorId, patientId, patientName, relation, date, time, createdAt: new Date().toISOString() },
            ...(s.followUps || []).filter((f) => f.id !== id),
          ],
        }))
      },
      clearFollowUp(id) {
        update((s) => ({ ...s, followUps: (s.followUps || []).filter((f) => f.id !== id) }))
      },
      addDoctor(doc) {
        const id = 'doctor' + (Object.values(state.users).filter((u) => u.role === 'doctor').length + 1)
        update((s) => ({
          ...s,
          users: {
            ...s.users,
            [id]: {
              id,
              role: 'doctor',
              rating: 0,
              reviews: 0,
              available: true,
              balance: 0,
              is24_7: false,
              ...doc,
            },
          },
        }))
      },
      withdrawDoctorBalance(id, amount) {
        update((s) => {
          const u = s.users[id]
          return {
            ...s,
            users: { ...s.users, [id]: { ...u, balance: +(u.balance - amount).toFixed(2) } },
            companyBalance: +(s.companyBalance - amount).toFixed(2),
          }
        })
      },
    }
  }, [state])

  const value = { state, currentUser, ...actions }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export const useApp = () => {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
