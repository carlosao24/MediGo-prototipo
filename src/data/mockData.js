// ─── Mock seed data (v2) ─────────────────────────────────────────────────────

export const SPECIALTIES = [
  'Medicina General',
  'Pediatría',
  'Cardiología',
  'Endocrinología',
  'Traumatología',
  'Enfermería',
]

// Modalidad del médico → servicios que puede prestar
const SERVICES_BY_MODALIDAD = {
  'Solo Domicilio': ['A domicilio'],
  'Solo Consultorio': ['En consulta'],
  Híbrido: ['En consulta', 'A domicilio', 'Videoconsulta'],
}

export function servicesFor(doctor) {
  return SERVICES_BY_MODALIDAD[doctor.modalidad] || ['En consulta']
}

// Fechas relativas a hoy para que la demo siempre se vea vigente
const DAY = 86400000
const isoIn = (days) => new Date(Date.now() + days * DAY).toISOString()
const dayStr = (days) => isoIn(days).slice(0, 10)

// URL de foto por médico (i.pravatar.cc, 1–70 funcionales)
const photo = (n) => `https://i.pravatar.cc/160?img=${n}`

// Documento de respaldo (título / permiso) con URL plantilla funcional
const doc = (label, code) => ({
  type: label,
  code,
  url: `https://placehold.co/700x500/0F4C81/white/png?text=${encodeURIComponent(label + '+' + code)}`,
  verified: true,
})

