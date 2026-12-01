import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRightIcon, CheckIcon, ChevronRightIcon, ExternalLinkIcon, EyeIcon, FileTextIcon, LockIcon, MonitorPlayIcon, PresentationIcon, SparklesIcon } from 'lucide-react'

import { Template } from '@/interfaces/common'
import { cn } from '@/lib/utils'
import { ReportFileType } from '@/pages/Dashboard/components/Newsletter/wizardSteps'
import { LIGA_LO_QUIERO } from '@/pages/NewsletterInteractive/acceso'
import './plantilla-del-mes.css'

/** Cómo se enseña la plantilla del mes (propuestas para David, 1-dic-2026; queda una sola al elegir) */
export type Variante = 'a' | 'b' | 'c'

export interface Interactivo {
    /** Esta plantilla tiene interactivo (su piel) o es el del Área */
    conPiel: boolean
    /** El plan no lo trae: se enseña con candado, el ejemplo y subir de plan */
    bloqueado: boolean
    /** El del Área (plan Nacional, boletín nacional) */
    nacional: boolean
    /** A dónde abre (su propia pestaña) */
    href: string
    /** Sin piel en esta plantilla: la última que sí tiene, para ofrecerla */
    otra?: Template | null
    onUsarOtra?: () => void
}

interface Props {
    variante: Variante
    template: Template
    esLaNueva: boolean
    esLaSuya: boolean
    /** «Boletín Unidad · 11 secciones» */
    detalle: string
    /** null: este boletín no tiene interactivo (Zermat) */
    interactivo: Interactivo | null
    puedeGenerar: boolean
    generando: ReportFileType | null
    listo: ReportFileType | null
    onGenerar: (formato: ReportFileType) => void
    onOtro: () => void
    onVistaPrevia: () => void
}

/** «Plantilla 11 - Navideña» → «Plantilla 11» y «Navideña» (sin apodo, el nombre tal cual) */
const partes = (nombre: string) => {
    const [numero, ...resto] = nombre.split(/\s+[-–·]\s+/)
    return { numero: numero.trim(), apodo: resto.join(' · ').trim() || null }
}
const mesActual = () => new Date().toLocaleDateString('es-MX', { month: 'long' })

/**
 * La plantilla del mes, protagonista de la página Boletín (David, 1-dic-2026: «el anuncio del boletín interactivo ya lo
 * debemos quitar y hacer una mejor presentación de la nueva plantilla con su interactivo, pdf, pptx»). Sale de lo que
 * manda el servidor: la plantilla (nombre y miniatura) y su piel del interactivo (por su número), así que la de cada
 * mes llega sola. Las tres salidas a la vista: interactivo (o con candado), PDF y PowerPoint, cada una en un clic.
 */
const PlantillaDelMes = (props: Props) => {
    if (props.variante === 'b') return <VarianteTarjetas {...props} />
    if (props.variante === 'c') return <VarianteEscaparate {...props} />
    return <VarianteClara {...props} />
}

/* ── Piezas comunes ─────────────────────────────────────────────────────────────────────────────────────────────── */

const Etiquetas = ({ esLaNueva, esLaSuya, claro = false }: { esLaNueva: boolean, esLaSuya: boolean, claro?: boolean }) => (
    <div className="flex flex-wrap gap-1.5">
        {esLaNueva && <span className={cn('pdm-tag', claro ? 'bg-white/18 text-white ring-1 ring-white/30' : 'bg-[#E5077D]/12 text-[#E5077D]')}><SparklesIcon className="size-3" /> La nueva de {mesActual()}</span>}
        {esLaSuya && <span className={cn('pdm-tag', claro ? 'bg-white/12 text-white/90' : 'bg-[#6C47FF]/10 text-[#6C47FF] dark:text-[#BBAAFF]')}>Tu plantilla</span>}
    </div>
)

