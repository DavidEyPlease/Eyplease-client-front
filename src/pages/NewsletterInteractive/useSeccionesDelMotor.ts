import { RefObject, useCallback, useEffect, useState } from 'react'

/** Cómo se llama cada sección del boletín en el índice (las de la plantilla, en orden). Igual que en la app. */
const NOMBRES: Record<string, string> = {
    entrada: 'Portada',
    carrera: 'La carrera del mes',
    podio: 'El podio',
    estrellas: 'Estrellas',
    descuento: 'Descuento',
    'circulo-rosa': 'Círculo Rosa',
    'dia-por-dia': 'Día por día',
    tempraneras: 'Tempraneras',
    iniciadoras: 'Iniciadoras',
    camino: 'Camino al Éxito',
    productos: 'Productos',
    cumpleanos: 'Cumpleaños',
    aniversarios: 'Aniversarios',
    cierre: 'Cierre y mensaje',
}

export interface SeccionDelMotor { key: string, title: string, el: HTMLElement }

/**
 * Lo que la barra del teléfono necesita del boletín (el motor vive en un Shadow DOM): qué secciones quedaron (el motor
 * quita las que ese mes no tienen datos), en cuál va y cuánto lleva recorrido; y llevarla a una sección o abrir el
 * Modo junta con el botón del propio motor. Es el `useMotorControls` de la app, con la ventana como desplazador.
 */
const useSeccionesDelMotor = (hostRef: RefObject<HTMLDivElement | null>, listo: boolean) => {
    const [secciones, setSecciones] = useState<SeccionDelMotor[]>([])
    const [actual, setActual] = useState(0)
    const [avance, setAvance] = useState(0)

    const raiz = useCallback(() => hostRef.current?.shadowRoot ?? null, [hostRef])

    // Las secciones que quedaron (se vuelven a leer un momento después: el motor quita algunas al armarse)
    useEffect(() => {
        if (!listo) { setSecciones([]); return }
        const leer = () => {
            const root = raiz()
            if (!root) return
            setSecciones([...root.querySelectorAll<HTMLElement>('main > section')]
                .filter(el => !el.hidden && el.offsetHeight > 0)
                .map(el => {
                    const key = el.id || el.classList[0] || ''
                    return { key, title: NOMBRES[key] ?? (el.querySelector('h2')?.textContent?.trim() || key), el }
                }))
        }
        leer()
        const timers = [600, 2000].map(ms => window.setTimeout(leer, ms))
        return () => timers.forEach(t => window.clearTimeout(t))
    }, [listo, raiz])

    // En qué sección va y cuánto lleva: al desplazarse, una vez por cuadro
    useEffect(() => {
        if (!listo || secciones.length === 0) return
        let cuadro = 0
        const medir = () => {
            cuadro = 0
            const max = document.documentElement.scrollHeight - innerHeight
            setAvance(max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0)
            const linea = innerHeight * .4
            let i = 0
            secciones.forEach((s, k) => { if (s.el.getBoundingClientRect().top <= linea) i = k })
            setActual(i)
        }
        const alMover = () => { if (!cuadro) cuadro = requestAnimationFrame(medir) }
        medir()
        addEventListener('scroll', alMover, { passive: true })
        addEventListener('resize', alMover)
        return () => {
            removeEventListener('scroll', alMover)
            removeEventListener('resize', alMover)
            if (cuadro) cancelAnimationFrame(cuadro)
        }
    }, [listo, secciones])

    const irA = useCallback((key: string) => {
        const s = secciones.find(x => x.key === key)
        if (!s) return
        // la barra de arriba del motor mide ~52 px en el teléfono
        scrollTo({ top: Math.max(0, s.el.getBoundingClientRect().top + scrollY - 58), behavior: 'smooth' })
    }, [secciones])

    const presentar = useCallback(() => raiz()?.querySelector<HTMLButtonElement>('[data-junta]')?.click(), [raiz])

    return { secciones, actual, avance, irA, presentar }
}

export default useSeccionesDelMotor