export const MOCK_USERS = {
  /* ─────────── ADMIN ─────────── */
  admin: {
    id: 'admin',
    role: 'admin',
    username: 'admin',
    password: 'admin123',
    name: 'Admin',
    email: 'admin@medigo.com',
    avatar: 'https://i.pravatar.cc/80?img=68',
  },

  /* ─────────── VERIFICADOR MÉDICO (revisa títulos y permisos) ─────────── */
  verificador: {
    id: 'verificador',
    role: 'verifier',
    username: 'verificador',
    password: 'verificador123',
    name: 'Verificador Médico',
    email: 'verificador@medigo.com',
    avatar: 'https://i.pravatar.cc/80?img=33',
  },

  /* ─────────── PACIENTE DEMO ─────────── */
  patient1: {
    id: 'patient1',
    role: 'patient',
    username: 'carlos.lopez',
    password: '123456',
    name: 'Carlos López',
    email: 'carlos.lopez@demo.com',
    phone: '+593 99 111 2233',
    avatar: 'https://i.pravatar.cc/80?img=52',
    address: 'Av. Amazonas N34-120, Quito',
    birthdate: '1987-03-12',
    bloodType: 'O+',
    allergies: 'Ninguna conocida',
    wallet: 120.0,
    // Familiares a cargo (para reservar en su nombre)
    family: [
      { id: 'fam1', name: 'María Fernanda Ríos', relation: 'Cónyuge', birthdate: '1989-07-22', bloodType: 'A+', allergies: 'Sulfamidas' },
      { id: 'fam2', name: 'Sofía López Ríos', relation: 'Hija', birthdate: '2016-05-30', bloodType: 'O+', allergies: 'Ninguna' },
      { id: 'fam3', name: 'Jorge López Sr.', relation: 'Padre', birthdate: '1958-11-08', bloodType: 'B+', allergies: 'Penicilina' },
    ],
  },

  /* ─────────── MÉDICO DEMO (con bandeja de solicitudes) ─────────── */
  'dr.andres': {
    id: 'dr.andres',
    role: 'doctor',
    username: 'dr.andres',
    password: '123456',
    name: 'Dr. Andrés Salazar',
    email: 'andres.salazar@medigo.com',
    phone: '+593 98 222 3344',
    specialty: 'Medicina General',
    city: 'Quito',
    avatar: photo(11),
    license: 'SEN-1101',
    bio: 'Médico general con 12 años de experiencia en atención domiciliaria y urgencias menores.',
    rating: 4.9,
    reviews: 143,
    is24_7: true,
    modalidad: 'Híbrido',
    basePrice: 32,
    available: true,
    approved: true,
    registrationStatus: 'approved',
    membership: { plan: 'monthly', paidUntil: isoIn(12) },
    payoutFrequency: 'weekly',
    balance: 275.5,
    scheduleStart: '00:00',
    scheduleEnd: '23:59',
    documents: [doc('Título Médico', 'CEU-2009-1145'), doc('Permiso SEN Esc.', 'SEN-1101')],
  },

  /* ─────────── RESTO DE MÉDICOS (3 × 6 especialidades) ─────────── */
  doctor2: mkDoctor('doctor2', 'Dra. Patricia Zurita', 'Medicina General', 'Guayaquil', photo(45), { modalidad: 'Solo Consultorio', basePrice: 25, rating: 4.7, reviews: 89, is24_7: false, schedule: ['08:00', '18:00'] }),
  doctor3: mkDoctor('doctor3', 'Dr. Miguel Ángel Cando', 'Medicina General', 'Cuenca', photo(13), { modalidad: 'Solo Domicilio', basePrice: 38, rating: 4.6, reviews: 54, is24_7: true }),

  doctor4: mkDoctor('doctor4', 'Dra. Lucía Ramírez', 'Pediatría', 'Guayaquil', photo(25), { modalidad: 'Híbrido', basePrice: 40, rating: 4.8, reviews: 95, is24_7: false, schedule: ['09:00', '17:00'] }),
  doctor5: mkDoctor('doctor5', 'Dr. Danny Vera', 'Pediatría', 'Quito', photo(14), { modalidad: 'Solo Consultorio', basePrice: 35, rating: 4.9, reviews: 121, is24_7: false, schedule: ['08:00', '16:00'] }),
  doctor6: mkDoctor('doctor6', 'Dra. Estefanía Pino', 'Pediatría', 'Quito', photo(20), { modalidad: 'Solo Domicilio', basePrice: 45, rating: 4.7, reviews: 38, is24_7: true }),

  doctor7: mkDoctor('doctor7', 'Dr. Marcos Espinoza', 'Cardiología', 'Quito', photo(15), { modalidad: 'Híbrido', basePrice: 60, rating: 5.0, reviews: 212, is24_7: true }),
  doctor8: mkDoctor('doctor8', 'Dra. Viviana Muñoz', 'Cardiología', 'Guayaquil', photo(32), { modalidad: 'Solo Consultorio', basePrice: 55, rating: 4.8, reviews: 77, is24_7: false, schedule: ['10:00', '18:00'] }),
  doctor9: mkDoctor('doctor9', 'Dr. Hernán Quiñónez', 'Cardiología', 'Cuenca', photo(9), { modalidad: 'Solo Domicilio', basePrice: 70, rating: 4.6, reviews: 29, is24_7: true }),

  doctor10: mkDoctor('doctor10', 'Dra. Gabriela Villagómez', 'Endocrinología', 'Quito', photo(26), { modalidad: 'Híbrido', basePrice: 50, rating: 4.9, reviews: 68, is24_7: false, schedule: ['08:00', '17:00'] }),
  doctor11: mkDoctor('doctor11', 'Dr. Raúl Ballesteros', 'Endocrinología', 'Guayaquil', photo(33), { modalidad: 'Solo Consultorio', basePrice: 48, rating: 4.7, reviews: 51, is24_7: false, schedule: ['09:00', '16:00'] }),
  doctor12: mkDoctor('doctor12', 'Dra. Paulina Cárdenas', 'Endocrinología', 'Quito', photo(47), { modalidad: 'Solo Domicilio', basePrice: 62, rating: 4.8, reviews: 19, is24_7: true }),

  doctor13: mkDoctor('doctor13', 'Dr. Santiago Almeida', 'Traumatología', 'Quito', photo(16), { modalidad: 'Híbrido', basePrice: 45, rating: 4.8, reviews: 133, is24_7: true }),
  doctor14: mkDoctor('doctor14', 'Dr. Fabricio Oña', 'Traumatología', 'Guayaquil', photo(36), { modalidad: 'Solo Consultorio', basePrice: 42, rating: 4.6, reviews: 64, is24_7: false, schedule: ['08:00', '18:00'] }),
  doctor15: mkDoctor('doctor15', 'Dra. Cristina Mantilla', 'Traumatología', 'Cuenca', photo(24), { modalidad: 'Solo Domicilio', basePrice: 58, rating: 4.9, reviews: 47, is24_7: true }),

  doctor16: mkDoctor('doctor16', 'Lic. Rosa Cumbal', 'Enfermería', 'Quito', photo(48), { modalidad: 'Híbrido', basePrice: 18, rating: 4.9, reviews: 201, is24_7: true }),
  doctor17: mkDoctor('doctor17', 'Lic. Jorge Guamán', 'Enfermería', 'Guayaquil', photo(18), { modalidad: 'Solo Domicilio', basePrice: 15, rating: 4.8, reviews: 156, is24_7: true }),
  doctor18: mkDoctor('doctor18', 'Lic. Karina Salcedo', 'Enfermería', 'Quito', photo(29), { modalidad: 'Solo Consultorio', basePrice: 14, rating: 4.7, reviews: 88, is24_7: false, schedule: ['07:00', '15:00'] }),
}

