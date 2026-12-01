import { useEffect, useState } from 'react'

import useAuthStore from '@/store/auth'

import { Temporada } from '@/interfaces/temporada'

export type { Temporada }

const dos = (n: number) => String(n).padStart(2, '0')
export const hoyLocal = () => {
    const d = new Date()
    return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
}

/** Sólo si hoy cae entre sus fechas: la pestaña puede quedarse abierta de un día para otro */
export const temporadaVigente = (temporada?: Temporada | null, hoy = hoyLocal()): Temporada | null => {
    if (!temporada) return null
    if (temporada.desde && hoy < temporada.desde) return null
    if (temporada.hasta && hoy > temporada.hasta) return null
    return temporada
}

/** «navidad-2026» → «navidad» (para las clases y los dibujos de la web) */
export const tipoDe = (temporada: Temporada) => temporada.clave.replace(/-\d{4}$/, '')

export const nivelDe = (temporada: Temporada | null) => (temporada ? Math.max(0, Math.min(4, temporada.web?.nivel ?? 1)) : 0)

/** La cuenta regresiva que toca hoy (la primera fecha que no ha pasado), con cuántos días faltan */
export const cuentaDeHoy = (temporada: Temporada | null, hoy = hoyLocal()) => {
    const cuenta = [...(temporada?.cuentas ?? [])].sort((a, b) => a.fecha.localeCompare(b.fecha)).find(c => c.fecha >= hoy)
    if (!cuenta) return null
    const faltan = Math.round((Date.parse(`${cuenta.fecha}T00:00:00Z`) - Date.parse(`${hoy}T00:00:00Z`)) / 86_400_000)
    return { ...cuenta, faltan }
}

/** Dentro de la sesión: la de `util-data` */
const useTemporada = () => temporadaVigente(useAuthStore(state => state.utilData.temporada))

/**
 * Antes de entrar (pantalla de acceso) todavía no hay `util-data`: se pide la temporada pública
 * (`GET /temporada`, sin sesión; en la API sería una ruta nueva que devuelve lo mismo sin empresa).
 */
export const useTemporadaPublica = () => {
    const [temporada, setTemporada] = useState<Temporada | null>(null)
    useEffect(() => {
        let vivo = true
        fetch(`${import.meta.env.VITE_API_URL}/temporada`, { headers: { Accept: 'application/json' } })
            .then(r => (r.ok ? r.json() : null))
            .then(json => { if (vivo) setTemporada(temporadaVigente(json?.data ?? null)) })
            .catch(() => { /* sin temporada, la puerta de siempre */ })
        return () => { vivo = false }
    }, [])
    return temporada
}

export default useTemporada
