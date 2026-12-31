import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { ArrowLeft, Box, Building2, Clock, Crosshair, Layers, Link2, List, MapPin, Search, ShieldCheck, Gauge, XCircle } from 'lucide-react'
import { entitiesApi, sectorsApi, servicesApi } from '../services/api'
import GlassCard from '../components/common/GlassCard'
import StatusPulse from '../components/common/StatusPulse'
import AvisoEjemplo from '../components/common/AvisoEjemplo'

const ESTADOS = {
  connected: { color: '#10b981', etiqueta: 'Conectada', pulso: 'success', icono: Link2 },
  pending: { color: '#f59e0b', etiqueta: 'En proceso', pulso: 'warning', icono: Clock },
  not_connected: { color: '#ef4444', etiqueta: 'No conectada', pulso: 'error', icono: XCircle },
}
const estadoDe = (e) => ESTADOS[e?.xroad_status] || ESTADOS.not_connected
const NIVELES = { 1: 'Inicial', 2: 'Básico', 3: 'Intermedio', 4: 'Avanzado' }
const CENTRO = [4.5709, -74.2973]
const ZOOM_SEPARAR = 15 // desde este zoom, los grupos se abren en abanico

// ── Íconos (HTML propio: sin imágenes externas) ──────────────────────────────

function iconoEntidad(e, seleccionada) {
  const s = seleccionada ? 22 : 16
  const borde = e.xroad_fuente ? 'solid' : 'dashed'
  return L.divIcon({
    className: 'marcador-mapa',
    iconSize: [s + 8, s + 8],
    iconAnchor: [(s + 8) / 2, (s + 8) / 2],
    html: `<div style="width:${s + 8}px;height:${s + 8}px;display:flex;align-items:center;justify-content:center">
      <div style="width:${s}px;height:${s}px;border-radius:50%;background:${estadoDe(e).color};border:2px ${borde} rgba(255,255,255,.9);
        box-shadow:0 0 0 ${seleccionada ? 6 : 3}px ${estadoDe(e).color}55"></div></div>`,
  })
}

function iconoGrupo(items) {
  const n = items.length
  const c = items.filter((e) => e.xroad_status === 'connected').length / n * 100
  const p = items.filter((e) => e.xroad_status === 'pending').length / n * 100
  const s = Math.min(58, 30 + Math.round(Math.sqrt(n) * 4))
  return L.divIcon({
    className: 'marcador-mapa',
    iconSize: [s, s],
    iconAnchor: [s / 2, s / 2],
    html: `<div style="width:${s}px;height:${s}px;border-radius:50%;padding:4px;box-sizing:border-box;
        background:conic-gradient(#10b981 0 ${c}%,#f59e0b ${c}% ${c + p}%,#ef4444 ${c + p}% 100%);box-shadow:0 4px 14px rgba(0,0,0,.5)">
      <div style="width:100%;height:100%;border-radius:50%;background:#0f172a;color:#fff;display:flex;align-items:center;justify-content:center;
        font:700 ${n > 99 ? 11 : 13}px Inter,system-ui,sans-serif">${n}</div></div>`,
  })
}

const iconoServicio = L.divIcon({
  className: 'marcador-mapa',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
  html: '<div style="width:12px;height:12px;border-radius:3px;background:#8b5cf6;border:2px solid #ede9fe;transform:rotate(45deg)"></div>',
})

// Puntos en anillo alrededor de un centro, a `radio` píxeles en el zoom actual
function anillo(mapa, centro, n, radio) {
  const p = mapa.latLngToLayerPoint(centro)
  return Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n
    return mapa.layerPointToLatLng(L.point(p.x + radio * Math.cos(a), p.y + radio * Math.sin(a)))
  })
}

// Agrupa las entidades que quedan a menos de `radio` píxeles en el zoom actual
function agrupar(mapa, entidades, radio = 46) {
  const grupos = []
  entidades.forEach((e) => {
    const p = mapa.latLngToLayerPoint([e.latitude, e.longitude])
    const g = grupos.find((x) => Math.hypot(x.x - p.x, x.y - p.y) < radio)
    if (g) {
      g.items.push(e)
      g.x += (p.x - g.x) / g.items.length
      g.y += (p.y - g.y) / g.items.length
    } else {
      grupos.push({ x: p.x, y: p.y, items: [e] })
    }
  })
  return grupos.map((g) => ({
    ...g,
    centro: [g.items.reduce((s, e) => s + e.latitude, 0) / g.items.length, g.items.reduce((s, e) => s + e.longitude, 0) / g.items.length],
  }))
}

