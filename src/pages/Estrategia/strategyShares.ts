import { API_ROUTES } from '@/constants/api'
import type { StrategySlide } from '@/interfaces/strategy'
import HttpService from '@/services/http'
import useAuthStore from '@/store/auth'
import type { ShareOutcome } from './shareSlides'

/**
 * De dónde salió lo compartido (`piece` de `POST consultant/strategy/shares`): las piezas de «Tu estrategia» por su
 * llave, «Tu inventario» (`inventory`) y «Mándale cómo usarlo» (`howto`).
 */
export type SharedFrom = 'ahora' | 'duo' | 'regalo' | 'tambien' | 'inventory' | 'howto'

/** Lo que acepta la API por llamada (si no, 422) */
const MAX_KEYS = 10
const VALID_KEY = /^[0-9a-z_]+$/

/** Las llaves de las láminas tal como las acepta la ruta: sin repetir, sin llaves raras, máximo 10. */
export const sharedKeys = (slides: Array<Pick<StrategySlide, 'key'>> | undefined | null): string[] =>
    [...new Set((slides ?? []).map(slide => slide.key).filter(key => typeof key === 'string' && VALID_KEY.test(key)))].slice(0, MAX_KEYS)

/**
 * Cuándo cuenta como «me la llevé para mandarla». Lo único que sabe la web es cómo terminó `shareSlides`:
 * - `shared`: se abrió la hoja de compartir del teléfono/navegador y ella escogió a dónde. Sí cuenta.
 * - `downloaded`: «Bajar … (WhatsApp Web)», o el navegador sin hoja de compartir: se bajaron y se copió el mensaje. Sí cuenta.
 * - `canceled`: cerró la hoja sin escoger. No cuenta. Un error al preparar las imágenes, tampoco.
 * «Copiar mensaje» y «Abrir WhatsApp» (sólo el texto) no cuentan: no llevan las imágenes.
 */
export const countsAsShared = (outcome: ShareOutcome) => outcome === 'shared' || outcome === 'downloaded'

/**
 * La API todavía sin la ruta (la web sale antes que el despliegue): al primer 404/405 se deja de llamar en esta visita,
 * para no repetir la línea roja de la consola por cada compartida. Al recargar la página se intenta otra vez.
 */
let routeMissing = false

/** Con plan gratis ve el EJEMPLO con candado (ejemplo.ts): lo que haga ahí no es de su estrategia y no se anota */
const isExample = () => (useAuthStore.getState().user?.plan?.plan_key ?? '').startsWith('free')

/**
 * Le avisa a la API qué láminas compartió (para saber qué imágenes se usan de verdad). Una sola llamada por acción con
 * todas sus láminas. Sin esperar la respuesta y en silencio: directo con `HttpService` (sin toast ni react-query) y un
 * fallo no se enseña ni estorba al compartir. El «ver como» de soporte lo descarta la API (responde `recorded: 0`): la
 * web no lo distingue, `/me` no lo dice.
 */
export const notifyStrategyShared = (slides: Array<Pick<StrategySlide, 'key'>> | undefined | null, piece: SharedFrom) => {
    try {
        if (routeMissing || isExample()) return
        const keys = sharedKeys(slides)
        if (!keys.length) return
        void HttpService.post(API_ROUTES.CONSULTANT.STRATEGY_SHARES, { keys, piece }).catch((error: unknown) => {
            const status = (error as { status?: number } | null)?.status
            if (status === 404 || status === 405) routeMissing = true
        })
    } catch {
        // Nada: el aviso nunca debe estorbar al compartir
    }
}

/** Sólo para las pruebas: vuelve a intentar la ruta como al recargar */
export const resetStrategySharesForTests = () => { routeMissing = false }
