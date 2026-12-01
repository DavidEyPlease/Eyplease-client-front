import { useLayoutEffect, useRef, useState } from 'react'

/** La columna más angosta con la que una tarjeta del feed se sigue viendo bien (el mínimo de `--hoy-col`) */
const COLUMNA_MINIMA = 440
/** El espacio entre tarjetas (gap-4) */
const ESPACIO = 16
/** La columna fija del seguimiento a la izquierda, con su espacio (sólo en ancho, `xl`) */
const RIEL = 280 + 18

/**
 * Cuántas columnas caben en Hoy (1-dic-2026, David: «se desperdician mucho los lados cuando el chat
 * no está abierto»). La tarjeta del feed mide `--hoy-col` (sale del ALTO de la ventana, para que la
 * pieza quepa entera); antes el contenido medía eso siempre y, con el Asistente cerrado, quedaba una
 * columna angosta en medio de mucho vacío. Ahora se mide el espacio que de verdad hay: si caben dos
 * tarjetas, todo va de dos en dos CON SU TAMAÑO DE SIEMPRE (David: «que se acomode, no que se
 * extienda»): arriba el saludo y a su lado la estrategia y Novedades; abajo el feed. Con el Asistente
 * abierto o en pantallas más chicas que `xl` queda como siempre.
 *
 * Devuelve el `ref` de la página, el de una regla invisible que mide `--hoy-col` y el acomodo:
 * `ancho` en px (null = el de siempre, una columna).
 */
const useHoyColumnas = () => {
    const pagina = useRef<HTMLDivElement>(null)
    const regla = useRef<HTMLElement>(null)
    const [acomodo, setAcomodo] = useState<{ columnas: 1 | 2, ancho: number | null }>({ columnas: 1, ancho: null })

    useLayoutEffect(() => {
        const page = pagina.current
        const medida = regla.current
        if (!page || !medida) return
        const xl = window.matchMedia('(min-width: 80rem)')
        const medir = () => {
            const columna = medida.offsetWidth
            const disponible = page.clientWidth - (xl.matches ? RIEL : 0)
            // SÓLO en el simulador (`…&antes=1`): como era antes, para compararlo
            const antes = import.meta.env.DEV && (window as { __hoyAntes?: boolean }).__hoyAntes === true
            // Sólo en ancho (`xl`, con la columna del seguimiento a la izquierda): más angosto queda como siempre
            const columnas = !antes && xl.matches && disponible >= COLUMNA_MINIMA * 2 + ESPACIO ? 2 : 1
            // Dos tarjetas nunca más anchas que la de siempre: así la pieza sigue cabiendo entera en la pantalla
            const ancho = columnas === 2 ? Math.floor(Math.min(disponible, columna * 2 + ESPACIO)) : null
            setAcomodo(previo => (previo.columnas === columnas && previo.ancho === ancho ? previo : { columnas, ancho }))
        }
        const observador = new ResizeObserver(medir)
        observador.observe(page)
        // El alto de la ventana cambia `--hoy-col` sin cambiar el ancho de la página
        window.addEventListener('resize', medir)
        xl.addEventListener('change', medir)
        medir()
        return () => {
            observador.disconnect()
            window.removeEventListener('resize', medir)
            xl.removeEventListener('change', medir)
        }
    }, [])

    return { pagina, regla, ...acomodo }
}

export default useHoyColumnas
