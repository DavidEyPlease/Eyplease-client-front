/**
 * El armador del boletín en PowerPoint para la APP del teléfono (`/boletin-pptx.html`, 5-dic-2026).
 *
 * David: «la app es lo que vendemos y la web es un secundario» y «quiero no tener que estar subiendo versiones de la app
 * para un tema de boletín». `GET reports/generate-pptx` no devuelve un archivo: devuelve el plan de diapositivas, y el
 * `.pptx` se arma en el navegador (pptxgenjs + jszip). La app no trae esas librerías: abre esta página DENTRO de sí misma
 * (un iframe oculto, como el visor del interactivo), le pasa el plan y recibe el archivo armado. El armado es EXACTAMENTE
 * el de la web (`buildUnityPptx` / `buildNationalPptx`): un cambio en el PowerPoint se sube a la web y llega solo a la app.
 *
 * Esta página no pinta nada, no lee nada por su cuenta, no usa sesión ni guarda nada: sólo transforma lo que le pasan.
 * La app pide `generate-pptx` con SU sesión y manda aquí lo que contestó la API. Mensajes (todos con `boletinPptx: true`
 * de ida a la app):
 *  - pptx → app: `listo` (ya puede recibir), `progreso` {id, texto, avance 0–100}, `archivo` {id, archivo (ArrayBuffer,
 *    transferido, no copiado), bytes, diapositivas, tipo MIME}, `error` {id, mensaje (en llano), detalle}.
 *  - app → pptx: `armar` {id, plan (el `template_resources` de la API tal cual), boletin (el `reportType` que pidió:
 *    `unit_newsletter` | `national_newsletter`, por si el plan no lo trae)}.
 *
 * Mismo modelo de confianza que el visor: a la app se le contesta con '*' (su origen es `capacitor://localhost` en
 * iPhone y `https://localhost` en Android, y un esquema propio no siempre sirve de destino). No se filtra nada: el archivo
 * se arma sólo con lo que la misma app mandó, y sólo se le hace caso a la ventana que abrió esta página.
 *
 * Las fotos se bajan desde ESTA página (el origen de la web), igual que en la web: mismas reglas de CORS y el mismo
 * avatar local (`/images/*-avatar.jpg`). Importa sólo los constructores del PowerPoint: nada de stores, sesión ni HTTP.
 */
import { buildNationalPptx } from '@/services/reports/buildNationalPptx'
import { buildUnityPptx } from '@/services/reports/buildUnityPptx'
import type { LayoutPptxPayload } from '@/services/pptx/layoutTypes'
import { NewsletterTypes } from '@/interfaces/common'

const MIME_PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'

type Armar = { id?: unknown, plan?: unknown, boletin?: unknown }

const app = window.parent
const avisar = (mensaje: Record<string, unknown>, transferir: Transferable[] = []) =>
    app.postMessage({ boletinPptx: true, ...mensaje }, '*', transferir)

/** El plan tiene lo mínimo que piden los constructores; si no, se dice en llano en lugar de romper a medias */
const esPlan = (plan: unknown): plan is LayoutPptxPayload => {
    const p = plan as Partial<LayoutPptxPayload> | null
    return !!p && typeof p === 'object' && Array.isArray(p.slides) && !!p.layouts && typeof p.layouts === 'object'
}

/** Uno a la vez: si la app pide otro mientras arma, espera su turno */
let cola: Promise<void> = Promise.resolve()

const armar = async ({ id, plan, boletin }: Armar) => {
    if (!esPlan(plan)) {
        avisar({ tipo: 'error', id, mensaje: 'El boletín llegó incompleto. Intenta de nuevo.', detalle: 'plan sin slides/layouts' })
        return
    }
    if (!plan.slides.length) {
        avisar({ tipo: 'error', id, mensaje: 'Tu boletín no tiene diapositivas con las secciones que elegiste.', detalle: 'slides vacío' })
        return
    }
    try {
        avisar({ tipo: 'progreso', id, texto: 'Preparando diapositivas...', avance: 5 })
        const onProgress = (texto: string, avance: number) => { avisar({ tipo: 'progreso', id, texto, avance }) }
        // Como la web (reportGenerator.generatePptxReport): el tipo del plan decide (la API manda ahí el `reportType`,
        // `unit_newsletter` o `national_newsletter`, aunque LayoutPptxPayload diga otra cosa); `boletin` si no lo trae
        const tipo = (plan as { type?: unknown }).type ?? boletin
        const blob = tipo === NewsletterTypes.UNITY ? await buildUnityPptx(plan, onProgress) : await buildNationalPptx(plan, onProgress)
        avisar({ tipo: 'progreso', id, texto: 'Entregando el archivo...', avance: 95 })
        const archivo = await blob.arrayBuffer()
        avisar({ tipo: 'archivo', id, archivo, bytes: archivo.byteLength, diapositivas: plan.slides.length, mime: MIME_PPTX }, [archivo])
    } catch (error) {
        console.error('No se pudo armar el PowerPoint:', error)
        avisar({
            tipo: 'error',
            id,
            mensaje: 'No se pudo armar tu PowerPoint. Revisa tu internet e intenta de nuevo.',
            detalle: String((error as Error)?.message ?? error).slice(0, 300),
        })
    }
}

window.addEventListener('message', (event: MessageEvent) => {
    // Sólo la app que abrió esta página
    if (event.source !== app || app === window || !event.data || typeof event.data !== 'object') return
    const mensaje = event.data as { tipo?: string } & Armar
    if (mensaje.tipo !== 'armar') return
    cola = cola.then(() => armar(mensaje))
})

if (app !== window) avisar({ tipo: 'listo' })