function mkDoctor(id, name, specialty, city, avatar, opts = {}) {
  const [scheduleStart, scheduleEnd] = opts.schedule || ['00:00', '23:59']
  return {
    id,
    role: 'doctor',
    username: id,
    password: '123456',
    name,
    email: `${id}@medigo.com`,
    phone: '+593 9 000 0000',
    specialty,
    city,
    avatar,
    license: 'SEN-' + (1000 + Number(id.replace(/\D/g, '')) * 7),
    bio: `${specialty} con práctica profesional en ${city}.`,
    rating: opts.rating || 4.7,
    reviews: opts.reviews || 30,
    is24_7: opts.is24_7 || false,
    modalidad: opts.modalidad || 'Híbrido',
    basePrice: opts.basePrice || 30,
    available: true,
    approved: true,
    registrationStatus: 'approved',
    membership: { plan: 'monthly', paidUntil: isoIn(20) },
    payoutFrequency: 'monthly',
    balance: 0,
    scheduleStart,
    scheduleEnd,
    documents: [doc('Título Profesional', `CEU-${id}`), doc('Permiso SEN', `SEN-${id}`)],
  }
}

/* ─── Vouchers de transferencia reutilizables (demo) ─────────────────────── */
export const MOCK_VOUCHERS = [
  {
    id: 'vc1',
    bank: 'Banco Pichincha',
    reference: 'TRF-884521',
    amount: 50,
    date: '2025-06-28',
    image: 'https://placehold.co/600x400/10B981/white/png?text=Voucher+Banco+Pichincha+TRF-884521',
  },
  {
    id: 'vc2',
    bank: 'Banco del Pacífico',
    reference: 'TRF-903117',
    amount: 100,
    date: '2025-07-02',
    image: 'https://placehold.co/600x400/0F4C81/white/png?text=Voucher+Pac%5C%edfico+TRF-903117',
  },
  {
    id: 'vc3',
    bank: 'Banco de Guayaquil',
    reference: 'TRF-771209',
    amount: 150,
    date: '2025-07-05',
    image: 'https://placehold.co/600x400/F59E0B/white/png?text=Voucher+Guayaquil+TRF-771209',
  },
]

