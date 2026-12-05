/**
 * El visor del boletín interactivo para la APP del teléfono (`/boletin-visor.html`, 30-nov-2026).
 *
 * La app ya no trae el motor ni las pieles (la Plantilla 11 se atoró porque vivían dentro de la app y la app sólo cambia
 * publicando otra versión). Ahora la app abre esta página DENTRO de sí misma (un iframe) y le pasa los datos de la Directora
 * por mensajes; el diseño (motor, plantilla, estilo y la piel de cada mes) es el de la web. Una plantilla nueva sólo se
 * sube a la web.
 *
 * Esta página no lee nada por su cuenta ni guarda nada: la app hace las llamadas con su sesión y le contesta. Mensajes:
 *  - visor → app: `listo` (ya puede recibir), `pintado` {piel, tono, mes}, `estado` {sections, current, progress, enJunta,
 *    ajustesAbiertos}, `cambiarMes` {valor}, `volver`, `guardar` {id, cambios} (ajustes o mensaje de cierre).
 *  - app → visor: `datos` {datos, yearMonth, ejemplo, meses, areaSegura, piel} (con `ejemplo`, el visor usa la unidad de
 *    ejemplo de la web y no los datos), `respuesta` {id, ok, ajustes}, y los botones de
 *    la app: `irA` {key}, `presentar`, `salirDeJunta`, `ajustes`.
 *
 * La piel (5-dic-2026): «el boletín interactivo no es solo uno y va con las plantillas» (David). La app manda en `piel` la
 * de la plantilla que la Directora eligió (p. ej. `p10`); si viene y existe aquí, se pinta con ésa, también en el ejemplo.
 * Si no viene (la app 46 publicada no la manda) o es una que esta web no tiene, se queda la del mes, como antes. `pintado`
 * avisa la piel que de verdad se usó: con ésa la app pide la liga para compartir y pone el tono de su barra.
 */
import { BoletinDinamico, BoletinDinamicoDatos, crearBoletinDinamico } from '@/pages/NewsletterInteractive/dinamico/motor'
import { precargar } from '@/pages/NewsletterInteractive/meses'
import { MES_DEL_EJEMPLO, PIEZAS, Piel, TONO, esPiel, fondoDe, pielDelMes } from '@/pages/NewsletterInteractive/pieles'

/** Cómo se llama cada sección en el índice de la app (las que no estén aquí usan su título) */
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

/**
 * Lo que la app le agrega al motor (antes vivía en la app como ESTILO_APP): la X dice «Cerrar», en el teléfono se quita
 * la marca, abajo queda lugar para los botones de la app y se respeta la muesca y la barra de inicio del iPhone (la app
 * manda cuánto miden: dentro de un iframe el teléfono no las informa).
 */
const ESTILO_APP = [
    '.barra{top:calc(10px + var(--area-arriba, 0px))}',
    '.ajustes{max-height:calc(100dvh - 120px - var(--area-arriba, 0px));overflow:auto}',
    '.volver{width:auto;display:inline-flex;align-items:center;gap:6px;padding:0 13px 0 10px;font-size:13px;font-weight:700;color:inherit}',
    ".volver::after{content:'Cerrar'}",
    '@media (max-width:480px){.marca{display:none}}',
    // (en `main`, como la barra del teléfono de la web: si las dos lo ponen, gana éste y no se suma dos veces)
    'main{padding-bottom:calc(96px + var(--area-abajo, 0px))}',
    '.hud-junta{bottom:calc(16px + var(--area-abajo, 0px))}',
    '.pagina.junta .barra{transform:translate(-50%,calc(-100% - 24px - var(--area-arriba, 0px)))}',
].join('')

type DatosDeLaApp = {
    datos: BoletinDinamicoDatos
    yearMonth: string
    ejemplo?: boolean
    meses?: Array<{ valor: string, etiqueta: string }>
    areaSegura?: { arriba?: number, abajo?: number }
    /** La piel de la plantilla elegida en la app; sin ella (o si no existe aquí), la del mes */
    piel?: string | null
}

