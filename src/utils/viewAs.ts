import { toast } from "sonner"

/**
 * Cuentas de soporte «ver como» (12-dic-2026): entran y ven la cuenta de una clienta, sólo para mirar. `/me` trae
 * `viewing_as` y la API contesta 403 con este código a cualquier acción (ReadOnlyWhenViewingAs).
 */
export const VIEW_AS_READ_ONLY = 'VIEW_AS_READ_ONLY'

/** Cuándo avisó el último 403 «sólo para mirar» (0 = nunca: con una clienta normal nada de esto se activa) */
let lastNoticeAt = 0
const QUIET_MS = 2500

export const isViewAsReadOnly = (error: unknown): boolean =>
    (error as { errors?: { code?: unknown } } | null)?.errors?.code === VIEW_AS_READ_ONLY

/** Un solo aviso tranquilo (no rojo), aunque fallen varias acciones seguidas: siempre el mismo id */
export const noticeViewAsReadOnly = (error: unknown) => {
    lastNoticeAt = Date.now()
    const message = (error as { message?: unknown } | null)?.message
    toast(typeof message === 'string' && message ? message : 'Esta cuenta es sólo para mirar: no puede hacer cambios.', { id: VIEW_AS_READ_ONLY })
}

/*
 * Cada pantalla tiene su propio «No se pudo …» en rojo cuando una acción falla (son decenas). Justo después del 403
 * «sólo para mirar» ese rojo sobra: el aviso de arriba ya dijo por qué. Sólo calla los rojos de los 2.5 s siguientes a
 * ese 403; fuera de una cuenta «ver como» nunca pasa.
 */
const showError = toast.error
toast.error = ((...args: Parameters<typeof toast.error>) => (
    Date.now() - lastNoticeAt < QUIET_MS ? VIEW_AS_READ_ONLY : showError(...args)
)) as typeof toast.error