/* ─── Historial de ejemplo (Carlos + familiares) y bandeja del médico ─────── */
export const INITIAL_BOOKINGS = [
  // Bandeja del Dr. Andrés: solicitudes pendientes
  {
    id: 'bk001',
    patientId: 'patient1',
    patientName: 'Sofía López Ríos',
    relation: 'Hijo/a',
    age: 9,
    address: 'Av. Amazonas N34-120, Quito',
    emailInvoice: 'carlos.lopez@demo.com',
    certificateRequested: true,
    voucherRef: 'Banco Pichincha · TRF-884521',
    voucherImage: 'https://placehold.co/600x400/10B981/white/png?text=Voucher+Banco+Pichincha+TRF-884521',
    doctorId: 'dr.andres',
    modality: 'A domicilio',
    date: dayStr(1),
    time: '23:30',
    reason: 'Fiebre alta y tos desde anoche',
    status: 'pending',
    basePrice: 32, nightSurcharge: 5, subtotal: 37, ivaPct: 15, ivaAmount: 5.55,
    total: 42.55, appFee: 2.24, doctorEarning: 34.76,
    paymentMethod: 'transfer', invoiceNo: 'INV-0001',
    prescription: null, certificate: false, rating: null, review: null,
    createdAt: '2025-07-21T20:00:00Z',
  },
  {
    id: 'bk002',
    patientId: 'patient1',
    patientName: 'Carlos López',
    relation: 'Yo mismo',
    age: 38,
    address: 'Av. Amazonas N34-120, Quito',
    emailInvoice: 'carlos.lopez@demo.com',
    certificateRequested: false,
    doctorId: 'dr.andres',
    modality: 'En consulta',
    date: dayStr(2),
    time: '10:00',
    reason: 'Control de presión arterial',
    status: 'pending',
    basePrice: 32, nightSurcharge: 0, subtotal: 32, ivaPct: 15, ivaAmount: 4.8,
    total: 36.8, appFee: 2.24, doctorEarning: 29.76,
    paymentMethod: 'card', invoiceNo: 'INV-0002',
    prescription: null, certificate: false, rating: null, review: null,
    createdAt: '2025-07-20T15:00:00Z',
  },
  // Historial completado de Carlos y familiares
  {
    id: 'bk003',
    patientId: 'patient1',
    patientName: 'Carlos López',
    relation: 'Yo mismo',
    age: 38,
    doctorId: 'doctor7',
    modality: 'En consulta',
    date: '2025-06-10',
    time: '09:00',
    reason: 'Palpitaciones ocasionales',
    status: 'completed',
    basePrice: 60, nightSurcharge: 0, subtotal: 60, ivaPct: 15, ivaAmount: 9,
    total: 69, appFee: 4.2, doctorEarning: 55.8,
    paymentMethod: 'wallet', invoiceNo: 'INV-0003',
    prescription: 'Examen de laboratorio (perfil lipídico). Control en 3 meses.',
    clinicalNotes: 'ECG en consulta sin alteraciones. Refiere estrés laboral y alto consumo de cafeína; se aconseja reducirlo.',
    certificate: true, diagnosis: 'Palpitaciones benignas, sin patología estructural',
    rating: 5, review: 'Excelente explicación del médico.',
    createdAt: '2025-06-08T10:00:00Z',
  },
  {
    id: 'bk004',
    patientId: 'patient1',
    patientName: 'Jorge López Sr. (padre)',
    relation: 'Padre/Madre',
    age: 66,
    doctorId: 'doctor16',
    modality: 'A domicilio',
    date: '2025-06-18',
    time: '03:00',
    reason: 'Cuidados post-quirúrgicos, curación de herida',
    status: 'completed',
    basePrice: 18, nightSurcharge: 5, subtotal: 23, ivaPct: 15, ivaAmount: 3.45,
    total: 26.45, appFee: 1.26, doctorEarning: 21.74,
    paymentMethod: 'wallet', invoiceNo: 'INV-0004',
    prescription: 'Curación diaria con solución antiséptica.',
    clinicalNotes: 'Paciente alérgico a penicilina: evitar antibióticos de esa familia. Herida limpia, sin signos de infección.',
    certificate: false, diagnosis: 'Herida quirúrgica en evolución favorable',
    rating: 5, review: 'Muy puntual y amable a las 3am.',
    createdAt: '2025-06-17T22:00:00Z',
  },
  {
    id: 'bk005',
    patientId: 'patient1',
    patientName: 'María Fernanda Ríos (cónyuge)',
    doctorId: 'doctor10',
    modality: 'En consulta',
    date: '2025-07-01',
    time: '11:00',
    reason: 'Control de tiroides',
    status: 'confirmed',
    basePrice: 50, nightSurcharge: 0, subtotal: 50, ivaPct: 15, ivaAmount: 7.5,
    total: 57.5, appFee: 3.5, doctorEarning: 46.5,
    paymentMethod: 'card', invoiceNo: 'INV-0005',
    prescription: null, certificate: false, rating: null, review: null,
    createdAt: '2025-06-28T09:00:00Z',
  },
  // Otra paciente usando el marketplace (variedad)
  {
    id: 'bk006',
    patientId: 'patient1',
    patientName: 'Sofía López Ríos (hija)',
    relation: 'Hijo/a',
    age: 9,
    doctorId: 'doctor4',
    modality: 'Videoconsulta',
    date: '2025-07-08',
    time: '16:00',
    reason: 'Control de vacunas',
    status: 'completed',
    basePrice: 40, nightSurcharge: 0, subtotal: 40, ivaPct: 15, ivaAmount: 6,
    total: 46, appFee: 2.8, doctorEarning: 37.2,
    paymentMethod: 'wallet', invoiceNo: 'INV-0006',
    prescription: 'Esquema de vacunación al día.',
    clinicalNotes: 'Peso y talla en percentil 50. Sin reacciones adversas a vacunas previas.',
    certificate: true, diagnosis: 'Paciente pediátrica sana',
    rating: 4, review: 'Buena atención por video.',
    createdAt: '2025-07-07T12:00:00Z',
  },
  // Atenciones completadas del Dr. Andrés (historial familiar de Carlos)
  doneByAndres('bk007', 'INV-0007', 'Carlos López', 'Yo mismo', 38, -3, 'Control de presión arterial', 'Hipertensión leve controlada', 'Dieta baja en sal. Control en 1 mes.', {
    modality: 'En consulta', certificateRequested: true, certificate: true, certificateStatus: 'signed', rating: 5, review: 'Muy atento y claro.',
    clinicalNotes: 'PA 135/85 mmHg. Se indica monitoreo domiciliario dos veces por semana.',
    certificateData: { diagnosis: 'Hipertensión leve controlada', restDays: 0, notes: 'Apto para actividades laborales.' },
  }),
  doneByAndres('bk008', 'INV-0008', 'Sofía López Ríos', 'Hijo/a', 9, -5, 'Fiebre y dolor de garganta', 'Faringitis viral', 'Paracetamol 250 mg c/8h por 3 días. Abundante líquido.', {
    modality: 'A domicilio', certificateRequested: true, certificate: false, certificateStatus: 'none',
  }),
  doneByAndres('bk009', 'INV-0009', 'María Fernanda Ríos', 'Esposo/a', 36, -9, 'Migraña recurrente', 'Cefalea tensional', 'Ibuprofeno 400 mg si hay dolor. Control de estrés.', {
    modality: 'En consulta', certificateRequested: false,
  }),
  doneByAndres('bk010', 'INV-0010', 'Carlos López', 'Yo mismo', 38, -24, 'Dolor lumbar', 'Lumbalgia mecánica', 'Reposo relativo y calor local.', {
    modality: 'A domicilio', certificateRequested: false, rating: 5, review: 'Excelente.',
  }),
]