const host = document.getElementById('boletin') as HTMLDivElement
const app = window.parent
let boletin: BoletinDinamico | null = null
let pedidos = 0
const esperando = new Map<number, { listo: (valor: unknown) => void, falla: (error: Error) => void }>()

/**
 * A la app se le contesta con '*': su origen es `capacitor://localhost` en iPhone y `https://localhost` en Android, y un
 * esquema propio como `capacitor:` no siempre sirve de destino. No se filtra nada: el visor sólo devuelve lo que la app le
 * dio (secciones, ajustes que la Directora escribió); los datos van de la app al visor, y la app los manda sólo al
 * origen de la web.
 */
const avisar = (mensaje: Record<string, unknown>) => app.postMessage({ boletinVisor: true, ...mensaje }, '*')

/** La app guarda (ajustes o el mensaje de cierre) con su sesión y contesta con lo que quedó */
const guardar = (cambios: Record<string, unknown>) => new Promise<unknown>((listo, falla) => {
    const id = ++pedidos
    esperando.set(id, { listo, falla })
    avisar({ tipo: 'guardar', id, cambios })
    window.setTimeout(() => {
        if (!esperando.has(id)) return
        esperando.delete(id)
        falla(new Error('No se pudo guardar. Intenta de nuevo.'))
    }, 20000)
})

/* En la app no se pide pantalla completa (ya la ocupa; iOS ponía su letrero y al salir dejaba la página encogida) */
document.documentElement.requestFullscreen = () => Promise.resolve()

// ---- Lo que la app ve del boletín: secciones, en cuál va, cuánto lleva, si está en Modo junta ----
let secciones: Array<{ key: string, title: string, el: HTMLElement }> = []
let ultimoEstado = ''
const raiz = () => host.shadowRoot
const leerSecciones = () => {
    secciones = [...(raiz()?.querySelectorAll<HTMLElement>('main > section') ?? [])]
        .filter(el => !el.hidden && el.offsetHeight > 0)
        .map(el => {
            const key = el.id || el.classList[0] || ''
            return { key, title: NOMBRES[key] ?? (el.querySelector('h2')?.textContent?.trim() || key), el }
        })
}
const reportar = () => {
    const linea = window.innerHeight * 0.35
    let current = 0
    secciones.forEach((s, i) => { if (s.el.getBoundingClientRect().top <= linea) current = i })
    const max = document.documentElement.scrollHeight - window.innerHeight
    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
    const estado = {
        sections: secciones.map(({ key, title }) => ({ key, title })),
        current,
        progress: Math.round(progress * 1000) / 1000,
        enJunta: !!raiz()?.querySelector('.pagina')?.classList.contains('junta'),
        ajustesAbiertos: raiz()?.querySelector('[data-ajustes]')?.getAttribute('aria-expanded') === 'true',
    }
    const firma = JSON.stringify(estado)
    if (firma === ultimoEstado) return
    ultimoEstado = firma
    avisar({ tipo: 'estado', ...estado })
}
let cuadro = 0
window.addEventListener('scroll', () => { if (!cuadro) cuadro = requestAnimationFrame(() => { cuadro = 0; reportar() }) }, { passive: true })
let vigilante: MutationObserver | null = null

const pulsar = (selector: string) => raiz()?.querySelector<HTMLElement>(selector)?.click()