function CapaEntidades({ entidades, seleccionada, servicios, alElegir }) {
  const mapa = useMap()
  const [zoom, setZoom] = useState(mapa.getZoom())
  useMapEvents({ zoomend: () => setZoom(mapa.getZoom()) })
  const grupos = useMemo(() => agrupar(mapa, entidades), [mapa, entidades, zoom]) // eslint-disable-line react-hooks/exhaustive-deps

  const marcadorEntidad = (e, posicion) => (
    <Marker key={`e-${e.id}`} position={posicion} icon={iconoEntidad(e, seleccionada?.id === e.id)}
      zIndexOffset={seleccionada?.id === e.id ? 1000 : 0} eventHandlers={{ click: () => alElegir(e) }}>
      <Tooltip direction="top" offset={[0, -10]}>{e.acronym ? `${e.name} (${e.acronym})` : e.name}</Tooltip>
    </Marker>
  )

  const capas = grupos.map((g) => {
    if (g.items.length === 1) return marcadorEntidad(g.items[0], [g.items[0].latitude, g.items[0].longitude])
    if (zoom >= ZOOM_SEPARAR) {
      // Abanico: cada entidad del grupo alrededor de su punto, unida con una línea
      const puntos = anillo(mapa, g.centro, g.items.length, 22 + g.items.length * 4)
      return g.items.map((e, i) => (
        <span key={`a-${e.id}`}>
          <Polyline positions={[g.centro, puntos[i]]} pathOptions={{ color: '#64748b', weight: 1, opacity: 0.7 }} />
          {marcadorEntidad(e, puntos[i])}
        </span>
      ))
    }
    return (
      <Marker key={`g-${g.items[0].id}`} position={g.centro} icon={iconoGrupo(g.items)}
        eventHandlers={{ click: () => mapa.flyTo(g.centro, Math.min(mapa.getZoom() + 3, 18)) }}>
        <Tooltip direction="top" offset={[0, -14]}>{`${g.items.length} entidades: acerca el mapa para separarlas`}</Tooltip>
      </Marker>
    )
  })

  // Servicios de la entidad elegida: en anillo a su alrededor, unidos a ella
  let capaServicios = null
  if (seleccionada?.latitude && servicios?.length) {
    const centro = [seleccionada.latitude, seleccionada.longitude]
    const puntos = anillo(mapa, centro, servicios.length, 56)
    capaServicios = servicios.map((s, i) => (
      <span key={`s-${s.id}`}>
        <Polyline positions={[centro, puntos[i]]} pathOptions={{ color: '#8b5cf6', weight: 2, dashArray: '4 4' }} />
        <Marker position={puntos[i]} icon={iconoServicio} zIndexOffset={900}>
          <Tooltip direction="top" offset={[0, -8]}>{`${s.name} · ${s.protocol || '—'}`}</Tooltip>
        </Marker>
      </span>
    ))
  }
  return <>{capas}{capaServicios}</>
}

// ── Ficha de la entidad elegida ──────────────────────────────────────────────

