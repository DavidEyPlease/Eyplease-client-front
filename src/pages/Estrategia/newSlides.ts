import type { StrategySlide } from '@/interfaces/strategy'

type WithSlides = { slides?: Array<Pick<StrategySlide, 'is_new'>> | null }

/** ¿Trae alguna lámina nueva? (`is_new`: el banco la publicó hace menos de 14 días; la API de antes no lo manda) */
export const hasNewSlide = (piece: WithSlides | null | undefined) => !!piece?.slides?.some(slide => slide.is_new)

/** Cuántas piezas traen alguna lámina nueva */
export const piecesWithNewSlides = (pieces: WithSlides[]) => pieces.filter(hasNewSlide).length

/**
 * El renglón de la tarjeta de Hoy: «3 piezas listas» y, si alguna trae imagen nueva, «3 piezas listas, 1 nueva» (la
 * misma pieza que dice «NUEVA» en «Para tus clientas»; corto para no crecer la tarjeta). Nulo sin piezas.
 */
export const readyPiecesLabel = (pieces: WithSlides[]) => {
    if (!pieces.length) return null
    const ready = `${pieces.length} ${pieces.length === 1 ? 'pieza lista' : 'piezas listas'}`
    const fresh = piecesWithNewSlides(pieces)
    if (!fresh) return ready
    if (pieces.length === 1) return '1 pieza nueva lista'
    return `${ready}, ${fresh} ${fresh === 1 ? 'nueva' : 'nuevas'}`
}