// ---- Pintar ----
const pintar = async ({ datos: recibidos, yearMonth, ejemplo, meses, areaSegura, piel: pielPedida }: DatosDeLaApp) => {
    // La unidad de ejemplo (planes sin el boletín interactivo) es la de la web: la app no la trae
    const datos = ejemplo ? (await import('@/pages/NewsletterInteractive/ejemplo')).boletinDeEjemplo() : recibidos
    // La de la plantilla que eligió (como `?piel=` en la página de la web); si no la manda o no existe, la del mes
    const piel: Piel = esPiel(pielPedida) ? pielPedida : pielDelMes(ejemplo ? MES_DEL_EJEMPLO : yearMonth)
    host.style.setProperty('--area-arriba', `${Math.max(0, areaSegura?.arriba ?? 0)}px`)
    host.style.setProperty('--area-abajo', `${Math.max(0, areaSegura?.abajo ?? 0)}px`)

    // Lo primero que se ve, ya bajado, para que la portada no salga a medias
    const dir = (datos.directora ?? {}) as { foto?: string | null, fotoOriginal?: string | null }
    const urls = [...PIEZAS[piel], ...fondoDe(piel, true)].map(f => `/boletin/${piel}/${f}.webp`).concat(dir.foto || dir.fotoOriginal || '').filter(Boolean)
    await precargar(urls)

    boletin?.destruir()
    vigilante?.disconnect()
    window.scrollTo(0, 0)
    boletin = crearBoletinDinamico(host, datos, {
        piel,
        meses: ejemplo ? [] : meses ?? [],
        mes: yearMonth,
        cambiarMes: valor => avisar({ tipo: 'cambiarMes', valor }),
        volver: () => avisar({ tipo: 'volver' }),
        guardarAjustes: ejemplo ? undefined : cambios => guardar(cambios as Record<string, unknown>).then(ajustes => { if (ajustes) datos.ajustes = ajustes as BoletinDinamicoDatos['ajustes'] }),
        guardarMensaje: ejemplo ? undefined : mensaje => guardar({ mensaje }).then(ajustes => { if (ajustes) datos.ajustes = ajustes as BoletinDinamicoDatos['ajustes'] }),
    })
    const extra = document.createElement('style')
    extra.textContent = ESTILO_APP
    raiz()?.appendChild(extra)

    // El motor quita algunas secciones al armarse: se leen otra vez un instante después
    leerSecciones()
    ;[600, 2000].forEach(ms => window.setTimeout(() => { leerSecciones(); ultimoEstado = ''; reportar() }, ms))
    const pagina = raiz()?.querySelector('.pagina')
    vigilante = new MutationObserver(() => reportar())
    if (pagina) vigilante.observe(pagina, { attributes: true, attributeFilter: ['class'] })
    const botonAjustes = raiz()?.querySelector('[data-ajustes]')
    if (botonAjustes) vigilante.observe(botonAjustes, { attributes: true, attributeFilter: ['aria-expanded'] })

    avisar({ tipo: 'pintado', piel, tono: TONO[piel], mes: datos.mes })
    reportar()
}

window.addEventListener('message', (event: MessageEvent) => {
    // Sólo la app que abrió este visor
    if (event.source !== app || !event.data || typeof event.data !== 'object') return
    const mensaje = event.data as { tipo?: string } & Record<string, unknown>
    switch (mensaje.tipo) {
        case 'datos':
            pintar(mensaje as unknown as DatosDeLaApp).catch(error => avisar({ tipo: 'error', mensaje: String(error?.message ?? error) }))
            break
        case 'respuesta': {
            const pedido = esperando.get(Number(mensaje.id))
            if (!pedido) return
            esperando.delete(Number(mensaje.id))
            if (mensaje.ok) pedido.listo(mensaje.ajustes)
            else pedido.falla(new Error(typeof mensaje.error === 'string' ? mensaje.error : 'No se pudo guardar.'))
            break
        }
        case 'irA':
            secciones.find(s => s.key === mensaje.key)?.el.scrollIntoView({ behavior: 'smooth', block: 'start' })
            break
        case 'presentar':
            if (!raiz()?.querySelector('.pagina')?.classList.contains('junta')) pulsar('[data-junta]')
            break
        case 'salirDeJunta':
            pulsar('[data-j-salir]')
            break
        case 'ajustes':
            pulsar('[data-ajustes]')
            break
    }
})

avisar({ tipo: 'listo' })
