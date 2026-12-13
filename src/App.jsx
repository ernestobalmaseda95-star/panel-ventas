import { useMemo, useState } from 'react'

// Demo de cuadro de mando de ventas.
// Datos de ejemplo generados al vuelo; se puede cargar un CSV propio
// con columnas: fecha;region;producto;canal;unidades;importe

const REGIONES = ['Norte', 'Centro', 'Sur', 'Este']
const PRODUCTOS = [
  { nombre: 'Fibra 600 Mb', precio: 35 },
  { nombre: 'Fibra 1 Gb', precio: 45 },
  { nombre: 'Móvil ilimitado', precio: 20 },
  { nombre: 'Pack fibra + móvil', precio: 55 },
]
const CANALES = ['Tienda', 'Online', 'Puerta a puerta']
const PALETA = ['#7c3aed', '#0ea5e9', '#f59e0b', '#10b981', '#ef4444']

// Generador pseudoaleatorio con semilla: los datos de ejemplo salen siempre iguales.
function aleatorio(semilla) {
  let s = semilla
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

function datosEjemplo() {
  const r = aleatorio(42)
  const filas = []
  const hoy = new Date()
  for (let m = 11; m >= 0; m--) {
    const mes = new Date(hoy.getFullYear(), hoy.getMonth() - m, 1)
    const tendencia = 1 + (11 - m) * 0.04
    for (const region of REGIONES) {
      for (const p of PRODUCTOS) {
        for (const canal of CANALES) {
          const unidades = Math.round((8 + r() * 30) * tendencia * (canal === 'Online' ? 1.3 : 1) * (region === 'Centro' ? 1.4 : 1))
          filas.push({ fecha: `${mes.getFullYear()}-${String(mes.getMonth() + 1).padStart(2, '0')}-15`, region, producto: p.nombre, canal, unidades, importe: unidades * p.precio })
        }
      }
    }
  }
  return filas
}

function leerCSV(texto) {
  const lineas = texto.replace(/^﻿/, '').trim().split(/\r?\n/)
  const sep = lineas[0].includes(';') ? ';' : ','
  const cab = lineas[0].split(sep).map((c) => c.trim().toLowerCase())
  const falta = ['fecha', 'region', 'producto', 'canal', 'unidades', 'importe'].filter((c) => !cab.includes(c))
  if (falta.length) throw new Error(`Faltan columnas: ${falta.join(', ')}`)
  return lineas.slice(1).filter(Boolean).map((l) => {
    const v = l.split(sep)
    const o = Object.fromEntries(cab.map((c, i) => [c, (v[i] ?? '').trim()]))
    return { ...o, unidades: Number(o.unidades) || 0, importe: Number(String(o.importe).replace(',', '.')) || 0 }
  })
}

const euros = (n) => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const nombreMes = (ym) => new Date(ym + '-15').toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })
const sumaPor = (filas, clave) => {
  const m = new Map()
  for (const f of filas) m.set(f[clave], (m.get(f[clave]) ?? 0) + f.importe)
  return [...m.entries()].sort((a, b) => b[1] - a[1])
}

