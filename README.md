# MediGo (prototipo)

Prototipo interactivo multi-rol (Paciente, Médico, Admin) tipo "Uber de servicios médicos" para Ecuador (USD).
React + Vite + Tailwind CSS + lucide-react + jsPDF. Todo se simula en el navegador (Context + `localStorage`): no hay backend ni pagos reales.

## Ejecutar

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # build de producción
```

## Cuentas de prueba

| Rol | Usuario | Contraseña |
|---|---|---|
| Admin | `admin` | `admin123` |
| Paciente | `carlos.lopez` | `123456` |
| Médico | `dr.andres` | `123456` |

El login tiene botones de acceso rápido y "Resetear Datos Demo". También se puede registrar un paciente nuevo o un médico (queda pendiente hasta que el Admin lo apruebe).

## Reglas financieras

- IVA configurable por el Admin (15% por defecto).
- Tarifa base B: 7% para la app y 93% para el médico.
- Recargo nocturno de +$5: solo médico 24/7, modalidad a domicilio y hora entre 22:00 y 06:00. Va 100% al médico y no cambia el 7% de la app.
- Todo pago del paciente entra a la empresa. Membresías de médicos: $5/mes, $30/6 meses, $55/año.