// Construye una atención ya completada (día, sin recargo nocturno) de dr.andres
function doneByAndres(id, invoiceNo, patientName, relation, age, daysAgo, reason, diagnosis, prescription, extra = {}) {
  const date = dayStr(daysAgo)
  return {
    id,
    patientId: 'patient1',
    patientName,
    relation,
    age,
    address: 'Av. Amazonas N34-120, Quito',
    emailInvoice: 'carlos.lopez@demo.com',
    doctorId: 'dr.andres',
    modality: 'En consulta',
    date,
    time: '11:00',
    reason,
    status: 'completed',
    basePrice: 32, nightSurcharge: 0, subtotal: 32, ivaPct: 15, ivaAmount: 4.8,
    total: 36.8, appFee: 2.24, doctorEarning: 29.76,
    paymentMethod: 'card',
    invoiceNo,
    certificateRequested: false,
    certificate: false,
    certificateStatus: 'none',
    diagnosis,
    prescription,
    rating: null,
    review: null,
    completedAt: isoIn(daysAgo),
    createdAt: isoIn(daysAgo - 1),
    ...extra,
  }
}

export const INITIAL_CONFIG = {
  ivaPct: 15,
  appFeePct: 7,
  nightSurcharge: 5.0,
  nightStart: 22,
  nightEnd: 6,
  currency: 'USD',
  appName: 'MediGo',
}

export const MODALITIES = ['A domicilio', 'En consulta', 'Videoconsulta']

/* ─── Variedad de planes y pagos de membresía sembrados ──────────────────── */
MOCK_USERS.doctor4.membership = { plan: 'semester', paidUntil: isoIn(60) }
MOCK_USERS.doctor7.membership = { plan: 'semester', paidUntil: isoIn(90) }
MOCK_USERS.doctor10.membership = { plan: 'annual', paidUntil: isoIn(200) }
MOCK_USERS.doctor13.membership = { plan: 'annual', paidUntil: isoIn(300) }

const PLAN_INFO = { monthly: { price: 5, months: 1 }, semester: { price: 30, months: 6 }, annual: { price: 55, months: 12 } }

// Un pago por cada médico aprobado: alterna tarjeta y transferencia (voucher de prueba)
export const INITIAL_MEMBERSHIP_PAYMENTS = Object.values(MOCK_USERS)
  .filter((u) => u.role === 'doctor' && u.membership)
  .map((d, i) => {
    const info = PLAN_INFO[d.membership.plan]
    const paidDate = new Date(d.membership.paidUntil)
    paidDate.setMonth(paidDate.getMonth() - info.months)
    const card = i % 2 === 0
    const v = MOCK_VOUCHERS[i % MOCK_VOUCHERS.length]
    return {
      id: `mp-seed-${i + 1}`,
      receiptNo: `REC-${String(i + 1).padStart(4, '0')}`,
      doctorId: d.id,
      plan: d.membership.plan,
      amount: info.price,
      method: card ? 'card' : 'transfer',
      cardLast4: card ? String(4000 + ((i * 137) % 5000)).padStart(4, '0') : null,
      voucherRef: card ? null : `${v.bank} · ${v.reference}`,
      voucherImage: card ? null : v.image,
      date: paidDate.toISOString(),
      paidUntil: d.membership.paidUntil,
    }
  })

/* ─── Registro inicial de revisiones del Verificador Médico ──────────────── */
export const INITIAL_REVIEW_LOG = Object.values(MOCK_USERS)
  .filter((u) => u.role === 'doctor')
  .map((d, i) => ({
    id: `rv-seed-${i + 1}`,
    doctorId: d.id,
    decision: 'approved',
    note: i % 3 === 0 ? 'Título profesional y permiso SEN verificados.' : '',
    by: 'Verificador Médico',
    date: isoIn(-120 + i * 3),
  }))