/** El aviso de que ya se está armando (en el panel de tareas, abajo a la derecha) */
const Generando = ({ listo, onOtro, claro = false }: { listo: ReportFileType, onOtro: () => void, claro?: boolean }) => (
    <div className={cn('flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 text-[13px]', claro ? 'bg-white/14 text-white' : 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300')}>
        <span className={cn('grid size-6 shrink-0 place-items-center rounded-lg', claro ? 'bg-white/20' : 'bg-emerald-500/20')}><CheckIcon className="size-3.5" strokeWidth={3} /></span>
        <span className="min-w-0 flex-1">Tu {listo === 'pdf' ? 'PDF' : 'PowerPoint'} se está armando. Lo descargas en el panel de tareas, abajo a la derecha.</span>
        <button type="button" onClick={onOtro} className="cursor-pointer text-[12.5px] font-bold underline-offset-2 hover:underline">Generar otro</button>
    </div>
)

/** Lo que dice cada salida, en llano */
const TEXTO = {
    interactivo: 'Ábrelo y preséntalo en tu junta o en Zoom',
    interactivoNacional: 'El cierre de tu Área, para presentarlo en tu junta',
    pdf: 'Para imprimirlo o mandarlo por WhatsApp',
    pptx: 'Para editarlo antes de presentarlo',
}

/** El interactivo en vivo, en chiquito (no se toca: se abre en su pestaña). En el simulador, por el simulador. */
const VistaInteractivo = ({ href, className, ancho = 1280, alto = 800 }: { href: string, className?: string, ancho?: number, alto?: number }) => {
    const caja = useRef<HTMLDivElement>(null)
    const [escala, setEscala] = useState(0)
    useLayoutEffect(() => {
        const el = caja.current
        if (!el) return
        const medir = () => setEscala(el.clientWidth / ancho)
        const ro = new ResizeObserver(medir)
        ro.observe(el)
        medir()
        return () => ro.disconnect()
    }, [ancho])
    const simulador = typeof window !== 'undefined' && 'sessionStorage' in window && import.meta.env.DEV && sessionStorage.getItem('cuentas:plan')
    const src = simulador ? `/cuentas.html?plan=${simulador}&muestra=1&ir=${encodeURIComponent(href)}` : href
    return (
        <div ref={caja} className={cn('pdm-vivo relative overflow-hidden', className)} style={{ aspectRatio: `${ancho} / ${alto}` }}>
            {escala > 0 && (
                <iframe
                    title="Tu boletín interactivo"
                    src={src}
                    loading="lazy"
                    tabIndex={-1}
                    aria-hidden
                    className="pointer-events-none absolute top-0 left-0 border-0"
                    style={{ width: ancho, height: alto, transform: `scale(${escala})`, transformOrigin: '0 0' }}
                />
            )}
        </div>
    )
}

/** El botón del interactivo (abrir, o con candado: ejemplo y subir de plan; o usar la última plantilla que lo tiene) */
const AccionesInteractivo = ({ interactivo, claro = false, compacto = false }: { interactivo: Interactivo, claro?: boolean, compacto?: boolean }) => {
    const primario = claro ? 'pdm-btn-blanco' : 'hoy-cta text-white'
    if (!interactivo.conPiel) {
        return interactivo.otra ? (
            <button type="button" onClick={interactivo.onUsarOtra} className={cn('pdm-btn', primario)}>
                <MonitorPlayIcon className="size-4" /> Usar la {partes(interactivo.otra.name).numero}
            </button>
        ) : null
    }
    if (interactivo.bloqueado) {
        return (
            <div className="flex flex-wrap gap-2">
                <Link to={interactivo.href} target="_blank" rel="noopener" className={cn('pdm-btn', primario)}>
                    <ExternalLinkIcon className="size-4" /> Ver un ejemplo
                </Link>
                {!compacto && (
                    <Link to={LIGA_LO_QUIERO} className={cn('pdm-btn', claro ? 'pdm-btn-borde-claro' : 'border hover:bg-foreground/5')}>
                        Subir a Elite <ArrowRightIcon className="size-4" />
                    </Link>
                )}
            </div>
        )
    }
    return (
        <Link to={interactivo.href} target="_blank" rel="noopener" className={cn('pdm-btn', primario)}>
            <MonitorPlayIcon className="size-4" /> Abrir {interactivo.nacional ? 'el de tu Área' : 'el interactivo'} <ExternalLinkIcon className="size-3.5 opacity-80" />
        </Link>
    )
}

/* ── A · Clara: la portada y sus tres salidas como opciones grandes ─────────────────────────────────────────────── */

const VarianteClara = ({ template, esLaNueva, esLaSuya, detalle, interactivo, puedeGenerar, generando, listo, onGenerar, onOtro, onVistaPrevia }: Props) => {
    const { numero, apodo } = partes(template.name)
    const opcion = 'pdm-opcion group flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all disabled:cursor-default disabled:opacity-60'
    return (
        <section className="shell-glass hoy-rise rounded-[24px] p-5 md:p-6" style={{ '--i': 1 } as React.CSSProperties}>
            <div className="grid items-center gap-x-8 gap-y-5 md:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
                <button type="button" onClick={onVistaPrevia} className="group relative block cursor-zoom-in overflow-hidden rounded-[20px] shadow-[0_28px_70px_-28px_rgba(27,20,80,.6)]">
                    <img key={template.id} src={template.picture.url} alt={template.name} className="hoy-piece aspect-4/3 w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                    <span className="absolute right-3 bottom-3 flex h-7 items-center gap-1.5 rounded-full bg-black/55 px-2.5 text-[11px] font-bold text-white opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100"><EyeIcon className="size-3.5" /> Vista previa</span>
                </button>

                <div className="min-w-0">
                    <Etiquetas esLaNueva={esLaNueva} esLaSuya={esLaSuya} />
                    <h2 className="mt-2 text-[30px] leading-[1.05] font-extrabold tracking-tight">{apodo ?? numero}</h2>
                    <p className="mt-1 text-[13px] text-muted-foreground">{apodo ? `${numero} · ` : ''}{detalle}</p>

                    {listo ? <div className="mt-4"><Generando listo={listo} onOtro={onOtro} /></div> : (
                        <div className="mt-4 grid gap-2.5">
                            {interactivo && (
                                interactivo.conPiel && !interactivo.bloqueado ? (
                                    <Link to={interactivo.href} target="_blank" rel="noopener" className={cn(opcion, 'pdm-opcion-estrella')}>
                                        <span className="pdm-icono pdm-icono-estrella"><MonitorPlayIcon className="size-5" /></span>
                                        <span className="min-w-0 flex-1"><b className="block text-[14.5px] font-extrabold">{interactivo.nacional ? 'Interactivo de tu Área' : 'Interactivo'}</b><small className="block text-[12px] text-muted-foreground">{interactivo.nacional ? TEXTO.interactivoNacional : TEXTO.interactivo}</small></span>
                                        <ExternalLinkIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                                    </Link>
                                ) : (
                                    <div className={cn(opcion, 'cursor-default')}>
                                        <span className="pdm-icono"><LockIcon className="size-[18px]" /></span>
                                        <span className="min-w-0 flex-1"><b className="block text-[14.5px] font-extrabold">Interactivo</b><small className="block text-[12px] text-muted-foreground">{interactivo.conPiel ? 'Viene en los planes Elite y Área' : `La ${numero} todavía no tiene interactivo`}</small></span>
                                        <AccionesInteractivo interactivo={interactivo} compacto />
                                    </div>
                                )
                            )}
                            {([['pdf', FileTextIcon, 'PDF'], ['pptx', PresentationIcon, 'PowerPoint']] as const).map(([formato, Icono, nombre]) => (
                                <button key={formato} type="button" disabled={!puedeGenerar || !!generando} onClick={() => onGenerar(formato)} className={opcion}>
                                    <span className="pdm-icono"><Icono className="size-[18px]" /></span>
                                    <span className="min-w-0 flex-1"><b className="block text-[14.5px] font-extrabold">{nombre}</b><small className="block text-[12px] text-muted-foreground">{TEXTO[formato]}</small></span>
                                    <span className="text-[12px] font-bold text-primary">{generando === formato ? 'Armando…' : 'Generar'}</span>
                                    <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </section>
    )
}

/* ── B · Tarjetas: cada salida con su vista (el interactivo corriendo, la hoja del PDF, la diapositiva) ──────────── */

const VarianteTarjetas = ({ template, esLaNueva, esLaSuya, detalle, interactivo, puedeGenerar, generando, listo, onGenerar, onOtro, onVistaPrevia }: Props) => {
    const { numero, apodo } = partes(template.name)
    const boton = 'pdm-btn hoy-cta text-white disabled:opacity-60'
    return (
        <section className="hoy-rise grid gap-3.5" style={{ '--i': 1 } as React.CSSProperties}>
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center gap-3.5">
                    <button type="button" onClick={onVistaPrevia} className="block cursor-zoom-in overflow-hidden rounded-xl shadow-md"><img src={template.picture.url} alt="" className="h-14 w-[75px] object-cover" /></button>
                    <div>
                        <Etiquetas esLaNueva={esLaNueva} esLaSuya={esLaSuya} />
                        <h2 className="mt-1 text-[24px] leading-tight font-extrabold tracking-tight">{numero}{apodo && <> · <span className="pdm-degradado">{apodo}</span></>}</h2>
                    </div>
                </div>
                <p className="text-[12.5px] text-muted-foreground">{detalle} · elige cómo lo entregas</p>
            </div>

            {listo && <Generando listo={listo} onOtro={onOtro} />}

            <div className={cn('grid gap-3.5', interactivo ? 'lg:grid-cols-[1.35fr_1fr_1fr]' : 'md:grid-cols-2')}>
                {interactivo && (
                    <article className="shell-glass pdm-tarjeta rounded-[22px] p-3.5">
                        {interactivo.conPiel
                            ? <VistaInteractivo href={interactivo.href} className="rounded-[14px]" />
                            : <img src={template.picture.url} alt="" className="aspect-[16/10] w-full rounded-[14px] object-cover opacity-60 grayscale" />}
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                            <span className="min-w-0 flex-1">
                                <b className="flex items-center gap-1.5 text-[15px] font-extrabold">{interactivo.bloqueado && <LockIcon className="size-4" />} {interactivo.nacional ? 'Interactivo de tu Área' : 'Interactivo'}</b>
                                <small className="block text-[12px] text-muted-foreground">{!interactivo.conPiel ? `La ${numero} todavía no tiene interactivo` : interactivo.bloqueado ? 'Viene en los planes Elite y Área' : interactivo.nacional ? TEXTO.interactivoNacional : TEXTO.interactivo}</small>
                            </span>
                            <AccionesInteractivo interactivo={interactivo} />
                        </div>
                    </article>
                )}
                <article className="shell-glass pdm-tarjeta rounded-[22px] p-3.5">
                    <div className="pdm-mesa relative aspect-[16/10] overflow-hidden rounded-[14px]">
                        <img src={template.picture.url} alt="" className="pdm-hoja absolute top-[7%] left-1/2 h-[86%] -translate-x-1/2 object-cover" />
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                        <span className="min-w-0 flex-1"><b className="block text-[15px] font-extrabold">PDF</b><small className="block text-[12px] text-muted-foreground">{TEXTO.pdf}</small></span>
                        <button type="button" disabled={!puedeGenerar || !!generando} onClick={() => onGenerar('pdf')} className={boton}><FileTextIcon className="size-4" /> {generando === 'pdf' ? 'Armando…' : 'Generar'}</button>
                    </div>
                </article>
                <article className="shell-glass pdm-tarjeta rounded-[22px] p-3.5">
                    <div className="pdm-mesa grid aspect-[16/10] place-items-center overflow-hidden rounded-[14px]">
                        <div className="w-[74%]">
                            <img src={template.picture.url} alt="" className="pdm-diapo aspect-video w-full object-cover" />
                            <div className="mt-2 grid grid-cols-4 gap-1.5 opacity-80">{[0, 1, 2, 3].map(i => <img key={i} src={template.picture.url} alt="" className="pdm-diapo-mini aspect-video w-full object-cover" style={{ objectPosition: `${20 + i * 20}% ${30 + i * 15}%` }} />)}</div>
                        </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                        <span className="min-w-0 flex-1"><b className="block text-[15px] font-extrabold">PowerPoint</b><small className="block text-[12px] text-muted-foreground">{TEXTO.pptx}</small></span>
                        <button type="button" disabled={!puedeGenerar || !!generando} onClick={() => onGenerar('pptx')} className={boton}><PresentationIcon className="size-4" /> {generando === 'pptx' ? 'Armando…' : 'Generar'}</button>
                    </div>
                </article>
            </div>
        </section>
    )
}

/* ── C · Escaparate: la portada de fondo, el nombre en grande y el interactivo corriendo en una laptop ──────────── */

const VarianteEscaparate = ({ template, esLaNueva, esLaSuya, detalle, interactivo, puedeGenerar, generando, listo, onGenerar, onOtro, onVistaPrevia }: Props) => {
    const { numero, apodo } = partes(template.name)
    const [visto, setVisto] = useState(false)
    useEffect(() => { setVisto(false) }, [template.id])
    return (
        <section className="pdm-escaparate hoy-rise relative overflow-hidden rounded-[26px] text-white" style={{ '--i': 1 } as React.CSSProperties}>
            <img src={template.picture.url} alt="" aria-hidden className={cn('pdm-fondo absolute inset-0 size-full object-cover', visto && 'is-on')} onLoad={() => setVisto(true)} />
            <span aria-hidden className="pdm-velo absolute inset-0" />
            <div className="relative grid items-center gap-7 p-6 md:p-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)]">
                <div className="min-w-0">
                    <Etiquetas esLaNueva={esLaNueva} esLaSuya={esLaSuya} claro />
                    <p className="mt-4 text-[12px] font-extrabold tracking-[.16em] text-white/70 uppercase">{numero} · tu boletín</p>
                    <h2 className="pdm-titulo mt-1">{apodo ?? numero}</h2>
                    <p className="mt-2 max-w-[48ch] text-[14.5px] leading-relaxed text-white/85">{detalle}. {interactivo?.conPiel ? 'Ábrelo interactivo para tu junta, o descárgalo en PDF o PowerPoint.' : 'Descárgalo en PDF o PowerPoint.'}</p>

                    {listo ? <div className="mt-5"><Generando listo={listo} onOtro={onOtro} claro /></div> : (
                        <div className="mt-5 flex flex-wrap items-center gap-2.5">
                            {interactivo && <AccionesInteractivo interactivo={interactivo} claro />}
                            {([['pdf', FileTextIcon, 'PDF'], ['pptx', PresentationIcon, 'PowerPoint']] as const).map(([formato, Icono, nombre]) => (
                                <button key={formato} type="button" disabled={!puedeGenerar || !!generando} onClick={() => onGenerar(formato)} className="pdm-btn pdm-btn-borde-claro disabled:opacity-60">
                                    <Icono className="size-4" /> {generando === formato ? 'Armando…' : nombre}
                                </button>
                            ))}
                        </div>
                    )}
                    {interactivo?.bloqueado && interactivo.conPiel && !listo && <p className="mt-2.5 text-[12px] text-white/65">El interactivo viene en los planes Elite y Área. El ejemplo es una unidad inventada.</p>}
                </div>

                {/* La laptop con el interactivo corriendo; sin interactivo, la portada en grande */}
                <button type="button" onClick={onVistaPrevia} className="pdm-laptop group mx-auto block w-full max-w-[560px] cursor-zoom-in">
                    <span className="pdm-laptop-pantalla block overflow-hidden">
                        {interactivo?.conPiel
                            ? <VistaInteractivo href={interactivo.href} />
                            : <img src={template.picture.url} alt="" className="aspect-[16/10] w-full object-cover" />}
                    </span>
                    <span className="pdm-laptop-base block" />
                </button>
            </div>
        </section>
    )
}

export default PlantillaDelMes
