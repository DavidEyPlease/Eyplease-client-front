/* eslint-disable react-refresh/only-export-components -- varios adornos chicos de la misma temporada */
import { CSSProperties, ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router'

import { APP_ROUTES } from '@/constants/app'
import useAuthStore from '@/store/auth'
import useTemporada, { cuentaDeHoy, hoyLocal, nivelDe, Temporada, tipoDe } from './useTemporada'
import './temporada.css'

const ROJO = '#b3122e'
const coloresDe = (t: Temporada) => {
    const anillos = t.colores?.anillos?.length ? t.colores.anillos : ['#e23b4e', '#f5c451', '#2f9e63']
    return {
        fuerte: t.colores?.fuerte || ROJO,
        cuenta: t.colores?.cuenta || t.colores?.fuerte || ROJO,
        a1: anillos[0], a2: anillos[1] ?? anillos[0], a3: anillos[2] ?? anillos[0],
        anillos,
    }
}
/** Un foco negro no se ve encendido: los colores muy oscuros de la temporada se pintan blancos */
const luminosa = (hex: string) => {
    const n = parseInt(hex.replace('#', ''), 16)
    const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
    return l < 0.25 ? '#ffffff' : hex
}

/**
 * Pone la temporada en <html> (clases t-n1…t-n4 y sus colores) para que la hoja de estilos vista
 * la web, y monta lo que va encima de todo: la nevada en Hoy (nivel 2+), la gran entrada (nivel 4)
 * y el mensaje del 24 / 31. Va una sola vez, en el marco (TopShell).
 */
export const CapaTemporada = () => {
    const temporada = useTemporada()
    const nivel = nivelDe(temporada)
    const { pathname } = useLocation()
    const enHoy = pathname === APP_ROUTES.HOME.INITIAL || pathname === '/' || pathname.startsWith('/dashboard')

    useLayoutEffect(() => {
        const html = document.documentElement
        if (!temporada || !nivel) return
        const c = coloresDe(temporada)
        const clases = [1, 2, 3, 4].filter(n => n <= nivel).map(n => `t-n${n}`)
        html.classList.add(...clases, `t-${tipoDe(temporada)}`)
        html.dataset.temporada = tipoDe(temporada)
        const vars: Record<string, string> = { '--t-fuerte': c.fuerte, '--t-cuenta': c.cuenta, '--t-a1': c.a1, '--t-a2': c.a2, '--t-a3': c.a3 }
        if (temporada.adornos?.barra) vars['--t-barra-img'] = `url("${temporada.adornos.barra}")`
        Object.entries(vars).forEach(([k, v]) => html.style.setProperty(k, v))
        return () => {
            html.classList.remove(...clases, `t-${tipoDe(temporada)}`)
            delete html.dataset.temporada
            Object.keys(vars).forEach(k => html.style.removeProperty(k))
        }
    }, [temporada, nivel])

    if (!temporada || !nivel) return null
    return (
        <>
            {nivel >= 2 && enHoy && <Nevada temporada={temporada} />}
            {nivel >= 4 && <EntradaDeTemporada temporada={temporada} />}
            <MensajeDeTemporada temporada={temporada} />
        </>
    )
}

/** Lo que cae despacio (nieve, confeti). Los chicos más tenues, como si estuvieran lejos. */
export const Nevada = ({ temporada, cuantas, className, style }: { temporada: Temporada, cuantas?: number, className?: string, style?: CSSProperties }) => {
    const piezas = (temporada.adornos?.particulas?.length ? temporada.adornos.particulas : [temporada.adornos?.particula]).filter((u): u is string => !!u)
    const total = cuantas ?? (typeof window !== 'undefined' && window.innerWidth < 700 ? 22 : 38)
    const copos = useMemo(() => Array.from({ length: total }, (_, i) => {
        const size = 6 + Math.round(Math.random() * 10)
        const duracion = 12 + Math.random() * 10
        return {
            left: `${(i / total) * 100 + Math.random() * (100 / total)}%`,
            size, duracion,
            retraso: -Math.random() * 22,
            vaiven: 10 + Math.random() * 20,
            opacidad: 0.35 + ((size - 6) / 10) * 0.5,
        }
    }), [total])
    if (!piezas.length) return null
    return (
        <div aria-hidden className={`t-nevada ${className ?? ''}`} style={style}>
            {copos.map((c, i) => (
                <span key={i} className="t-copo" style={{
                    left: c.left, width: c.size, height: c.size, opacity: c.opacidad,
                    backgroundImage: `url("${piezas[i % piezas.length]}")`,
                    animationDuration: `${c.duracion}s, ${c.duracion / 2.5}s`,
                    animationDelay: `${c.retraso}s, ${c.retraso}s`,
                    ['--vaiven' as string]: `${c.vaiven}px`,
                }} />
            ))}
        </div>
    )
}

/** Una tira de focos dibujada foco por foco, a lo ancho que tenga (nivel 4 en la barra, y el arco de la entrada) */
const Focos = ({ ancho, alto = 34, colores, curvas = 0, className }: { ancho: number, alto?: number, colores: string[], curvas?: number, className?: string }) => {
    const paso = 30
    const tramos = Math.max(1, curvas || Math.round(ancho / 150))
    const cuelga = alto * 0.32
    // y del cable en x: arcos que cuelgan entre ganchos
    const yCable = (x: number) => {
        const t = (x / ancho) * tramos
        const f = t - Math.floor(t)
        return 3 + Math.sin(f * Math.PI) * cuelga
    }
    const d = Array.from({ length: Math.ceil(ancho / 6) + 1 }, (_, i) => {
        const x = Math.min(ancho, i * 6)
        return `${i ? 'L' : 'M'}${x.toFixed(1)} ${yCable(x).toFixed(1)}`
    }).join(' ')
    const focos = Array.from({ length: Math.floor(ancho / paso) }, (_, i) => {
        const x = paso / 2 + i * paso
        return { x, y: yCable(x), color: luminosa(colores[i % colores.length]) }
    })
    return (
        <svg className={className} width={ancho} height={alto + 14} viewBox={`0 0 ${ancho} ${alto + 14}`} aria-hidden>
            <path d={d} fill="none" style={{ stroke: 'color-mix(in srgb, var(--t-fuerte) 30%, #1d2a22)' }} strokeWidth="1.4" strokeLinecap="round" />
            {focos.map((f, i) => (
                <g key={i} className="foco" style={{ ['--i' as string]: i }} transform={`translate(${f.x} ${f.y})`}>
                    <circle className="halo" cx="0" cy="11" r="11" fill={f.color} opacity=".5" style={{ filter: 'blur(4px)', ['--i' as string]: i }} />
                    <g className="foco-cuerpo" style={{ ['--i' as string]: i }}>
                        <rect x="-1.8" y="0" width="3.6" height="4" rx=".9" fill="#3c5a47" />
                        <ellipse cx="0" cy="10" rx="3.8" ry="6" fill={f.color} />
                        <ellipse cx="-1.2" cy="8" rx="1.3" ry="2.6" fill="#fff" opacity=".55" />
                    </g>
                </g>
            ))}
        </svg>
    )
}

/** Mide el ancho de su contenedor (para dibujar la guirnalda viva a la medida de la barra) */
const useAncho = <T extends HTMLElement>() => {
    const ref = useRef<T>(null)
    const [ancho, setAncho] = useState(0)
    useLayoutEffect(() => {
        const el = ref.current
        if (!el) return
        const ro = new ResizeObserver(() => setAncho(el.clientWidth))
        ro.observe(el)
        setAncho(el.clientWidth)
        return () => ro.disconnect()
    }, [])
    return [ref, ancho] as const
}

/** La guirnalda que cuelga bajo la barra de arriba: la imagen de la app, o (nivel 4) foco por foco */
export const GuirnaldaBarra = () => {
    const temporada = useTemporada()
    const nivel = nivelDe(temporada)
    const [ref, ancho] = useAncho<HTMLDivElement>()
    if (!temporada || !nivel || !temporada.adornos?.cabecera) return null
    if (nivel >= 4) {
        return (
            <div ref={ref} className="t-viva">
                {ancho > 0 && <Focos ancho={ancho} colores={coloresDe(temporada).anillos} />}
            </div>
        )
    }
    return <div aria-hidden className="t-guirnalda" style={{ backgroundImage: `url("${temporada.adornos.cabecera}")` }} />
}

/** El gorrito (o lo que toque) encima de una foto o del orbe del Asistente */
export const ConGorro = ({ children, orbe = false }: { children: ReactNode, orbe?: boolean }) => {
    const temporada = useTemporada()
    const url = orbe ? temporada?.adornos?.asistente : temporada?.adornos?.avatar
    if (!temporada || !nivelDe(temporada) || !url) return <>{children}</>
    return (
        <span className="t-gorro-wrap">
            {children}
            <img src={url} alt="" aria-hidden className={`t-gorro ${orbe ? 'orbe' : ''}`} />
        </span>
    )
}

/** La fecha de Hoy con el saludo de la temporada («Felices fiestas · martes, 1 de diciembre») */
export const useFechaDeTemporada = (fecha: string) => {
    const temporada = useTemporada()
    if (!temporada?.saludo || !nivelDe(temporada)) return { texto: fecha, clase: '' }
    return { texto: `${temporada.saludo} · ${fecha}`, clase: 't-fecha' }
}

/** La tarjeta compacta de la cuenta regresiva (niveles 1 y 2; en el 3 y 4 va dentro de la portada) */
export const CuentaRegresiva = () => {
    const temporada = useTemporada()
    const nivel = nivelDe(temporada)
    const cuenta = cuentaDeHoy(temporada)
    if (!temporada || !nivel || nivel >= 3 || !cuenta) return null
    return (
        <div className="mt-3">
            <span className="t-cuenta">
                {cuenta.icono && <img src={cuenta.icono} alt="" aria-hidden />}
                <span className="relative">
                    {cuenta.faltan === 0 ? <b>{cuenta.dia}</b> : <>Falta{cuenta.faltan > 1 ? 'n' : ''} <b>{cuenta.faltan}</b> día{cuenta.faltan > 1 ? 's' : ''} {cuenta.antes}</>}
                </span>
            </span>
        </div>
    )
}

/** El arbolito de la portada (Navidad) */
const Arbol = () => (
    <svg viewBox="0 0 150 176" aria-hidden>
        <defs>
            <linearGradient id="t-pino" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3fbf7f" /><stop offset="1" stopColor="#1e6b45" /></linearGradient>
            <radialGradient id="t-brillo"><stop offset="0" stopColor="#ffe9a8" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
        </defs>
        <ellipse cx="75" cy="170" rx="58" ry="6" fill="#000" opacity=".18" />
        <rect x="66" y="146" width="18" height="20" rx="3" fill="#7a4b2e" />
        <path d="M75 26 L118 82 H100 L132 122 H108 L142 152 H8 L42 122 H18 L50 82 H32 Z" fill="url(#t-pino)" />
        <path d="M75 26 L118 82 H100 L132 122 H108 L142 152 H75 Z" fill="#000" opacity=".1" />
        {/* la tira de luces en zigzag */}
        <path d="M46 74 Q75 90 104 72 M34 112 Q78 132 122 110 M24 146 Q80 162 132 144" fill="none" stroke="#f5e6b8" strokeWidth="1.1" opacity=".6" />
        {[[52, 78, '#e23b4e', 'l1'], [75, 84, '#f5c451', 'l2'], [98, 76, '#2CD4D9', 'l3'], [40, 116, '#f5c451', 'l4'], [62, 124, '#8C6BFF', 'l1'], [86, 124, '#e23b4e', 'l2'], [110, 116, '#f5c451', 'l3'], [30, 148, '#e23b4e', 'l2'], [56, 155, '#2CD4D9', 'l4'], [82, 156, '#f5c451', 'l1'], [108, 152, '#8C6BFF', 'l3'], [126, 146, '#e23b4e', 'l4']].map(([x, y, c, l], i) => (
            <g key={i} className={`luz ${l}`}>
                <circle cx={x as number} cy={y as number} r="7" fill={c as string} opacity=".35" />
                <circle cx={x as number} cy={y as number} r="3.2" fill={c as string} />
            </g>
        ))}
        <circle cx="75" cy="22" r="18" fill="url(#t-brillo)" />
        <path className="estrella" d="M75 8 L79.2 17.6 L89.6 18.4 L81.6 25.2 L84.2 35.4 L75 29.8 L65.8 35.4 L68.4 25.2 L60.4 18.4 L70.8 17.6 Z" fill="#ffd76a" stroke="#fff3c4" strokeWidth=".8" />
    </svg>
)

/** Los fuegos artificiales de la portada (Año Nuevo) */
const Fuegos = () => {
    const rafaga = (cx: number, cy: number, r: number, color: string, cls: string) => (
        <g className={`rafaga ${cls}`}>
            {Array.from({ length: 12 }, (_, i) => {
                const a = (i / 12) * Math.PI * 2
                return <line key={i} x1={cx + Math.cos(a) * r * 0.25} y1={cy + Math.sin(a) * r * 0.25} x2={cx + Math.cos(a) * r} y2={cy + Math.sin(a) * r} stroke={color} strokeWidth="2.4" strokeLinecap="round" />
            })}
            <circle cx={cx} cy={cy} r="3" fill="#fff" />
        </g>
    )
    return (
        <svg viewBox="0 0 190 170" aria-hidden>
            {rafaga(120, 60, 46, '#f5c451', 'r1')}
            {rafaga(60, 50, 32, '#cfd5e2', 'r2')}
            {rafaga(150, 120, 30, '#ff8fb1', 'r3')}
        </svg>
    )
}

/** Clic al arbolito (nivel 4): suelta destellos */
const useDestellos = (activo: boolean, colores: string[]) => {
    const [destellos, setDestellos] = useState<Array<{ id: number, x: number, y: number, dx: number, dy: number, c: string }>>([])
    const soltar = (e: React.MouseEvent) => {
        if (!activo) return
        const caja = (e.currentTarget.closest('.t-portada') as HTMLElement).getBoundingClientRect()
        const x = e.clientX - caja.left, y = e.clientY - caja.top
        const nuevos = Array.from({ length: 18 }, (_, i) => {
            const a = (i / 18) * Math.PI * 2 + Math.random() * 0.4
            const r = 40 + Math.random() * 70
            return { id: Date.now() + i, x, y, dx: Math.cos(a) * r, dy: Math.sin(a) * r - 20, c: colores[i % colores.length] }
        })
        setDestellos(d => [...d, ...nuevos])
        setTimeout(() => setDestellos(d => d.filter(p => !nuevos.includes(p))), 1000)
    }
    const capa = destellos.map(p => (
        <i key={p.id} className="t-destello" style={{ left: p.x, top: p.y, ['--dx' as string]: `${p.dx}px`, ['--dy' as string]: `${p.dy}px`, ['--c' as string]: p.c }} />
    ))
    return { soltar, capa }
}

/** Nivel 3+: el saludo de Hoy se vuelve la portada de la temporada (no agrega nada nuevo: el mismo saludo, vestido) */
export const PortadaTemporada = ({ fecha, nombre, sub }: { fecha: string, nombre: string, sub?: ReactNode }) => {
    const temporada = useTemporada()
    const nivel = nivelDe(temporada)
    const cuenta = cuentaDeHoy(temporada)
    const { soltar, capa } = useDestellos(nivel >= 4, temporada ? coloresDe(temporada).anillos.map(luminosa) : [])
    const bokeh = useMemo(() => Array.from({ length: 14 }, () => ({
        left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`, size: 6 + Math.random() * 22, delay: -Math.random() * 7,
    })), [])
    if (!temporada || nivel < 3) return null
    const tipo = tipoDe(temporada)
    const c = coloresDe(temporada)
    return (
        <section className={`t-portada t-${tipo}`}>
            {bokeh.map((b, i) => <i key={i} aria-hidden className="t-bokeh" style={{ left: b.left, top: b.top, width: b.size, height: b.size, background: c.anillos[i % c.anillos.length], animationDelay: `${b.delay}s` }} />)}
            <Nevada temporada={temporada} cuantas={16} />
            {tipo === 'navidad' ? <div className="t-arbol" onClick={soltar} title={nivel >= 4 ? 'Tócalo' : undefined}><Arbol /></div> : <div className="t-fuegos" onClick={soltar}><Fuegos /></div>}
            <div className="relative z-[1] pt-3 sm:pr-[150px]">
                <p className="t-portada-fecha">{temporada.saludo} · {fecha}</p>
                <h1>Hola, {nombre}. <em>Esto pasó hoy.</em></h1>
                {sub && <p className="t-sub">{sub}</p>}
                {cuenta && (
                    <div className="t-fichas">
                        {cuenta.faltan === 0 ? (
                            <span className="t-ficha" style={{ fontSize: 22, padding: '0 16px' }}>{cuenta.dia}</span>
                        ) : (
                            <>
                                {String(cuenta.faltan).split('').map((d, i) => <span key={i} className="t-ficha">{d}</span>)}
                                <small>día{cuenta.faltan > 1 ? 's' : ''}<br />{cuenta.antes}</small>
                            </>
                        )}
                    </div>
                )}
            </div>
            {capa}
        </section>
    )
}

/** Nivel 4: la entrada a pantalla completa, la primera vez del día (con «Saltar» y sin movimiento si se pide) */
const EntradaDeTemporada = ({ temporada }: { temporada: Temporada }) => {
    const user = useAuthStore(state => state.user)
    const clave = `temporada:entrada:${temporada.clave}:${hoyLocal()}`
    const [visible, setVisible] = useState(() => {
        try { return sessionStorage.getItem('temporada:entrada-siempre') === '1' || localStorage.getItem(clave) !== '1' } catch { return true }
    })
    const [saliendo, setSaliendo] = useState(false)
    const [ancho, setAncho] = useState(() => Math.min(760, window.innerWidth * 0.92))
    useEffect(() => {
        if (!visible) return
        try { localStorage.setItem(clave, '1') } catch { /* sólo se repetiría */ }
        const onResize = () => setAncho(Math.min(760, window.innerWidth * 0.92))
        window.addEventListener('resize', onResize)
        const fin = setTimeout(() => setVisible(false), 4100)
        // Esc también la salta
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSaliendo(true) }
        window.addEventListener('keydown', onKey)
        return () => { clearTimeout(fin); window.removeEventListener('resize', onResize); window.removeEventListener('keydown', onKey) }
    }, [visible, clave])
    useEffect(() => {
        if (!saliendo) return
        const t = setTimeout(() => setVisible(false), 700)
        return () => clearTimeout(t)
    }, [saliendo])
    if (!visible) return null
    const tipo = tipoDe(temporada)
    const nombre = (user?.name ?? '').trim().split(/\s+/)[0] ?? ''
    const nombreBonito = nombre ? nombre.charAt(0).toUpperCase() + nombre.slice(1).toLowerCase() : ''
    const saltar = () => setSaliendo(true)
    // Un clic en cualquier lugar también la salta: nadie debe sentirse atrapada para trabajar
    return createPortal(
        <div className={`t-entrada t-${tipo} ${saliendo ? 'saliendo' : ''}`} role="dialog" aria-label={temporada.saludo ?? 'Temporada'} onClick={saltar}>
            <Nevada temporada={temporada} cuantas={50} />
            <Focos className="t-arco" ancho={ancho} alto={150} colores={coloresDe(temporada).anillos} curvas={1} />
            <div className="t-hilo"><span className="t-esfera"><img src="/images/isotipo-blanco.png" alt="" /></span></div>
            <div className="t-entrada-texto">
                <small>Eyplease+</small>
                <h2>{temporada.saludo}{nombreBonito ? <>,<br /><em>{nombreBonito}</em></> : null}</h2>
            </div>
            <button type="button" className="t-saltar" onClick={saltar}>Saltar</button>
        </div>,
        document.body,
    )
}

/** El mensaje de la temporada: el mismo de la app (texto y video del servidor), una vez, desde su día */
const MensajeDeTemporada = ({ temporada }: { temporada: Temporada }) => {
    const user = useAuthStore(state => state.user)
    const mensaje = temporada.mensaje
    const vigente = !!mensaje?.clave && !!mensaje.titulo && (!mensaje.desde || hoyLocal() >= mensaje.desde)
    const visto = `temporada:mensaje:${mensaje?.clave}`
    const [abierto, setAbierto] = useState(false)
    useEffect(() => {
        if (!vigente) return
        let ya = false
        try { ya = sessionStorage.getItem('temporada:mensaje-siempre') !== '1' && localStorage.getItem(visto) === '1' } catch { /* sin almacenamiento sale cada vez */ }
        // Después de la entrada (si la hay), para no encimarse
        const t = setTimeout(() => setAbierto(!ya), nivelDe(temporada) >= 4 ? 4300 : 900)
        return () => clearTimeout(t)
    }, [vigente, visto, temporada])
    if (!abierto || !mensaje) return null
    const cerrar = () => {
        try { localStorage.setItem(visto, '1') } catch { /* nada */ }
        setAbierto(false)
    }
    const c = coloresDe(temporada)
    const icono = temporada.cuentas?.[0]?.icono || temporada.adornos?.asistente || null
    const nombre = (user?.name ?? '').trim().split(/\s+/)[0] ?? ''
    const nombreBonito = nombre ? nombre.charAt(0).toUpperCase() + nombre.slice(1).toLowerCase() : ''
    const texto = mensaje.texto.replace(/\{nombre\}/g, nombreBonito).replace(/^Hola, :/, 'Hola:')
    return createPortal(
        <div className="t-mensaje" role="dialog" aria-modal aria-label={mensaje.titulo}>
            <div className="t-mensaje-fondo" onClick={cerrar} />
            <Nevada temporada={temporada} cuantas={30} />
            <div className="t-mensaje-carta" style={{ backgroundImage: `linear-gradient(160deg, ${c.cuenta}, color-mix(in srgb, ${c.cuenta} 55%, #0d0710))` }}>
                <div className="relative flex min-h-0 flex-col items-center overflow-y-auto px-6 pt-7 pb-5 text-center">
                    {icono && <img src={icono} alt="" aria-hidden className="t-icono size-16" />}
                    <h2 className="mt-2 text-[28px] leading-tight font-extrabold">{mensaje.titulo}</h2>
                    {mensaje.video && <video src={mensaje.video} poster={mensaje.poster ?? undefined} controls playsInline preload="metadata" className="mt-4 max-h-[36vh] w-full rounded-2xl bg-black/60 object-contain" />}
                    <p className="mt-4 text-[15px] leading-relaxed whitespace-pre-line text-white/90">{texto}</p>
                    {mensaje.firma && <p className="mt-3 text-[13px] font-bold text-[#ffe08a]">{mensaje.firma}</p>}
                </div>
                <div className="px-6 pt-1 pb-6">
                    <button type="button" onClick={cerrar} className="h-12 w-full cursor-pointer rounded-full bg-white text-[15px] font-extrabold" style={{ color: c.cuenta }}>{mensaje.boton || 'Gracias'}</button>
                </div>
            </div>
        </div>,
        document.body,
    )
}
