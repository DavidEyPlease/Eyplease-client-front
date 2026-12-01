import { useRef, useState } from 'react'

import HomeOverdueBanner from '@/components/billing/enforcement/HomeOverdueBanner'
import BirthdayBanner from '@/pages/Dashboard/components/BirthdayBanner'
import useAuthStore from '@/store/auth'
import { cn } from '@/lib/utils'
import { titleCaseName } from './lib'
import HoyRail from './components/HoyRail'
import NovedadesStories from './components/NovedadesStories'
import UnitFeed from './components/UnitFeed'
import useUnitToday from './hooks/useUnitToday'
import useHoyColumnas from './hooks/useHoyColumnas'
import { useStrategyAccess } from '@/pages/Estrategia/feature'
import StrategyHoyCard from '@/pages/Estrategia/components/StrategyHoyCard'
import './hoy.css'
import { CuentaRegresiva, PortadaTemporada, useFechaDeTemporada } from '@/components/temporada/Adornos'
import useTemporada, { nivelDe } from '@/components/temporada/useTemporada'

/**
 * Hoy: la portada del rediseño, con la misma organización que el Hoy de la app. Arriba lo
 * urgente (pago, su cumpleaños), luego Novedades (la biblioteca, en historias) y el feed de su
 * unidad, con lo de hoy primero. A la izquierda, quién es y cómo va su seguimiento; a la
 * derecha ya está el Asistente, que lo pone el marco.
 *
 * Sólo se monta con el marco nuevo encendido: `pages/Dashboard` decide.
 */
const HoyPage = () => {
    const user = useAuthStore(state => state.user)
    const feed = useUnitToday()
    const [chip, setChip] = useState('all')
    const feedRef = useRef<HTMLDivElement>(null)
    // Con espacio (el Asistente cerrado, pantalla ancha) el feed va de dos en dos y lo de arriba se ensancha
    const { pagina, regla, columnas, ancho } = useHoyColumnas()
    // «Tu estrategia» de la consultora: entrada temporal, detrás de su interruptor (todavía no existe el cobro del plan)
    const strategy = useStrategyAccess()

    const firstName = titleCaseName((user?.name ?? '').trim().split(/\s+/)[0] ?? '')
    const todayPieces = feed.todayGroups.reduce((sum, group) => sum + group.pieces.length, 0)
    const waiting = feed.groups.reduce((sum, group) => sum + group.pieces.length - group.shared, 0)

    // La temporada (Navidad, Año Nuevo): la fecha con su saludo, o (nivel 3+) el saludo entero vestido de portada
    const fechaHoy = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })
    const fecha = useFechaDeTemporada(fechaHoy)
    const conPortada = nivelDe(useTemporada()) >= 3
    const resumen = !feed.loading && feed.groups.length > 0 ? (
        <>
            {todayPieces === 0
                ? 'Hoy no hay piezas nuevas'
                : `${todayPieces} ${todayPieces === 1 ? 'pieza nueva' : 'piezas nuevas'} hoy`}
            {waiting > 0 && ` y ${waiting} esperando a que ${waiting === 1 ? 'la' : 'las'} compartas`}.
        </>
    ) : null

    const arriba = (
        <>
            <HomeOverdueBanner />
            <BirthdayBanner />

            {strategy.show && <StrategyHoyCard locked={strategy.locked} />}

            <NovedadesStories index={1} />
        </>
    )

    // El saludo: en temporada, su portada; si no, la fecha, «Hola, …» y el resumen del día
    const saludo = conPortada ? (
        <PortadaTemporada fecha={fechaHoy} nombre={firstName} sub={resumen} />
    ) : (
        <>
            <p className={`text-[10.5px] font-extrabold tracking-[.14em] text-[#6C47FF] uppercase dark:text-[#A894FF] ${fecha.clase}`}>
                {fecha.texto}
            </p>
            <h1 className="hoy-title mt-1 text-[28px] leading-[1.1] font-extrabold tracking-tight">
                {firstName ? `Hola, ${firstName}.` : 'Hola.'} <em>Esto pasó hoy.</em>
            </h1>
            {resumen && <p className="mt-1.5 text-[13.5px] text-muted-foreground">{resumen}</p>}
            <CuentaRegresiva />
        </>
    )

    const onPickSection = (section: string) => {
        setChip(section)
        feedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }

    return (
        /* En ancho, la columna del seguimiento va fija a la izquierda. Más angosto, primero el saludo,
           luego el seguimiento en compacto y después el feed: lo primero que se lee es qué pasó hoy. */
        <div ref={pagina} data-columnas={columnas} style={ancho ? { '--hoy-ancho': `${ancho}px` } as React.CSSProperties : undefined} className="hoy-page relative grid grid-cols-1 items-start gap-x-[18px] gap-y-4 [grid-template-areas:'head'_'rail'_'body'] xl:grid-cols-[280px_minmax(0,1fr)] xl:grid-rows-[auto_1fr] xl:[grid-template-areas:'rail_head'_'rail_body']">
            {/* Mide `--hoy-col` (el ancho de una tarjeta) para saber cuántas caben */}
            <i ref={regla} aria-hidden className="pointer-events-none invisible absolute top-0 left-0 h-0 w-(--hoy-col)" />
            {/* El saludo arriba; de dos en dos se va adentro, al lado de la estrategia y Novedades */}
            {columnas === 1 && <header className="hoy-rise mx-auto w-full max-w-(--hoy-ancho) [grid-area:head]">{saludo}</header>}

            {/* Fija al lado del feed, pero con su PROPIO desplazamiento: si la pantalla es baja y no cabe
                entera, se baja con la rueda sobre ella en vez de quedar inalcanzable hasta el final del feed */}
            <aside className="hoy-rail mx-auto grid w-full max-w-(--hoy-ancho) grid-cols-1 gap-4 [grid-area:rail] empty:hidden xl:sticky xl:top-[90px] xl:max-h-[calc(100vh-106px)] xl:max-w-none xl:overflow-y-auto xl:pb-2">
                <HoyRail onPickSection={onPickSection} />
            </aside>

            <div className="mx-auto grid w-full max-w-(--hoy-ancho) grid-cols-1 gap-4 [grid-area:body]">
                {columnas === 2 ? (
                    /* De dos en dos (David: «que el enfócate esté al lado del hola Mariana, y así novedades cubre una
                       línea completa abajo de los dos y arriba de Mi unidad»). Cada tarjeta con su ancho de siempre:
                       renglón 1, el saludo y la estrategia; los avisos y Novedades, cada uno a todo lo ancho.
                       Sin estrategia, Novedades sube al lado del saludo para no dejar ese hueco. */
                    <div className={cn('hoy-arriba', strategy.show && 'con-estrategia')}>
                        <header className={cn('hoy-rise', !conPortada && 'hoy-titulo-llano')}>{saludo}</header>
                        {strategy.show && <StrategyHoyCard locked={strategy.locked} />}
                        <div className="hoy-arriba-ancho"><HomeOverdueBanner /></div>
                        <div className="hoy-arriba-ancho"><BirthdayBanner /></div>
                        <div className="hoy-arriba-novedades"><NovedadesStories index={1} /></div>
                    </div>
                ) : arriba}

                <div ref={feedRef} className="scroll-mt-[96px]">
                    <UnitFeed feed={feed} chip={chip} onChip={setChip} index={2} columnas={columnas} />
                </div>
            </div>
        </div>
    )
}

export default HoyPage