function Ficha({ entidad, servicios, cargando, alCerrar, alCentrar }) {
  const estado = estadoDe(entidad)
  const Icono = estado.icono
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-800 p-5">
        <button onClick={alCerrar} className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-300 hover:text-blue-200">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Volver a la lista
        </button>
        <h3 className="text-base font-bold leading-tight text-white">{entidad.name}</h3>
        {entidad.acronym && <p className="text-xs font-semibold text-slate-400">{entidad.acronym}</p>}
        <p className="mt-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold"
          style={{ color: estado.color, borderColor: `${estado.color}66`, background: `${estado.color}14` }}>
          <Icono className="h-3.5 w-3.5" aria-hidden="true" /> {estado.etiqueta}
        </p>
        <p className={`mt-2 flex items-start gap-1.5 text-[11px] ${entidad.xroad_fuente ? 'text-emerald-300' : 'text-amber-300/80'}`}>
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
          {entidad.xroad_fuente
            ? <span title={entidad.xroad_fuente}>Verificado con la fuente oficial</span>
            : <span>Estado por verificar con la Agencia Nacional Digital</span>}
        </p>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm custom-scrollbar">
        <section>
          <h4 className="mb-2 text-[10px] font-black uppercase tracking-widest text-slate-500">Ubicación</h4>
          <p className="flex items-start gap-2 text-slate-300">
            <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-400" aria-hidden="true" />
            <span>
              {entidad.address && <span className="block">{entidad.address}</span>}
              <span className="block text-slate-400">{[entidad.municipality, entidad.department].filter(Boolean).join(', ') || 'Sin municipio registrado'}</span>
            </span>
          </p>
          <button onClick={alCentrar} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-300 hover:text-blue-200">
            <Crosshair className="h-3.5 w-3.5" aria-hidden="true" /> Centrar en el mapa
          </button>
        </section>

        <section className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
            <p className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-slate-500"><Building2 className="h-3 w-3" aria-hidden="true" /> Sector</p>
            <p className="mt-1 text-xs font-semibold text-slate-200">{entidad.sector_name || '—'}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
            <p className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-slate-500"><Gauge className="h-3 w-3" aria-hidden="true" /> Madurez</p>
            <p className="mt-1 text-xs font-semibold text-slate-200">
              {entidad.maturity_level ? `Nivel ${entidad.maturity_level} · ${NIVELES[entidad.maturity_level]}` : 'Sin evaluar'}
            </p>
          </div>
        </section>

        <section>
          <h4 className="mb-1 flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-slate-500">
            <span>Servicios de intercambio</span>
            <span className="whitespace-nowrap rounded bg-orange-500/15 px-1.5 py-0.5 text-[9px] text-orange-300">De ejemplo</span>
          </h4>
          <p className="mb-3 text-[11px] text-slate-500">En el mapa se dibujan alrededor de la entidad (rombos morados), porque funcionan desde su sede.</p>
          {cargando ? (
            <p className="text-xs text-slate-400">Cargando…</p>
          ) : servicios.length === 0 ? (
            <p className="text-xs text-slate-400">Esta entidad no tiene servicios registrados.</p>
          ) : (
            <ul className="space-y-2">
              {servicios.map((s) => (
                <li key={s.id} className="rounded-lg border border-violet-500/20 bg-violet-500/5 p-3">
                  <p className="text-xs font-semibold text-slate-100">{s.name}</p>
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400">
                    <span translate="no">{s.protocol || '—'}</span>
                    {s.category && <span>{s.category}</span>}
                    <span>{s.status === 'active' ? 'Activo' : s.status === 'development' ? 'En desarrollo' : 'Inactivo'}</span>
                  </p>
                  {s.code && <p className="mt-1 font-mono text-[10px] text-slate-500" translate="no">{s.code}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <Link to="/metodologia" className="block text-[11px] font-semibold text-blue-300 hover:text-blue-200">
          De dónde sale cada dato: Metodología y fuentes
        </Link>
      </div>
    </div>
  )
}

// ── Página ───────────────────────────────────────────────────────────────────

export default function MapaInteractivo() {
  const [entidades, setEntidades] = useState([])
  const [sectores, setSectores] = useState([])
  const [cargando, setCargando] = useState(true)
  const [sector, setSector] = useState('')
  const [estado, setEstado] = useState('')
  const [buscar, setBuscar] = useState('')
  const [verLista, setVerLista] = useState(false)
  const [seleccionada, setSeleccionada] = useState(null)
  const [servicios, setServicios] = useState({})
  const [cargandoServicios, setCargandoServicios] = useState(false)
  const [mapa, setMapa] = useState(null)
  const [verLeyenda, setVerLeyenda] = useState(() => !(typeof window !== 'undefined' && window.matchMedia?.('(max-width: 767px)').matches))

  useEffect(() => {
    Promise.all([entitiesApi.getAll({ limit: 200 }), sectorsApi.getAll({ limit: 100 })])
      .then(([e, s]) => {
        const lista = e.data?.items || e.data || []
        setEntidades(Array.isArray(lista) ? lista : [])
        const sec = s.data?.items || s.data || []
        setSectores(Array.isArray(sec) ? sec : [])
      })
      .catch(() => {})
      .finally(() => setCargando(false))
  }, [])

  const filtradas = entidades.filter((e) => {
    const t = buscar.trim().toLowerCase()
    return (!sector || e.sector_id === Number(sector))
      && (!estado || e.xroad_status === estado)
      && (!t || [e.name, e.acronym, e.department, e.municipality].some((v) => v?.toLowerCase().includes(t)))
  })
  const conUbicacion = filtradas.filter((e) => e.latitude && e.longitude)
  const sinUbicacion = filtradas.filter((e) => !(e.latitude && e.longitude))
  const cuenta = (k) => filtradas.filter((e) => e.xroad_status === k).length

  const elegir = async (e, volar = false) => {
    setSeleccionada(e)
    setVerLista(false)
    if (volar && mapa && e.latitude) mapa.flyTo([e.latitude, e.longitude], Math.max(mapa.getZoom(), ZOOM_SEPARAR + 1))
    if (servicios[e.id]) return
    setCargandoServicios(true)
    try {
      const r = await servicesApi.getAll({ limit: 100, entity_id: e.id })
      setServicios((prev) => ({ ...prev, [e.id]: r.data?.items || [] }))
    } catch {
      setServicios((prev) => ({ ...prev, [e.id]: [] }))
    } finally {
      setCargandoServicios(false)
    }
  }

  if (cargando) {
    return <div className="flex min-h-[60vh] items-center justify-center"><StatusPulse size="lg" /></div>
  }

  const campo = 'w-full rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3 text-sm text-slate-200 outline-none focus:ring-2 focus:ring-blue-500/50'
  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-blue-500/20 bg-blue-500/10 p-3"><MapPin className="h-6 w-6 text-blue-400" /></div>
            <h1 className="text-2xl sm:text-4xl break-words font-bold uppercase tracking-tight text-white">Infraestructura Geográfica</h1>
          </div>
          <p className="max-w-xl text-sm text-slate-400">
            Sede oficial de cada entidad (Directorio del MinTIC) y sus servicios de intercambio registrados.
          </p>
        </div>
        <button onClick={() => setVerLista(!verLista)}
          className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-6 py-3 text-sm font-bold uppercase tracking-widest text-slate-200 transition-all hover:bg-slate-700">
          {verLista ? <Layers className="h-4 w-4" /> : <List className="h-4 w-4" />}
          {verLista ? 'Ver mapa' : 'Ver como lista'}
        </button>
      </div>

      <AvisoEjemplo tipo="servicios" />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { t: 'Entidades', v: filtradas.length, c: 'text-white', i: Building2 },
          { t: 'Conectadas', v: cuenta('connected'), c: 'text-emerald-400', i: Link2 },
          { t: 'En proceso', v: cuenta('pending'), c: 'text-amber-400', i: Clock },
          { t: 'No conectadas', v: cuenta('not_connected'), c: 'text-rose-400', i: XCircle },
        ].map(({ t, v, c, i: I }) => (
          <GlassCard key={t} className="p-5">
            <div className="mb-2 flex items-center justify-between">
              <p className={`text-[10px] font-black uppercase tracking-widest ${c}`}>{t}</p>
              <I className={`h-4 w-4 ${c}`} aria-hidden="true" />
            </div>
            <div className="text-3xl font-black text-white">{v}</div>
          </GlassCard>
        ))}
      </div>
      <p className="-mt-3 text-[11px] text-slate-500">Según el estado registrado en la plataforma; por verificar con la Agencia Nacional Digital.</p>

      <GlassCard className="p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input type="text" className={`${campo} pl-10`} placeholder="Buscar entidad, sigla o municipio…"
              value={buscar} onChange={(e) => setBuscar(e.target.value)} aria-label="Buscar entidad" />
          </div>
          <select className={campo} value={sector} onChange={(e) => setSector(e.target.value)} aria-label="Sector">
            <option value="">Todos los sectores</option>
            {sectores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select className={campo} value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Estado X-Road">
            <option value="">Todos los estados</option>
            <option value="connected">Conectada</option>
            <option value="pending">En proceso</option>
            <option value="not_connected">No conectada</option>
          </select>
          <button className="rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-3 text-xs font-bold uppercase tracking-widest text-slate-300 hover:bg-slate-700"
            onClick={() => { setSector(''); setEstado(''); setBuscar('') }}>
            Limpiar filtros
          </button>
        </div>
      </GlassCard>

      {verLista ? (
        <GlassCard className="p-6">
          <h3 className="mb-6 text-xl font-bold uppercase tracking-tight text-white">{`Entidades (${filtradas.length})`}</h3>
          <div className="grid max-h-[640px] grid-cols-1 gap-4 overflow-y-auto pr-2 custom-scrollbar md:grid-cols-2 lg:grid-cols-3">
            {filtradas.map((e) => (
              <button key={e.id} onClick={() => elegir(e, true)} disabled={!e.latitude}
                className="group rounded-xl border border-slate-800 bg-slate-900/40 p-4 text-left transition-all hover:border-blue-500/50 hover:bg-slate-800/60 disabled:cursor-default">
                <div className="mb-2 flex items-start justify-between gap-3">
                  <p className="text-sm font-bold leading-tight text-slate-100">{e.name}</p>
                  <StatusPulse status={estadoDe(e).pulso} size="sm" />
                </div>
                <p className="text-[11px] text-slate-400">{[e.municipality, e.department].filter(Boolean).join(', ') || '—'} · {e.sector_name}</p>
                <div className="mt-3 flex items-center justify-between border-t border-slate-800/60 pt-3 text-[11px]">
                  <span className="flex items-center gap-1.5 text-slate-400"><Box className="h-3 w-3" aria-hidden="true" />{`${e.services_count || 0} servicios`}</span>
                  <span className="font-semibold text-blue-300">{e.latitude ? 'Ver en el mapa →' : 'Sin ubicación'}</span>
                </div>
              </button>
            ))}
          </div>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          {/* Mapa y lista con el mismo alto fijo: la lista hace scroll por dentro y la tarjeta del mapa no se estira. */}
          <GlassCard className="relative h-[440px] overflow-hidden !p-0 sm:h-[560px] lg:col-span-3 lg:h-[700px]" contentClassName="relative z-10 h-full">
            <MapContainer ref={setMapa} center={CENTRO} zoom={6} minZoom={5} maxZoom={18}
              style={{ height: '100%', width: '100%', background: '#0b1020' }}>
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                className="mapa-teselas-oscuras"
              />
              <CapaEntidades entidades={conUbicacion} seleccionada={seleccionada}
                servicios={seleccionada ? servicios[seleccionada.id] : null} alElegir={(e) => elegir(e)} />
            </MapContainer>

            <div className="absolute bottom-4 left-4 z-[1000] max-w-[calc(100%-2rem)] rounded-xl border border-slate-700/60 bg-slate-950/85 p-3 text-[11px] text-slate-300 backdrop-blur">
              {/* En celular la leyenda arranca plegada para no tapar el mapa. */}
              <button type="button" onClick={() => setVerLeyenda((v) => !v)} aria-expanded={verLeyenda}
                className="flex w-full items-center justify-between gap-3 text-[10px] font-black uppercase tracking-widest text-slate-400">
                <span>Cómo leer el mapa</span>
                <span aria-hidden="true">{verLeyenda ? '−' : '+'}</span>
              </button>
              {verLeyenda && <ul className="mt-2 space-y-1.5">
                {Object.values(ESTADOS).map((s) => (
                  <li key={s.etiqueta} className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: s.color }} />{s.etiqueta}</li>
                ))}
                <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full border-2 border-dashed border-white/90 bg-slate-600" />Borde punteado: estado por verificar</li>
                <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rotate-45 rounded-[2px] border-2 border-violet-100 bg-violet-500" />Servicio de la entidad elegida</li>
                <li className="flex items-center gap-2"><span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 text-[8px] font-bold ring-2 ring-emerald-500">8</span>Grupo: haz clic para acercar</li>
              </ul>}
            </div>
          </GlassCard>

          <GlassCard className="h-[560px] overflow-hidden !p-0 lg:h-[700px]" contentClassName="relative z-10 flex h-full min-h-0 flex-col">
            {seleccionada ? (
              <Ficha entidad={seleccionada} servicios={servicios[seleccionada.id] || []}
                cargando={cargandoServicios && !servicios[seleccionada.id]}
                alCerrar={() => setSeleccionada(null)}
                alCentrar={() => mapa?.flyTo([seleccionada.latitude, seleccionada.longitude], ZOOM_SEPARAR + 1)} />
            ) : (
              <>
                <div className="border-b border-slate-800 p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black uppercase tracking-widest text-white">Entidades en el mapa</h3>
                    <span className="rounded-md bg-blue-500/10 px-2 py-1 text-[10px] font-black text-blue-400">{conUbicacion.length}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">Elige una para ver su ficha y sus servicios.</p>
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto p-3 custom-scrollbar">
                  {conUbicacion.map((e) => (
                    <button key={e.id} onClick={() => elegir(e, true)}
                      className="flex w-full items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/40 p-3 text-left transition-all hover:border-slate-600">
                      <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: estadoDe(e).color }} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-bold text-slate-200">{e.name}</span>
                        <span className="block text-[10px] text-slate-500">{e.municipality || e.department}</span>
                      </span>
                      <span className="text-[10px] text-slate-500">{e.services_count || 0}</span>
                    </button>
                  ))}
                </div>
                {sinUbicacion.length > 0 && (
                  <div className="border-t border-slate-800 bg-slate-900/60 p-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-amber-400">{`Sin ubicación en el mapa (${sinUbicacion.length})`}</p>
                    <ul className="mt-2 max-h-24 space-y-1 overflow-y-auto text-[11px] text-slate-400 custom-scrollbar">
                      {sinUbicacion.map((e) => <li key={e.id} className="truncate">{e.name}</li>)}
                    </ul>
                  </div>
                )}
              </>
            )}
          </GlassCard>
        </div>
      )}
    </div>
  )
}
