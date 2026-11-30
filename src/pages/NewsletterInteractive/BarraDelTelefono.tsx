import { useEffect } from 'react'

import { cn } from '@/lib/utils'
import { SeccionDelMotor } from './useSeccionesDelMotor'

/** La piel clara (la 11) lleva la barra en marfil; las oscuras (9 y 10), en vino casi negro como la app. */
const TONOS = {
    oscuro: {
        barra: 'bg-[#170d16]/90 text-[#fff4ec] ring-[#f3c0cc]/20 shadow-[0_18px_44px_-18px_rgba(0,0,0,0.85)]',
        sub: 'text-[#f3c0cc]',
        toque: 'active:bg-white/10',
        riel: 'bg-white/10',
        hoja: 'bg-[#1b0f1a] text-[#fff4ec]',
        fila: 'border-white/10',
        actual: 'bg-white/10',
        num: 'bg-white/10 text-white/70',
        numActual: 'bg-[#f3d28c] text-[#3a1020]',
    },
    claro: {
        barra: 'bg-[#fffaf4]/92 text-[#38241c] ring-[#a8772f]/25 shadow-[0_18px_44px_-20px_rgba(84,52,24,0.55)]',
        sub: 'text-[#a91f33]',
        toque: 'active:bg-[#38241c]/5',
        riel: 'bg-[#38241c]/10',
        hoja: 'bg-[#fffaf4] text-[#38241c]',
        fila: 'border-[#38241c]/10',
        actual: 'bg-[#f3e9dc]',
        num: 'bg-[#38241c]/8 text-[#38241c]/60',
        numActual: 'bg-[#a8772f] text-white',
    },
}

const ICONO = 'size-[19px] fill-none stroke-current stroke-[2.2] [stroke-linecap:round] [stroke-linejoin:round]'

interface Props {
    tono: 'oscuro' | 'claro'
    secciones: SeccionDelMotor[]
    actual: number
    avance: number
    indiceAbierto: boolean
    onIndice: (abierto: boolean) => void
    onIr: (key: string) => void
    onPresentar: () => void
    /** Sin él (el ejemplo, la liga pública) no sale «Compartir» */
    onCompartir?: () => void
}

/**
 * Los botones del boletín interactivo en el teléfono, abajo, donde llega el pulgar (como en la app): Secciones (el
 * índice para saltar a cualquiera), Presentar (el Modo junta del motor, que en el teléfono no tenía botón) y Compartir.
 * Encima, una línea dorada con lo que lleva recorrido. Sólo en el teléfono (`md:hidden`).
 */
const BarraDelTelefono = ({ tono, secciones, actual, avance, indiceAbierto, onIndice, onIr, onPresentar, onCompartir }: Props) => {
    const t = TONOS[tono]
    const seccion = secciones[actual]?.title

    // El índice abierto se cierra con «atrás» del teléfono (Escape en teclado)
    useEffect(() => {
        if (!indiceAbierto) return
        const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') onIndice(false) }
        addEventListener('keydown', tecla)
        return () => removeEventListener('keydown', tecla)
    }, [indiceAbierto, onIndice])

    return (
        <div className="md:hidden">
            {indiceAbierto && (
                <div className="fixed inset-0 z-[60] flex items-end bg-black/40" onClick={() => onIndice(false)}>
                    <div role="dialog" aria-label="Secciones del boletín" onClick={e => e.stopPropagation()}
                        className={cn('max-h-[78dvh] w-full overflow-y-auto rounded-t-[24px] px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+18px)] shadow-[0_-20px_50px_-20px_rgba(0,0,0,.6)]', t.hoja)}>
                        <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-current opacity-20" aria-hidden />
                        <p className="text-[16px] font-extrabold">Secciones de tu boletín</p>
                        <p className="text-[11.5px] opacity-70">{secciones.length} secciones este mes · toca una para ir ahí</p>
                        <ol className="mt-3">
                            {secciones.map((s, i) => (
                                <li key={s.key} className={cn('border-b last:border-b-0', t.fila)}>
                                    <button type="button" onClick={() => { onIndice(false); onIr(s.key) }}
                                        className={cn('flex w-full items-center gap-3 rounded-xl px-2.5 py-3 text-left', i === actual && t.actual)}>
                                        <span className={cn('grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-extrabold tabular-nums', i === actual ? t.numActual : t.num)}>{i + 1}</span>
                                        <span className="min-w-0 flex-1 truncate text-[14px] font-bold">{s.title}</span>
                                        {i === actual && <span className={cn('shrink-0 text-[10.5px] font-extrabold', t.sub)}>Estás aquí</span>}
                                    </button>
                                </li>
                            ))}
                        </ol>
                    </div>
                </div>
            )}
            <nav aria-label="Controles del boletín"
                className={cn('fixed inset-x-3 z-50 overflow-hidden rounded-[22px] ring-1 backdrop-blur-md', t.barra)}
                style={{ bottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}>
                <span className={cn('block h-[3px]', t.riel)} aria-hidden>
                    <i className="block h-full bg-[linear-gradient(90deg,#c9a24a,#f3d28c)] transition-[width] duration-200" style={{ width: `${Math.round(avance * 100)}%` }} />
                </span>
                <div className={cn('grid gap-1 p-1.5', onCompartir ? 'grid-cols-[1.25fr_1fr_1fr]' : 'grid-cols-[1.4fr_1fr]')}>
                    <button type="button" onClick={() => onIndice(true)} className={cn('flex min-w-0 items-center gap-2 rounded-2xl px-3 py-2 text-left', t.toque)}
                        aria-label={`Secciones${seccion ? `, vas en ${seccion}` : ''}`}>
                        <svg viewBox="0 0 24 24" className={ICONO} aria-hidden><path d="M4 6h16M4 12h16M4 18h10" /></svg>
                        <span className="min-w-0 leading-tight">
                            <b className="block text-[12.5px] font-bold">Secciones</b>
                            <small className={cn('block truncate text-[10.5px]', t.sub)}>{seccion ?? 'Portada'}</small>
                        </span>
                    </button>
                    <button type="button" onClick={onPresentar} className="flex flex-col items-center justify-center gap-0.5 rounded-2xl bg-[linear-gradient(180deg,#f3d28c,#c9a24a)] px-2 py-2 text-[#3a1020] active:brightness-95">
                        <svg viewBox="0 0 24 24" className="size-[18px] fill-current" aria-hidden><path d="M8 5.5v13l10.5-6.5z" /></svg>
                        <b className="text-[12px] font-extrabold">Presentar</b>
                    </button>
                    {onCompartir && (
                        <button type="button" onClick={onCompartir} className={cn('flex flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-2', t.toque)}>
                            <svg viewBox="0 0 24 24" className={ICONO} aria-hidden><path d="M12 15V4M8 8l4-4 4 4" /><path d="M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>
                            <b className="text-[12px] font-bold">Compartir</b>
                        </button>
                    )}
                </div>
            </nav>
        </div>
    )
}

export default BarraDelTelefono
