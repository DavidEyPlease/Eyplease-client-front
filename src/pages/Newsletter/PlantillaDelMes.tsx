import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRightIcon, CheckIcon, ExternalLinkIcon, FileTextIcon, MonitorPlayIcon, PresentationIcon, SparklesIcon } from 'lucide-react'

import { Template } from '@/interfaces/common'
import { cn } from '@/lib/utils'
import { ReportFileType } from '@/pages/Dashboard/components/Newsletter/wizardSteps'
import { LIGA_LO_QUIERO } from '@/pages/NewsletterInteractive/acceso'
import './plantilla-del-mes.css'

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
    template: Template
    esLaNueva: boolean
    esLaSuya: boolean
    /** «Boletín Unidad de noviembre · 11 secciones» */
    detalle: string
    /** null: este boletín no tiene interactivo */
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

/** El interactivo en vivo, en chiquito (no se toca: se abre en su pestaña). En el simulador, por el simulador. */
const VistaInteractivo = ({ href, ancho = 1280, alto = 800 }: { href: string, ancho?: number, alto?: number }) => {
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
    const simulador = import.meta.env.DEV && sessionStorage.getItem('cuentas:plan')
    const src = simulador ? `/cuentas.html?plan=${simulador}&muestra=1&ir=${encodeURIComponent(href)}` : href
    return (
        <div ref={caja} className="pdm-vivo relative overflow-hidden" style={{ aspectRatio: `${ancho} / ${alto}` }}>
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

/** El botón del interactivo: abrirlo; con candado, el ejemplo y subir de plan; sin piel, usar la última plantilla que la tiene */
const AccionesInteractivo = ({ interactivo }: { interactivo: Interactivo }) => {
    if (!interactivo.conPiel) {
        return interactivo.otra ? (
            <button type="button" onClick={interactivo.onUsarOtra} className="pdm-btn pdm-btn-blanco">
                <MonitorPlayIcon className="size-4" /> Usar la {partes(interactivo.otra.name).numero}
            </button>
        ) : null
    }
    if (interactivo.bloqueado) {
        return (
            <>
                <Link to={interactivo.href} target="_blank" rel="noopener" className="pdm-btn pdm-btn-blanco">
                    <ExternalLinkIcon className="size-4" /> Ver un ejemplo
                </Link>
                <Link to={LIGA_LO_QUIERO} className="pdm-btn pdm-btn-borde-claro">
                    Subir a Elite <ArrowRightIcon className="size-4" />
                </Link>
            </>
        )
    }
    return (
        <Link to={interactivo.href} target="_blank" rel="noopener" className="pdm-btn pdm-btn-blanco">
            <MonitorPlayIcon className="size-4" /> Abrir {interactivo.nacional ? 'el de tu Área' : 'el interactivo'} <ExternalLinkIcon className="size-3.5 opacity-80" />
        </Link>
    )
}

/**
 * La plantilla del mes, protagonista de la página Boletín, como escaparate (David, 1-dic-2026: «el anuncio del boletín
 * interactivo ya lo debemos quitar y hacer una mejor presentación de la nueva plantilla con su interactivo, pdf, pptx»;
 * de tres propuestas eligió ésta). La portada difuminada de fondo, su nombre en grande, el interactivo corriendo en una
 * laptop y sus tres salidas: abrir el interactivo (o con candado: el ejemplo y subir de plan), PDF y PowerPoint en un clic.
 * Sale de lo que manda el servidor (la plantilla más nueva, su portada y su piel por su número): la de cada mes llega sola.
 */
const PlantillaDelMes = ({ template, esLaNueva, esLaSuya, detalle, interactivo, puedeGenerar, generando, listo, onGenerar, onOtro, onVistaPrevia }: Props) => {
    const { numero, apodo } = partes(template.name)
    const [fondoListo, setFondoListo] = useState(false)
    useEffect(() => { setFondoListo(false) }, [template.id])

    return (
        <section className="pdm-escaparate hoy-rise relative overflow-hidden rounded-[26px] text-white" style={{ '--i': 1 } as React.CSSProperties}>
            <img src={template.picture.url} alt="" aria-hidden className={cn('pdm-fondo absolute inset-0 size-full object-cover', fondoListo && 'is-on')} onLoad={() => setFondoListo(true)} />
            <span aria-hidden className="pdm-velo absolute inset-0" />
            <div className="relative grid items-center gap-7 p-6 md:p-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)]">
                <div className="min-w-0">
                    <div className="flex flex-wrap gap-1.5">
                        {esLaNueva && <span className="pdm-tag bg-white/18 text-white ring-1 ring-white/30"><SparklesIcon className="size-3" /> La nueva de {mesActual()}</span>}
                        {esLaSuya && <span className="pdm-tag bg-white/12 text-white/90">Tu plantilla</span>}
                    </div>
                    <p className="mt-4 text-[12px] font-extrabold tracking-[.16em] text-white/70 uppercase">{numero} · tu boletín</p>
                    <h2 className="pdm-titulo mt-1">{apodo ?? numero}</h2>
                    <p className="mt-2 max-w-[48ch] text-[14.5px] leading-relaxed text-white/85">
                        {detalle}. {interactivo?.conPiel ? 'Ábrelo interactivo para tu junta, o descárgalo en PDF o PowerPoint.' : 'Descárgalo en PDF o PowerPoint.'}
                    </p>

                    {listo ? (
                        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl bg-white/14 px-4 py-3 text-[13px]">
                            <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-white/20"><CheckIcon className="size-3.5" strokeWidth={3} /></span>
                            <span className="min-w-0 flex-1">Tu {listo === 'pdf' ? 'PDF' : 'PowerPoint'} se está armando. Lo descargas en el panel de tareas, abajo a la derecha.</span>
                            <button type="button" onClick={onOtro} className="cursor-pointer text-[12.5px] font-bold underline-offset-2 hover:underline">Generar otro</button>
                        </div>
                    ) : (
                        <div className="mt-5 flex flex-wrap items-center gap-2.5">
                            {interactivo && <AccionesInteractivo interactivo={interactivo} />}
                            {([['pdf', FileTextIcon, 'PDF'], ['pptx', PresentationIcon, 'PowerPoint']] as const).map(([formato, Icono, nombre]) => (
                                <button key={formato} type="button" disabled={!puedeGenerar || !!generando} onClick={() => onGenerar(formato)} className="pdm-btn pdm-btn-borde-claro disabled:opacity-60">
                                    <Icono className="size-4" /> {generando === formato ? 'Armando…' : nombre}
                                </button>
                            ))}
                        </div>
                    )}
                    {interactivo?.bloqueado && interactivo.conPiel && !listo && <p className="mt-2.5 text-[12px] text-white/65">El interactivo viene en los planes Elite y Área. El ejemplo es una unidad inventada.</p>}
                    {interactivo && !interactivo.conPiel && !listo && <p className="mt-2.5 text-[12px] text-white/65">La {numero} todavía no tiene interactivo{interactivo.otra ? `; la ${partes(interactivo.otra.name).numero} sí` : ''}.</p>}
                </div>

                {/* La laptop con el interactivo corriendo; sin interactivo, la portada en grande (tocarla la abre en grande) */}
                <button type="button" onClick={onVistaPrevia} aria-label={`Ver la portada de ${template.name}`} className="pdm-laptop group mx-auto block w-full max-w-[560px] cursor-zoom-in">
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