export default function App() {
  const [filas, setFilas] = useState(datosEjemplo)
  const [region, setRegion] = useState('')
  const [canal, setCanal] = useState('')
  const [error, setError] = useState('')

  const meses = useMemo(() => [...new Set(filas.map((f) => f.fecha.slice(0, 7)))].sort(), [filas])
  const [desde, setDesde] = useState(meses[0])
  const [hasta, setHasta] = useState(meses.at(-1))

  const filtradas = useMemo(
    () => filas.filter((f) => (!region || f.region === region) && (!canal || f.canal === canal) && f.fecha.slice(0, 7) >= desde && f.fecha.slice(0, 7) <= hasta),
    [filas, region, canal, desde, hasta],
  )

  const porMes = useMemo(() => {
    const m = new Map(meses.filter((x) => x >= desde && x <= hasta).map((x) => [x, 0]))
    for (const f of filtradas) m.set(f.fecha.slice(0, 7), (m.get(f.fecha.slice(0, 7)) ?? 0) + f.importe)
    return [...m.entries()]
  }, [filtradas, meses, desde, hasta])

  const total = filtradas.reduce((s, f) => s + f.importe, 0)
  const unidades = filtradas.reduce((s, f) => s + f.unidades, 0)
  const ultimo = porMes.at(-1)?.[1] ?? 0
  const penultimo = porMes.at(-2)?.[1] ?? 0
  const variacion = penultimo ? ((ultimo - penultimo) / penultimo) * 100 : 0

  const cargarArchivo = async (e) => {
    const archivo = e.target.files?.[0]
    if (!archivo) return
    try {
      const nuevas = leerCSV(await archivo.text())
      if (!nuevas.length) throw new Error('El archivo no tiene filas.')
      const ms = [...new Set(nuevas.map((f) => f.fecha.slice(0, 7)))].sort()
      setFilas(nuevas); setDesde(ms[0]); setHasta(ms.at(-1)); setRegion(''); setCanal(''); setError('')
    } catch (err) {
      setError(err.message)
    }
    e.target.value = ''
  }

  const regiones = [...new Set(filas.map((f) => f.region))]
  const canales = [...new Set(filas.map((f) => f.canal))]

  return (
    <>
      <header className="app">
        <div>
          <h1>📊 Panel de ventas</h1>
          <p>Demo · cuadro de mando con filtros, KPIs y gráficos (sin librerías externas)</p>
        </div>
        <label className="btn" style={{ display: 'inline-flex', cursor: 'pointer' }}>
          ⬆ Cargar CSV propio
          <input type="file" accept=".csv,text/csv" onChange={cargarArchivo} hidden />
        </label>
      </header>
      {error && <p className="aviso mal">{error}</p>}

      <section className="tarjeta">
        <div className="fila">
          <label>Región<select value={region} onChange={(e) => setRegion(e.target.value)}><option value="">Todas</option>{regiones.map((r) => <option key={r}>{r}</option>)}</select></label>
          <label>Canal<select value={canal} onChange={(e) => setCanal(e.target.value)}><option value="">Todos</option>{canales.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label>Desde<select value={desde} onChange={(e) => setDesde(e.target.value)}>{meses.map((m) => <option key={m} value={m}>{nombreMes(m)}</option>)}</select></label>
          <label>Hasta<select value={hasta} onChange={(e) => setHasta(e.target.value)}>{meses.map((m) => <option key={m} value={m}>{nombreMes(m)}</option>)}</select></label>
        </div>
      </section>

      <div className="rejilla">
        <Kpi titulo="Facturación" valor={euros(total)} />
        <Kpi titulo="Unidades vendidas" valor={unidades.toLocaleString('es-ES')} />
        <Kpi titulo="Ticket medio" valor={euros(unidades ? total / unidades : 0)} />
        <Kpi titulo="Último mes vs anterior" valor={`${variacion >= 0 ? '▲' : '▼'} ${Math.abs(variacion).toFixed(1)} %`} tono={variacion >= 0 ? 'ok' : 'mal'} />
      </div>

      <section className="tarjeta">
        <h2>Evolución mensual</h2>
        <Barras datos={porMes.map(([m, v]) => [nombreMes(m), v])} />
      </section>

      <div className="rejilla">
        <section className="tarjeta"><h2>Por producto</h2><Ranking datos={sumaPor(filtradas, 'producto')} total={total} /></section>
        <section className="tarjeta"><h2>Por canal</h2><Donut datos={sumaPor(filtradas, 'canal')} total={total} /></section>
        <section className="tarjeta"><h2>Por región</h2><Ranking datos={sumaPor(filtradas, 'region')} total={total} /></section>
      </div>

      <footer className="app">Proyecto de demostración · React + Vite · Los datos de ejemplo son inventados.</footer>
    </>
  )
}

function Kpi({ titulo, valor, tono }) {
  return (
    <section className="tarjeta">
      <p className="gris" style={{ margin: 0 }}>{titulo}</p>
      <p className="cifra" style={tono ? { color: `var(--${tono})` } : undefined}>{valor}</p>
    </section>
  )
}

function Barras({ datos }) {
  const [activa, setActiva] = useState(null)
  const max = Math.max(1, ...datos.map(([, v]) => v))
  const ancho = 720, alto = 240, margen = 30
  const paso = (ancho - margen) / Math.max(1, datos.length)
  return (
    <svg viewBox={`0 0 ${ancho} ${alto + 30}`} style={{ width: '100%', height: 'auto' }} role="img" aria-label="Facturación por mes">
      {[0, 0.25, 0.5, 0.75, 1].map((t) => (
        <line key={t} x1={margen} x2={ancho} y1={alto - t * (alto - 20)} y2={alto - t * (alto - 20)} stroke="var(--borde)" />
      ))}
      {datos.map(([etiqueta, v], i) => {
        const h = (v / max) * (alto - 20)
        const x = margen + i * paso + paso * 0.15
        return (
          <g key={etiqueta} onMouseEnter={() => setActiva(i)} onMouseLeave={() => setActiva(null)}>
            <rect x={x} y={alto - h} width={paso * 0.7} height={h} rx="4" fill="var(--acento)" opacity={activa == null || activa === i ? 1 : 0.45} />
            <text x={x + paso * 0.35} y={alto + 18} textAnchor="middle" fontSize="11" fill="var(--gris)">{etiqueta}</text>
            {activa === i && <text x={x + paso * 0.35} y={alto - h - 6} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--texto)">{euros(v)}</text>}
          </g>
        )
      })}
    </svg>
  )
}

function Ranking({ datos, total }) {
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {datos.map(([nombre, v], i) => (
        <div key={nombre}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.9rem' }}>
            <span>{nombre}</span><strong>{euros(v)}</strong>
          </div>
          <div style={{ height: 8, background: 'var(--acento-suave)', borderRadius: 4 }}>
            <div style={{ width: `${total ? (v / total) * 100 : 0}%`, height: '100%', background: PALETA[i % PALETA.length], borderRadius: 4 }} />
          </div>
        </div>
      ))}
    </div>
  )
}

function Donut({ datos, total }) {
  const r = 60, c = 2 * Math.PI * r
  let acumulado = 0
  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
      <svg viewBox="0 0 160 160" width="150" height="150" role="img" aria-label="Reparto por canal">
        <g transform="rotate(-90 80 80)">
          {datos.map(([nombre, v], i) => {
            const parte = total ? (v / total) * c : 0
            const el = <circle key={nombre} cx="80" cy="80" r={r} fill="none" stroke={PALETA[i % PALETA.length]} strokeWidth="22" strokeDasharray={`${parte} ${c - parte}`} strokeDashoffset={-acumulado} />
            acumulado += parte
            return el
          })}
        </g>
      </svg>
      <div style={{ display: 'grid', gap: 6, fontSize: '.9rem' }}>
        {datos.map(([nombre, v], i) => (
          <div key={nombre}>
            <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: PALETA[i % PALETA.length], marginRight: 6 }} />
            {nombre} · <strong>{total ? Math.round((v / total) * 100) : 0} %</strong>
          </div>
        ))}
      </div>
    </div>
  )
}
