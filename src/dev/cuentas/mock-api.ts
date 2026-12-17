// SÓLO DEV: una API de mentira para recorrer la web ENTERA como cada plan real, sin sesión ni contraseñas.
// Es el mismo simulador que tiene la app (su `src/dev/cuentas`): los planes y el catálogo son copia de
// producción (19-sep-2026); la gente y las piezas son inventadas. No entra en el build.
import plans from './planes.json'
import utilData from './util-data.json'
import { temporadaDemo } from '../temporada/demo'
import { boletinDinamicoDemo } from './boletin-dinamico-demo'
// las cifras de un área real con la gente inventada y sin fotos (Boletin-Interactivo/nacional-p9)
import boletinNacionalDemo from './boletin-nacional-demo.json'
import { invitarEnDemo, misDirectorasDemo } from './mis-directoras-demo'
import { createStrategyDemo } from './estrategia-demo'
import { createUnitInvitationsDemo, giftTrialEnds, giftView } from './regalo-demo'

export type DemoPlan = typeof plans[number]
export const PLANS: DemoPlan[] = plans

const PEOPLE = ['Ana Valadez Ángeles', 'Evangelina Caracheo', 'Andrea Gorgonio', 'María Elvia Aguilar', 'Rosa Luz Arteaga', 'Guadalupe García']
const now = new Date()
const iso = (daysAgo = 0) => new Date(now.getTime() - daysAgo * 86400000).toISOString()
const month = (back = 0) => { const d = new Date(now.getFullYear(), now.getMonth() - back, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01` }

/*
 * `plan=zermat&top10=1` (15-dic-2026): el Plan Zermat con las tres secciones del Top 10, que todavía no existen en
 * producción, y sus avisos en la campana. Para ver en local que la lista vertical sale COMPLETA (Hoy y Publicaciones),
 * que el rótulo «Actualizado en vivo · {mes}» no pierde el mes con piezas de días distintos y que el aviso abre su
 * sección. Se queda en la sesión hasta abrir otro `plan=`.
 */
const TOP10_SECTIONS = [
    { key: 'zermat_top10_list', label: 'Top 10' },
    { key: 'zermat_top10_in', label: 'Entró al Top 10' },
    { key: 'zermat_top10_podium', label: 'Podio del Top 10' },
]
const top10Params = new URLSearchParams(location.search)
if (top10Params.get('top10') === '1') sessionStorage.setItem('cuentas:top10', '1')
else if (top10Params.has('plan')) sessionStorage.removeItem('cuentas:top10')
const CON_TOP10 = sessionStorage.getItem('cuentas:top10') === '1'
if (CON_TOP10) {
    const unity = PLANS.find(p => p.id === 'zermat-demo')?.accesses.find(access => access.permission_key === 'unity')
    if (unity) unity.custom_permissions = [...(unity.custom_permissions as Array<{ key: string, label: string }>), ...TOP10_SECTIONS]
}
/** Un día de este mes (`YYYY-MM-DD`): la API usa el día de `newsletter_date` para separar lugares de la misma persona */
const dayOfMonth = (day: number) => `${month(0).slice(0, 8)}${String(day).padStart(2, '0')}`
/** Los avisos de la campana con `top10=1`: los dos llevan a su sección */
const TOP10_AVISOS = [
    { navigateParam: 'zermat_top10_list', title: 'Así va el Top 10 de tu grupo', description: 'Ya está la lista de esta semana.', label: 'Top 10' },
    { navigateParam: 'zermat_top10_podium', title: 'Ana Valadez Ángeles subió al podio', description: 'Su pieza ya está lista para compartir.', label: 'Podio del Top 10' },
].map(({ navigateParam, title, description, label }) => ({
    id: `aviso-${navigateParam}`, created_at: iso(0), updated_at: iso(0), read_at: null,
    data: { title, description, navigateTo: '/news', navigateParam, navigateQueryParams: `title=${label}` },
}))

/** La lista de 10 de ejemplo: el 10.º lugar va hasta abajo, así que si la tarjeta la recorta se nota */
const listPiece = (title: string, hue: number, ratio: '9:16' | '1:1') => {
    const square = ratio === '1:1'
    const h = square ? 1080 : 1920
    const top = square ? 190 : 330
    const step = square ? 84 : 152
    const rows = Array.from({ length: 10 }, (_, i) => {
        const y = top + i * step
        const name = `${i + 1}. ${PEOPLE[i % PEOPLE.length].split(' ')[0]} ${String.fromCharCode(65 + i)}.`
        const amount = `$${(9800 - i * 640).toLocaleString('es-MX')}`
        return `<text x="110" y="${y}" font-family="Inter,Arial" font-size="${square ? 46 : 58}" font-weight="700" fill="#fff">${name}</text>`
            + `<text x="970" y="${y}" font-family="Inter,Arial" font-size="${square ? 42 : 52}" fill="rgba(255,255,255,.85)" text-anchor="end">${amount}</text>`
    }).join('')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 ${h}"><rect width="1080" height="${h}" fill="hsl(${hue},65%,32%)"/>`
        + `<text x="540" y="${square ? 100 : 180}" font-family="Inter,Arial" font-size="${square ? 54 : 64}" font-weight="800" fill="#fff" text-anchor="middle">${title}</text>${rows}`
        + `<text x="540" y="${h - 40}" font-family="Inter,Arial" font-size="28" fill="rgba(255,255,255,.6)" text-anchor="middle">PIEZA DE EJEMPLO · EL 10.º LUGAR VA JUSTO ARRIBA</text></svg>`
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

/** Pieza de ejemplo: un SVG con el nombre de la sección y de la persona, en la proporción del artefacto. */
const piece =(title: string, subtitle: string, hue: number, ratio: '4:5' | '1:1' | '9:16' = '4:5', avatar = false) => {
    const h = ratio === '4:5' ? 1350 : ratio === '1:1' ? 1080 : 1920
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},70%,45%)"/><stop offset="1" stop-color="hsl(${(hue + 60) % 360},75%,30%)"/></linearGradient></defs><rect width="1080" height="${h}" fill="url(#g)"/><circle cx="540" cy="${h * 0.36}" r="200" fill="rgba(255,255,255,.18)"/>${avatar ? `<clipPath id="c"><circle cx="540" cy="${h * 0.36}" r="200"/></clipPath><g clip-path="url(#c)" fill="rgba(255,255,255,.5)"><circle cx="540" cy="${h * 0.36 - 45}" r="80"/><ellipse cx="540" cy="${h * 0.36 + 175}" rx="155" ry="125"/></g>` : ''}<text x="540" y="${h * 0.64}" font-family="Inter,Arial" font-size="74" font-weight="800" fill="#fff" text-anchor="middle">${title}</text><text x="540" y="${h * 0.64 + 86}" font-family="Inter,Arial" font-size="44" fill="rgba(255,255,255,.85)" text-anchor="middle">${subtitle}</text><text x="540" y="${h - 60}" font-family="Inter,Arial" font-size="30" fill="rgba(255,255,255,.6)" text-anchor="middle">PIEZA DE EJEMPLO</text></svg>`
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

/** Quién no tiene foto (sale con el avatar): la 2.ª de cada sección; en sin-foto.html (…&sinfoto=1) la 1.ª, para verla al entrar */
const sinFoto = (index: number) => index === ((window as { __sinFoto?: boolean }).__sinFoto ? 0 : 1)

const file = (id: string, url: string, assetType: string | null = 'image') => ({ id, url, uri: `demo/${id}.svg`, name: `${id}.svg`, ext: 'svg', type: 'post', template_asset_type: assetType })

const hueOf = (text: string) => [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7)

const labelOf = (plan: DemoPlan, section: string) => {
    for (const access of plan.accesses) {
        const found = (access.custom_permissions as Array<{ key: string, label: string }>).find(item => item.key === section)
        if (found) return found.label
    }
    return section
}

/**
 * Tres escenas distintas según la sección, para que el feed se parezca a un día de verdad: cumpleaños
 * con varias piezas HOY (una sin foto), Círculo Rosa con dos versiones por consultora, y el resto
 * como lote del cierre de hace unos días, con alguna ya enviada.
 */
const postsFor = (plan: DemoPlan, section: string): unknown[] => {
    const label = labelOf(plan, section)
    const isCustomer = section === 'customer_birthdays'
    const hue = hueOf(section)
    const base = (index: number, name: string) => ({
        title: `${label} · ${name}`,
        type: isCustomer ? 'my_clients' : 'newsletter',
        is_regenerating: false,
        metadata: null,
        vendorable: { id: `${isCustomer ? 'customer' : 'person'}-${index}`, name, type: isCustomer ? 'customer' : 'sponsored' },
        newsletter_section: null,
        version_key: null, version_label: null, version_group: null,
    })

    /* El Top 10 de Zermat (`top10=1`): la lista sin persona, una por alcance; Entró y Podio con el día de la pieza
       distinto en cada una (el truco de la API), todas en vivo hoy */
    if (section === 'zermat_top10_list') {
        return (['grupo', 'red'] as const).map((alcance, index) => {
            const title = `Así va el Top 10 de ${alcance === 'grupo' ? 'mi grupo' : 'toda la red'}`
            return {
                ...base(index, ''),
                id: `post-${section}-${alcance}`,
                title,
                vendorable: null,
                newsletter_section: { sectionKey: section, name: label },
                group_key: `zermat-top10-lista-${alcance}`,
                group_label: alcance === 'grupo' ? 'Top 10 de mi grupo' : 'Top 10 de toda la red',
                created_at: iso(0),
                shared_at: null,
                files: [
                    file(`post-${section}-${alcance}`, listPiece(title, (hue + index * 50) % 360, '9:16')),
                    file(`post-${section}-${alcance}-sq`, listPiece(title, (hue + index * 50) % 360, '1:1'), 'image_square'),
                ],
                newsletter_date: dayOfMonth(index + 7),
                live_event_at: iso(0),
            }
        })
    }
    if (section === 'zermat_top10_in' || section === 'zermat_top10_podium') {
        const podium = section === 'zermat_top10_podium'
        return PEOPLE.slice(0, 3).map((name, index) => ({
            ...base(index, name),
            id: `post-${section}-${index}`,
            title: podium ? `${name} subió al ${index + 1}.º lugar` : `${name} entró al Top 10`,
            newsletter_section: { sectionKey: section, name: label },
            created_at: iso(0),
            shared_at: null,
            files: [file(`post-${section}-${index}`, piece(label, name, hue, '9:16', true))],
            newsletter_date: dayOfMonth(podium ? index + 1 : 1),
            live_event_at: iso(0),
        }))
    }

    if (section.includes('birthdays')) {
        return PEOPLE.slice(0, 4).map((name, index) => ({
            ...base(index, name),
            id: `post-${section}-${index}`,
            created_at: iso(index < 3 ? 0 : 2),
            shared_at: index === 2 ? iso(0) : null,
            has_photo: section.startsWith('zermat_') ? undefined : !sinFoto(index),
            files: [
                file(`post-${section}-${index}`, piece(label, name, hue, '4:5', sinFoto(index))),
                file(`post-${section}-${index}-sq`, piece(label, name, hue, '1:1', sinFoto(index)), 'image_square'),
                { ...file(`post-${section}-${index}-video`, '/src/dev/cuentas/demo-video.mp4', 'video'), name: 'demo-video.mp4', ext: 'mp4', uri: 'demo/demo-video.mp4' },
            ],
            newsletter_date: month(0),
            live_event_at: index < 3 ? iso(0) : iso(2),
        }))
    }

    /* Retos: la pieza de una ganadora y la del reto, publicadas hoy como en vivo (en la API las publica la entrega del estudio) */
    if (section === 'challenges') {
        return [
            { ...base(0, PEOPLE[0]), id: 'post-challenges-winner', title: `${PEOPLE[0]} ganó el reto «1,800 puntos antes de fin de mes»` },
            { ...base(5, 'Mariana Directora Demo'), id: 'post-challenges-reto', title: 'Reto de la unidad: 1,800 puntos antes de fin de mes' },
        ].map((post, index) => ({
            ...post,
            newsletter_section: { sectionKey: 'challenges', name: label },
            created_at: iso(0),
            shared_at: null,
            has_photo: true,
            files: [file(post.id, piece(index === 0 ? '¡Ganadora!' : 'Reto', index === 0 ? PEOPLE[0] : '1,800 puntos', hue, '9:16'))],
            newsletter_date: month(0),
            live_event_at: iso(0),
        }))
    }

    if (section === 'pink_circle') {
        return PEOPLE.slice(0, 2).flatMap((name, index) => (['a', 'b'] as const).map(version => ({
            ...base(index, name),
            id: `post-${section}-${index}-${version}`,
            created_at: iso(0),
            shared_at: null,
            has_photo: true,
            files: [file(`post-${section}-${index}-${version}`, piece(version === 'a' ? label : `${label} · producto`, name, (hue + (version === 'b' ? 40 : 0)) % 360))],
            newsletter_date: month(0),
            live_event_at: iso(0),
            version_key: version,
            version_label: version === 'a' ? 'Sólo el logro' : 'Con el producto',
            version_group: `pc-${index}`,
        })))
    }

    return PEOPLE.slice(0, 3).map((name, index) => ({
        ...base(index, name),
        id: `post-${section}-${index}`,
        created_at: iso(3),
        shared_at: index === 2 ? iso(1) : null,
        has_photo: !sinFoto(index),
        files: [file(`post-${section}-${index}`, piece(label, name, hue, '4:5', sinFoto(index)))],
        newsletter_date: month(1),
        live_event_at: null,
    }))
}

/**
 * Rehacer, de mentira: cada formato termina a su tiempo (la imagen en segundos; el video tarda más), como en la
 * API. Se apunta qué se pidió y cuándo —por pieza («Rehacer») o por persona (foto nueva: TODAS sus piezas)— y al
 * pedir la lista se calcula qué sigue rehaciéndose. `?video=120` alarga el video para verlo con calma.
 */
const REDO_SECONDS: Record<string, number> = { image: 4, image_square: 7, video: Number(new URLSearchParams(location.search).get('video')) || 40 }
const redoRequests = new Map<string, { at: number, formats: string[] }>()

type DemoPost = { id: string, has_photo?: boolean, vendorable?: { id: string, name: string } | null, files: Array<{ id: string, url: string, template_asset_type: string | null }> }

const withRedo = (raw: unknown): unknown => {
    const post = raw as DemoPost
    const requests = [redoRequests.get(post.id), post.vendorable ? redoRequests.get(post.vendorable.id) : undefined]
        .filter((request): request is { at: number, formats: string[] } => !!request)
    if (!requests.length) return raw

    const own = post.files.map(item => item.template_asset_type ?? 'image')
    const pending = new Set<string>()
    const done = new Set<string>()
    let wholePiece = false

    for (const request of requests) {
        const elapsed = (Date.now() - request.at) / 1000
        const formats = request.formats.filter(format => own.includes(format))
        formats.forEach(format => (elapsed < REDO_SECONDS[format] ? pending : done).add(format))
        /* Como la API: la marca de toda la pieza se apaga con el PRIMER formato que termina */
        if (formats.length && formats.every(format => elapsed < REDO_SECONDS[format])) wholePiece = true
    }

    return {
        ...post,
        has_photo: post.vendorable && redoRequests.has(post.vendorable.id) ? true : post.has_photo,
        is_regenerating: wholePiece,
        regenerating_formats: ['image', 'image_square', 'video'].filter(format => pending.has(format)),
        /* La imagen rehecha se ve distinta, para notar el momento en que cambia */
        files: post.files.map(item => {
            const format = item.template_asset_type ?? 'image'
            if (format === 'video' || !done.has(format) || pending.has(format)) return item
            return { ...item, url: piece('Rehecha con su foto', post.vendorable?.name ?? '', 150, format === 'image_square' ? '1:1' : '4:5') }
        }),
    }
}

const TOOL_LABELS: Record<string, string> = { stay_informed: 'Entérate Ya', learn: 'Publicación', explain: 'Historia', products: 'Productos', proposals: 'Propuestas', get_started: 'Inicia' }
/** Las de Zermat con su nombre (Invita), para que las piezas de ejemplo digan lo mismo que su Biblioteca */
const ZERMAT_TOOL_LABELS: Record<string, string> = { ...TOOL_LABELS, get_started: 'Invita' }
const toolsFor = (section: string, labels: Record<string, string> = TOOL_LABELS) => [0, 1, 2].map(index => ({
    id: `tool-${section}-${index}`,
    title: `${labels[section] ?? section} ${index + 1}`,
    description: 'Pieza de ejemplo de la biblioteca',
    section,
    created_at: iso(index),
    slug: `tool-${section}-${index}`,
    /* La primera es un carrusel de tres: así se prueba la barra por tramos del visor */
    files: (index === 0 ? [1, 2, 3] : [1]).map(n => file(
        `tool-${section}-${index}-${n}`,
        piece(labels[section] ?? section, index === 0 ? `Lámina ${n} de 3` : `Novedad ${index + 1}`, (hueOf(section + 'tool') + n * 25) % 360, section === 'learn' ? '4:5' : '9:16'),
        null,
    )),
}))

const page = <T,>(items: T[]) => ({ items, current_page: 1, last_page: 1, per_page: items.length || 15, total_items: items.length, next_cursor: null })

/*
 * Las conversaciones del Asistente de esta visita (opción A, 19-nov-2026: «seguir donde se quedó»). `?chat=hoy` o
 * `?chat=ayer` siembra una que se quedó con una pregunta sin contestar; lo que se manda en la visita se guarda aquí.
 */
interface DemoConversation { id: string, title: string, last_message_at: string, created_at: string, messages: Array<{ id: string, role: 'user' | 'assistant', text: string, created_at: string }> }
const CHAT_DEMO = new URLSearchParams(location.search).get('chat')
const demoConversations: DemoConversation[] = (() => {
    if (CHAT_DEMO !== 'hoy' && CHAT_DEMO !== 'ayer') return []
    const at = new Date(Date.now() - (CHAT_DEMO === 'ayer' ? 26 : 0.1) * 3600_000)
    const later = new Date(at.getTime() + 20_000).toISOString()
    return [{
        id: 'conv-seguir', title: '¿Qué activas no han pedido este mes?', last_message_at: later, created_at: at.toISOString(),
        messages: [
            { id: 'm-1', role: 'user', text: '¿Qué activas no han pedido este mes?', created_at: at.toISOString() },
            { id: 'm-2', role: 'assistant', text: 'Van 3 activas sin pedir: **Ana Valadez**, **Rosa Pérez** y **Lupita Soto**. ¿Le mando un recordatorio a alguna?', created_at: later },
        ],
    }]
})()

/**
 * Entrenamientos de ejemplo, agrupados por categoría como los agrupa la API
 * (`TrainingController`: `groupBy(category->slug)`). Los slugs salen de `util-data.json`, que es de
 * donde la pantalla saca el NOMBRE de cada grupo: uno inventado sale con el título vacío.
 */
const TRAINING_FILE_TYPES = ['training_pptx', 'training_pptx_to_pdf', 'training_pdf_reading'] as const

const training = (id: string, title: string, category: string, hue: number) => ({
    id,
    title,
    category,
    created_at: '2026-09-15T17:00:00.000000Z',
    updated_at: '2026-09-15T17:00:00.000000Z',
    files: [
        { id: `${id}-cover`, type: 'training_cover', url: piece(title, 'Entrenamiento', hue, '1:1'), uri: `demo/${id}-cover.svg`, name: `${id}.svg`, ext: 'svg' },
        /* Sin `url` a propósito: descargar va por `uri` → /files/download, que la API de mentira ya atiende */
        ...TRAINING_FILE_TYPES.map((type, i) => ({
            id: `${id}-${i}`, type, url: '', uri: `demo/${id}-${i}`, name: `${title}.${type === 'training_pptx' ? 'pptx' : 'pdf'}`, ext: type === 'training_pptx' ? 'pptx' : 'pdf',
        })),
    ],
})

const TRAININGS: Array<[string, ReturnType<typeof training>[]]> = [
    ['sales', [training('tr-1', 'Cierra la venta sin descuentos', 'sales', 265), training('tr-2', 'El guion de la cita de seguimiento', 'sales', 300)]],
    ['leadership', [training('tr-3', 'Tu junta de unidad en 30 minutos', 'leadership', 190)]],
    ['initiation', [training('tr-4', 'Cómo invitar sin sonar a venta', 'initiation', 330)]],
]

/* Presentación interactiva de prueba: la página local del Entérate Ya (se sirve aparte, puerto 8778) */
const TRAINING_WEB = { ...training('tr-web', 'Entérate Ya · Octubre 2026', 'sales', 120), web_url: 'http://localhost:8779/cierre_web_oct2026/index.html' }

const trainingsResponse = () => ({
    recently: { count: 2, items: [TRAINING_WEB, TRAININGS[0][1][0]] },
    groupByCategory: Object.fromEntries(TRAININGS),
    quota: { limit: 10, used: 2, remaining: 8 },
})

const RANK_NAMES: Record<string, string> = { director: 'Directora', executive_director: 'Directora Ejecutiva', national_director: 'Directora Nacional', elite_director: 'Directora Élite', user_consultant: 'Consultora' }

/* Se lee AL CARGAR: la app reescribe la URL a /dashboard y el parámetro se perdería. */
const TOPE = new URLSearchParams(location.search).get('tope') === '1'
const DOMICILIAR = new URLSearchParams(location.search).get('domiciliar') === '1' || sessionStorage.getItem('cuentas:domiciliar') === '1'
if (DOMICILIAR) sessionStorage.setItem('cuentas:domiciliar', '1')

const CON_DOS_CUENTAS = new URLSearchParams(location.search).get('cuentas') === '1'
    || sessionStorage.getItem('cuentas:dos') === '1'
if (CON_DOS_CUENTAS) sessionStorage.setItem('cuentas:dos', '1')

/**
 * Las dos cuentas de la misma persona. Cuál está ACTIVA se guarda en la pestaña porque cambiar de
 * cuenta recarga la página entera: sin esto, al volver siempre estarías en México y el cambio no se
 * podría comprobar de punta a punta, que es justo lo que no se ha probado nunca con cuentas reales.
 */
const CUENTAS = [
    { id: 'liga-mex', country: 'MEX', plan: 'Plan Nacional' },
    { id: 'liga-col', country: 'COL', plan: 'Plan Elite' },
] as const

const cuentaActiva = () => sessionStorage.getItem('cuentas:activa') ?? 'liga-mex'

/* `?sincobro=1` finge que la de Colombia es la 186234MX, que está en BILLING_EXCLUDED_ACCOUNTS */
const SIN_COBRO = new URLSearchParams(location.search).get('sincobro') === '1'

/* Subir de plan (PlanUpgradeService): lo que cuesta hoy según el plan. `?subir=no` = una que no puede sola (tarjeta
   domiciliada) para ver el «Escríbenos». Pagar regresa directo a la página como si Stripe ya hubiera cobrado. */
const SUBIR_NO = new URLSearchParams(location.search).get('subir') === 'no'
const cotizacion = (actual: DemoPlan, quiere: string | null) => {
    const destino = PLANS.find(p => PLAN_KEYS[p.id] === (quiere ?? 'elite'))
    const llave = PLAN_KEYS[actual.id]
    const pagado = Number(actual.price) || 0
    const mensual = Number(destino?.price) || 0
    const base = {
        available: false, reason: null as string | null, message: null as string | null, period: '2026-10', period_label: 'octubre 2026', whatsapp: '524610000000',
        currency: 'MXN', current: { key: llave, name: actual.name },
        plan: destino ? { id: destino.id, key: PLAN_KEYS[destino.id], name: destino.name, color: destino.color, price: mensual, features: destino.features } : null,
    }
    if (!destino || pagado >= mensual) return { ...base, reason: 'ya_lo_tiene', message: 'Tu plan ya incluye esto.' }
    if (SUBIR_NO) return { ...base, reason: 'automatica', message: 'Tu plan se cobra solo a tu tarjeta: escríbenos y te lo cambiamos hoy mismo.' }
    return { ...base, available: true, due_now: mensual - pagado, monthly: mensual, paid_this_month: pagado }
}

const numeroDe = (id: string, role: 'director' | 'consultant') => id === 'liga-col'
    ? (SIN_COBRO ? '186234MX' : role === 'consultant' ? 'DEMOCONSMX' : 'DEMOTIENDAMX')
    : (role === 'consultant' ? 'DEMOCONS' : 'DEMOTIENDA')

/* `plan_key` de cada plan en producción (planes.json no lo trae) */
const PLAN_KEYS: Record<string, string> = {
    'f3dd9821-9a5f-47d9-a672-b6eb2202c0cc': 'free', '27a1e667-05eb-48e5-a388-4815d11a42f5': 'standard',
    'fb85b91b-63d3-4227-9cff-0cfe3c9dcf8e': 'basic', '98bb65ac-86b2-450b-80a3-09a269f08ae1': 'executive',
    '4d1f7fb7-b26b-4fdd-817b-96fde7d4ef26': 'elite', 'dd84da0a-efa1-4566-ae9a-d95a1ded138f': 'national',
    'a2cab71b-ed42-4bc3-937e-65549f51938b': 'free_consultant',
    // Zermat (otra empresa, 18-nov-2026): plan de mentira con la forma del de producción
    'zermat-demo': 'zermat',
}

/**
 * `plan=plan-zermat`: lo que manda /me para una clienta de otra empresa. Desde el 19-nov-2026 trae su propio Asistente y
 * su Biblioteca; lo demás de Mary Kay, en falso.
 */
const ZERMAT_COMPANY = {
    company: 'zermat',
    company_features: Object.fromEntries(['strategy', 'portal', 'newsletter', 'indicators', 'challenges', 'library', 'trainings', 'events', 'design_requests', 'assistant', 'gift_invites', 'referrals', 'plan_upgrade', 'customers', 'directors', 'regenerate'].map(key => [key, key === 'assistant' || key === 'library'])),
    company_terms: { group: 'grupo', my_group: 'Mi grupo', member: 'persona de tu grupo', members: 'personas de tu grupo', leader: 'líder' },
    // Cómo se llama cada sección de su Biblioteca (17-dic-2026: «Inicia» es «Invita»). Las de Mary Kay no lo mandan aquí, así
    // se prueba también el respaldo de la web (una API anterior).
    company_tools_sections: {
        stay_informed: { name: 'Entérate Ya', short_name: 'Entérate Ya' },
        learn: { name: 'Publicación de Redes Sociales', short_name: 'Publicaciones' },
        explain: { name: 'Historia en Redes Sociales', short_name: 'Historias' },
        products: { name: 'Productos', short_name: 'Productos' },
        proposals: { name: 'Propuestas', short_name: 'Propuestas' },
        get_started: { name: 'Invita', short_name: 'Invita' },
    },
}
const isZermat = (plan: DemoPlan) => PLAN_KEYS[plan.id] === 'zermat'

/*
 * Contratar el Plan Standard con tarjeta (StandardSubscriptionService::quote, API 651f890). La Gratis Consultora puede
 * sola, con la oferta de lanzamiento (3 meses a $99, luego $139); `&standard=` la pone en cada caso que no puede.
 */
const STANDARD_ID = '27a1e667-05eb-48e5-a388-4815d11a42f5'

/*
 * Su Standard a tarjeta (StandardSubscriptionService::subscriptionInfo, API 7d133a5): `&tarjeta=si` lo trae vivo y
 * `&cancelada=1` ya cancelado (termina a fin de mes). Cancelar y reanudar lo cambian en la sesión del simulador.
 */
const enDias = (dias: number) => { const d = new Date(Date.now() + dias * 86400000); return { date: d.toISOString().slice(0, 10), label: `${d.getDate()} de ${['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][d.getMonth()]}` } }
const SUSCRIPCION_PARAMS = new URLSearchParams(location.search)
let standardSubscription: Record<string, unknown> | null = SUSCRIPCION_PARAMS.get('tarjeta') === 'si' || SUSCRIPCION_PARAMS.get('cancelada') === '1'
    ? (SUSCRIPCION_PARAMS.get('cancelada') === '1'
        ? { status: 'active', canceled: true, ends_at: enDias(20).date, ends_at_label: enDias(20).label, next_charge_date: null, next_charge_label: null, card: { brand: 'visa', last4: '4242' } }
        : { status: 'active', canceled: false, ends_at: null, ends_at_label: null, next_charge_date: enDias(20).date, next_charge_label: enDias(20).label, card: { brand: 'visa', last4: '4242' } })
    : null

/*
 * Pagar sin tarjeta, en OXXO o por transferencia SPEI (API feat/standard-oxxo-spei, SIN SUBIR): `&sintarjeta=1` lo
 * enciende (en /plan-standard y en Pagos), `&sincorreo=1` deja OXXO sin correo, `&ficha=oxxo|transfer` trae una ficha
 * abierta y `&clabe=1` su CLABE propia. «Ya pagué»: la transferencia queda a la primera; OXXO, a la segunda (la
 * primera dice «todavía no nos llega», como el día hábil siguiente).
 */
const CASH_PARAMS = new URLSearchParams(location.search)
// El lanzamiento (`?registro=lanzamiento`) los enciende junto con el Standard a $139 (`plans:standard-launch --oxxo --spei`)
const SIN_TARJETA = CASH_PARAMS.get('sintarjeta') === '1' || ['lanzamiento', 'buenfin'].includes(CASH_PARAMS.get('registro') ?? '')
const SIN_CORREO = CASH_PARAMS.get('sincorreo') === '1'
const FICHA = (['oxxo', 'transfer'] as const).find(m => m === CASH_PARAMS.get('ficha')) ?? null
const DEMO_CLABE = { clabe: '646180157000000004', bank: 'STP' }
let clabeDemo: typeof DEMO_CLABE | null = CASH_PARAMS.get('clabe') === '1' ? DEMO_CLABE : null
type DemoCash = Record<string, unknown> & { id: string, purpose: 'standard' | 'dues', method: 'oxxo' | 'transfer', status: string, amount: number, periods: Array<{ period: string, amount: number }>, checks: number }
let cashSeq = 0
const newCash = (purpose: DemoCash['purpose'], method: DemoCash['method'], periods: DemoCash['periods']): DemoCash => {
    const amount = periods.reduce((sum, item) => sum + item.amount, 0)
    const vence = enDias(3)
    const url = method === 'oxxo' ? 'https://docs.stripe.com/payments/oxxo' : 'https://docs.stripe.com/payments/bank-transfers'
    return {
        id: `cash-demo-${++cashSeq}`, purpose, method, status: 'awaiting', amount, currency: 'MXN', periods,
        created_at: new Date().toISOString(), paid_at: null, url, checks: 0,
        oxxo: method === 'oxxo' ? { number: '93000262316823112345', voucher_url: url, expires_at: `${vence.date}T05:59:00Z`, expires_label: vence.label } : null,
        transfer: method === 'transfer' ? { clabe: DEMO_CLABE.clabe, bank: DEMO_CLABE.bank, reference: '4821937', amount_remaining: amount, instructions_url: url } : null,
    }
}
// La ficha para contratar el Standard y la de sus meses (undefined = todavía no se arma la de `&ficha=`)
let standardCash: DemoCash | null | undefined
let duesCash: DemoCash | null | undefined
const cashPaidPeriods = new Set<string>()
const cashPublic = (cash: DemoCash | null | undefined) => {
    if (!cash) return null
    const rest: Record<string, unknown> = { ...cash }
    delete rest.checks
    return rest
}
const awaitingCash = (cash: DemoCash | null | undefined) => cash?.status === 'awaiting' ? cashPublic(cash) : null
const cashError = (message: string) => new Response(JSON.stringify({ success: false, data: null, message }), { status: 422, headers: { 'Content-Type': 'application/json' } })

/*
 * El registro (sin sesión): `?registro=lanzamiento` es el Standard ya lanzado (sin prueba, $139 con la oferta de 3 meses
 * a $99: al crear la cuenta entra a la Gratis Consultora y va a contratarlo) y `?registro=prueba` el de antes (un mes
 * gratis a $99). Los planes de Directora traen su mes gratis. Nada se guarda: al recargar, vuelve a empezar.
 * `?registro=buenfin` es el Buen Fin (5 al 17-nov-2026, SignupPromotionService de la API): Elite y Área 6 meses a $659 sin
 * prueba y con su permanencia de 6 meses (`commitment`: el último paso pide aceptar los términos), y el Standard 6 meses a
 * $99, sin permanencia; las ofertas llevan `label: 'Buen Fin'`. Lo que manda el alta queda en sessionStorage
 * (`cuentas:alta`) para revisarlo.
 */
const BUEN_FIN_COMMITMENT = { months: 6, terms_url: 'https://eyplease.com.mx/terminos-buen-fin/', terms_version: 'buen-fin-2026-v1' }
const REGISTRO = (['lanzamiento', 'prueba', 'regalo', 'buenfin'] as const).find(m => m === new URLSearchParams(location.search).get('registro')) ?? null
const BUEN_FIN = REGISTRO === 'buenfin'
const FREE_CONSULTANT_ID = 'a2cab71b-ed42-4bc3-937e-65549f51938b'
const STANDARD_FEATURES_LANZAMIENTO = [
    'Tu estrategia del mes: qué ofrecer y a qué precio', 'Tu inventario y tus ventas, desde tus órdenes',
    'Piezas con tu logo para tus clientas', 'Mis clientas y a quién volver a ofrecerle', 'Biblioteca',
]
const recommendedPlan = (key: string, preferTrial = false) => {
    const found = PLANS.find(p => PLAN_KEYS[p.id] === key)
    if (!found) return null
    const base = { ...found, plan_key: key, trial_days: 30, offer: null as { months: number, amount: number, label?: string, commitment?: typeof BUEN_FIN_COMMITMENT } | null }
    if (BUEN_FIN && (key === 'elite' || key === 'national')) {
        const promo = { months: 6, amount: 659, label: 'Buen Fin', commitment: BUEN_FIN_COMMITMENT }
        // Como la API: con `?prefer_trial=1` se queda con su mes gratis y la promoción va en `declined_offer`
        return preferTrial ? { ...base, declined_offer: promo } : { ...base, trial_days: 0, offer: promo }
    }
    if (key !== 'standard' || (REGISTRO !== 'lanzamiento' && !BUEN_FIN)) return base
    const offer = BUEN_FIN ? { months: 6, amount: 99, label: 'Buen Fin' } : { months: 3, amount: 99 }
    // Como la API desde el 9-nov-2026 (`finance.standard.signup_trial_days`): la consultora entra con su mes gratis y
    // `after_trial_offer` dice lo que paga si se queda. En el lanzamiento, como antes: la oferta, pagando al terminar.
    if (BUEN_FIN) return { ...base, price: 139, trial_days: 30, after_trial_offer: offer, features: STANDARD_FEATURES_LANZAMIENTO }
    return { ...base, price: 139, trial_days: 0, offer, features: STANDARD_FEATURES_LANZAMIENTO }
}

const standardQuote = (actual: DemoPlan, role: 'director' | 'consultant') => {
    if (standardCash === undefined) standardCash = FICHA && role === 'consultant' && actual.free ? newCash('standard', FICHA, [{ period: periodOf(0), amount: 99 }]) : null
    const destino = PLANS.find(p => p.id === STANDARD_ID)
    const caso = sessionStorage.getItem('cuentas:standard') ?? ''
    const base = {
        available: false, reason: null as string | null, message: null as string | null, whatsapp: '524610000000', currency: 'MXN',
        current: { key: PLAN_KEYS[actual.id], name: actual.name },
        plan: destino ? { key: 'standard', name: destino.name, color: destino.color, features: destino.features } : null,
        subscription: role === 'consultant' ? standardSubscription : null,
        cash_pending: role === 'consultant' ? awaitingCash(standardCash) : null,
    }
    const no = (reason: string, message: string) => ({ ...base, reason, message })
    if (role !== 'consultant') return no('plan', 'El Plan Standard es para consultoras.')
    if (standardSubscription && !standardSubscription.canceled) return no('automatica', 'Tu Plan Standard se cobra solo a tu tarjeta.')
    if (standardSubscription) return no('ya_lo_tiene', 'Ya tienes el Plan Standard.')
    if (caso === 'apagado') return no('apagado', 'Muy pronto podrás contratarlo desde aquí. Escríbenos y te lo activamos.')
    if (caso === 'contacto') return no('contacto', 'Escríbenos y te activamos tu Plan Standard.')
    if (caso === 'automatica') return no('automatica', 'Tu plan ya se cobra solo a tu tarjeta.')
    if (caso === 'prueba') return no('prueba', 'Tienes el Plan Standard de prueba hasta el 4 de noviembre. Desde ese día lo contratas aquí.')
    if (actual.id === STANDARD_ID) return no('ya_lo_tiene', 'Ya tienes el Plan Standard.')
    if (!actual.free) return no('plan', 'Tu plan ya incluye esto.')
    const offer = caso === 'sin-oferta' ? null : BUEN_FIN ? { months: 6, amount: 99, label: 'Buen Fin' } : { months: 3, amount: 99 }
    const methods = SIN_TARJETA ? { card: true, oxxo: true, transfer: true, oxxo_needs_email: SIN_CORREO } : { card: true, oxxo: false, transfer: false, oxxo_needs_email: false }
    return { ...base, available: true, monthly: 139, due_now: offer?.amount ?? 139, offer, methods }
}

const userFor = (plan: DemoPlan, role: 'director' | 'consultant', rank?: string | null) => ({
    id: 'demo-person', user_id: 'demo-user', email: 'demo@ejemplo.com',
    name: role === 'consultant' ? 'Carla Consultora Demo' : 'Mariana Directora Demo',
    profile_picture: null, country: CON_DOS_CUENTAS ? (CUENTAS.find(c => c.id === cuentaActiva())?.country ?? 'MEX') : 'MEX',
    phone: '4610000000', account: numeroDe(CON_DOS_CUENTAS ? cuentaActiva() : 'liga-mex', role), gender: 'female',
    user_role: { name: 'Cliente', slug: 'client' },
    client_role: rank ? { name: RANK_NAMES[rank] ?? rank, slug: rank } : role === 'consultant' ? { name: 'Consultora', slug: 'user_consultant' } : { name: 'Directora', slug: 'director' },
    on_biometric_auth: false, on_notifications: true, logotype: null,
    plan: { id: plan.id, name: plan.name, plan_key: PLAN_KEYS[plan.id], features: plan.features, price: plan.price, color: plan.color, trial_days: 0, audience: role === 'consultant' ? 'clients' : 'unit', accesses: plan.accesses },
    canva_connected: false, template_id: null, unread_notifications_count: 2, trial_ends_at: null, on_trial: false,
    // Dos cuentas de la MISMA persona, para poder ver el selector de países. Con `?cuentas=1`.
    accounts: CON_DOS_CUENTAS
        ? CUENTAS.map(c => ({ id: c.id, account: numeroDe(c.id, role), country: c.country, name: 'Mariana Directora Demo', plan: c.plan, active: true, current: c.id === cuentaActiva() }))
        : [],
    ...(isZermat(plan) ? { ...ZERMAT_COMPANY, account: 'ZM-DEMO', name: 'Vianey Líder Demo', client_role: { name: 'Rubí', slug: 'zermat_rubi' } } : {}),
})

const NO_ENFORCEMENT = { days_overdue: 0, show_reminder_popup: false, show_home_banner: false, show_global_banner: false, restricted_features: [], days_until_block: null, block_date: null, account_blocked: false, paused_reason: null }
const periodOf = (back = 0) => month(back).slice(0, 7)
const dayOfThisMonth = (day: number, monthsAhead = 0) => { const d = new Date(now.getFullYear(), now.getMonth() + monthsAhead, day); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

/**
 * Cobro de ejemplo, manual y con el mes en curso por pagar (`&cobro=aldia` lo deja al corriente y
 * `&cobro=atrasado` con dos meses vencidos): así se ven el botón de comprobante y los tres estados.
 */
const billingFor = (plan: DemoPlan, scenario: string) => {
    const price = Number(plan.price) || 0
    const owed = (scenario === 'aldia' || !price ? [] : scenario === 'atrasado' ? [periodOf(1), periodOf(0)] : [periodOf(0)]).filter(period => !cashPaidPeriods.has(period))
    const overdue = scenario === 'atrasado'
    if (duesCash === undefined) duesCash = FICHA && SIN_TARJETA && owed.length ? newCash('dues', FICHA, owed.map(period => ({ period, amount: price }))) : null
    const cash = SIN_TARJETA && price
        ? { available: true, methods: { oxxo: true, transfer: true }, oxxo_needs_email: SIN_CORREO, clabe: clabeDemo, pending: awaitingCash(duesCash) }
        : undefined
    return {
        billing_type: 'manual', plan: { name: plan.name, price }, next_amount: price, currency: 'MXN',
        next_charge_date: dayOfThisMonth(5, 1), payment_day: 5, balance: price * owed.length,
        oldest_unpaid_period: owed[0] ?? null, unpaid_periods: owed.length,
        payment_method: { type: 'manual', accounts: [{ bank: 'Banco de ejemplo', beneficiary: 'Beneficiario de ejemplo', number: '000000000000000000', numberType: 'CLABE' }], instructions: 'Pon tu número de cuenta Mary Kay en el concepto.', card_checkout: { enabled: false }, ...(cash ? { cash } : {}) },
        current_payment: owed.length ? {
            period: owed[owed.length - 1], status: overdue ? 'overdue' : 'pending', amount: price, remaining: price, currency: 'MXN',
            due_date: overdue ? dayOfThisMonth(5, -1) : dayOfThisMonth(25), is_due: true, is_overdue: overdue, has_receipt: false, can_upload_receipt: true,
            enforcement: { ...NO_ENFORCEMENT, days_overdue: overdue ? 14 : 0, show_home_banner: overdue },
        } : null,
        debt: { total: price * owed.length, currency: 'MXN', periods: owed.map(period => ({ period, remaining: price, status: overdue ? 'overdue' : 'pending' })) },
        payment_years: price ? [now.getFullYear()] : [],
        /* Domiciliar la tarjeta: como en producción, APAGADO salvo `&domiciliar=1` (el interruptor de
           Finanzas). Aplica al corriente, o en cuanto sube el comprobante del mes (ya cuenta como cubierto). */
        card_automation: DOMICILIAR && price && (scenario === 'aldia' || sessionStorage.getItem('cuentas:comprobante') === '1')
            ? { available: true, first_charge_date: dayOfThisMonth(5, 1), amount: price, currency: 'MXN' }
            : { available: false, first_charge_date: null, amount: null, currency: 'MXN' },
    }
}

const paymentsFor = (plan: DemoPlan, scenario: string) => {
    const price = Number(plan.price) || 0
    if (!price) return []
    const owed = scenario === 'aldia' ? 0 : scenario === 'atrasado' ? 2 : 1
    return [0, 1, 2, 3, 4].map(back => {
        const pending = back < owed && !cashPaidPeriods.has(periodOf(back))
        return {
            id: `pay-${back}`, period: periodOf(back), amount: price, paid: pending ? 0 : price, remaining: pending ? price : 0, currency: 'MXN',
            status: pending ? (scenario === 'atrasado' ? 'overdue' : 'pending') : 'paid', method: pending ? null : 'transfer',
            paid_at: pending ? null : iso(back * 30 - 12), reference_number: pending ? null : `REF${4821 + back}`,
            receipt_uploaded_at: pending ? null : iso(back * 30 - 12), has_receipt: !pending, receipt_url: null, can_upload_receipt: pending,
        }
    })
}


const FILE_PATH = '/files/download'

/** Guardados de ejemplo: viven en memoria y se pierden al recargar */
let savedStore: Array<Record<string, unknown>> = []

const person = (index: number) => ({ id: `person-${index}`, name: PEOPLE[index].toUpperCase(), account: `00${index}4${index}1`, photo: null })

/** Apodos que la Directora les puso (sólo su seguimiento): Andrea Gorgonio es «Andy»; el PUT /sponsored/{id} los cambia */
const nicknames: Record<string, string | null> = { 'person-2': 'Andy' }
/** Lo demás que se edita (nombre completo y sexo): se queda mientras no se recargue la página */
const personEdits: Record<string, { name?: string, gender?: string }> = {}
/** Como la API: el apodo sale en las filas de un reto */
const withNickname = <T extends { id: string },>(row: T) => ({ ...row, nickname: nicknames[row.id] ?? null })
/** GET /unit/people: el directorio de la unidad, con lo que la web lee de ahí (sexo y apodo) */
const unitPeople = () => ({
    month: monthKey(), loaded: { sales: true, status: true, hearts: true },
    summary: { unit_total: PEOPLE.length, with_app: 0, active: null, ordered: null, with_hearts: null, no_photo: 0 },
    people: PEOPLE.map((name, index) => ({
        ...withNickname({ id: `person-${index}` }), sponsorship_id: `sp-${index}`, name: personEdits[`person-${index}`]?.name ?? name,
        account: `00${index}4${index}1`, country: 'MX', rank: 'Consultora', gender: personEdits[`person-${index}`]?.gender ?? 'female', phone: null,
        photo: { url: null, has_photo: false }, display_in_reports: true, mk_status: null, is_active: null, points: null, ordered: null,
        last_order_date: null, hearts: null, pink_circle_months: null, app: null,
    })),
})
/** GET /sponsored (Galería): su unidad, con su apodo; las Directoras del Área no se simulan */
/* Galería (hoy «Todas» en Mi unidad y «Fotos de tus Directoras»): unas con foto y otras sin, ocultar en reportes y
   quitar de la lista. La «foto» de ejemplo es un retrato dibujado (las demos no traen fotos de personas reales). */
const personPhotos: Record<string, string> = {}
const hiddenInReports = new Set<string>()
const removedPeople = new Set<string>()
const DEMO_DIRECTORS = ['Patricia Lozano Garza', 'Claudia Ríos Mendoza', 'Verónica Salas Ortiz', 'Irma Castañeda Luna', 'Leticia Moreno Paz']
const portrait = (name: string, hue: number) => {
    const ini = name.split(/\s+/).slice(0, 2).map(word => word[0]).join('')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},70%,78%)"/><stop offset="1" stop-color="hsl(${hue + 30},60%,52%)"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/><circle cx="60" cy="48" r="22" fill="rgba(255,255,255,.75)"/><path d="M18 120c4-26 22-40 42-40s38 14 42 40z" fill="rgba(255,255,255,.75)"/><text x="60" y="56" font-family="Arial" font-weight="700" font-size="18" text-anchor="middle" fill="hsl(${hue},45%,35%)">${ini}</text></svg>`
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
const photoFor = (id: string, name: string, index: number) => {
    const url = personPhotos[id] ?? (index % 3 === 1 ? null : portrait(name, (index * 47) % 360))
    // `uri` también, como en producción: sin él la tarjeta enseña «Cargar foto» aunque haya foto
    return url ? { url, uri: `demo/retrato-${id}.svg` } : null
}
const galleryPage = (q: URLSearchParams) => {
    const search = (q.get('search') ?? '').trim().toLocaleLowerCase('es-MX')
    const letter = (q.get('letter') ?? '').toLocaleLowerCase('es-MX')
    const directors = q.get('vendorRole') === 'directors'
    const base = directors
        ? DEMO_DIRECTORS.map((name, index) => ({ id: `director-${index}`, name: name.toUpperCase(), account: `D${index}7${index}20`, rank: 'Directora', nickname: null }))
        : PEOPLE.map((name, index) => ({ ...withNickname({ id: `person-${index}` }), name: (personEdits[`person-${index}`]?.name ?? name).toUpperCase(), account: `00${index}4${index}1`, rank: 'Consultora' }))
    const items = base.map((item, index) => ({
        ...item, country: 'MX', gender: personEdits[item.id]?.gender ?? 'female', photo: photoFor(item.id, item.name, index),
        display_in_reports: !hiddenInReports.has(item.id), created_at: iso(200), updated_at: iso(1),
    })).filter(item => !removedPeople.has(item.id) && (!search || `${item.name} ${item.account}`.toLocaleLowerCase('es-MX').includes(search)) && (!letter || item.name.toLocaleLowerCase('es-MX').startsWith(letter)))
    return page(items)
}
const monthKey = () => month(0).slice(0, 7)
const monthEnd = () => { const d = new Date(now.getFullYear(), now.getMonth() + 1, 0); return `${monthKey()}-${String(d.getDate()).padStart(2, '0')}` }

/** "2026-11-28" + 6 → "2026-12-04" */
const shiftDay = (date: string, days: number) => {
    const [y, m, d] = date.split('-').map(Number)
    return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}
const todayKey = () => `${monthKey()}-${String(now.getDate()).padStart(2, '0')}`
/** El lunes de esta semana: el reto de una semana de ejemplo va de lunes a domingo */
const thisMonday = () => shiftDay(todayKey(), -((now.getDay() + 6) % 7))
const MONTH_NAMES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const rangeText = (from: string, to: string) => {
    const [, fm, fd] = from.split('-').map(Number)
    const [, tm, td] = to.split('-').map(Number)
    return fm === tm ? `del ${fd} al ${td} de ${MONTH_NAMES[tm - 1]}` : `del ${fd} de ${MONTH_NAMES[fm - 1]} al ${td} de ${MONTH_NAMES[tm - 1]}`
}

/** Retos de ejemplo: uno suyo (cobertura) y uno puesto a la unidad, con su tabla por persona. */
const challengeStore = {
    personal: [{
        id: 'ch-coverage', scope: 'personal', type: 'coverage', title: 'Llega a Constante: 25% de tu unidad', description: 'Que 13 de tus 52 consultoras reciban algo tuyo este mes.',
        target: 25, prize: null, period: monthKey(), ends_on: monthEnd(), is_open: true, awards_count: 0,
        progress: { current: 13, goal: 25, measure: 'percent', done: false, detail: '7 de 52 consultoras', data_missing: false },
    }] as Array<Record<string, unknown>>,
    unit: [{
        id: 'ch-points', scope: 'unit', type: 'unit_points', title: '1,800 puntos antes de fin de mes', description: null,
        target: 1800, prize: 'Set de brochas + reconocimiento en el boletín', period: monthKey(), ends_on: monthEnd(), is_open: true, awards_count: 0,
        piece: { service_id: 'req-demo', status: 'ready-for-review', status_name: 'Lista para revisión', url: piece('Reto', '1,800 puntos', 260, '9:16'), uri: 'demo/reto.svg', ext: 'svg' }, celebrated_count: 2,
        progress: { current: 2, goal: 52, measure: 'people', done: false, detail: null, data_missing: false },
    }, {
        /* De una semana (lunes a domingo): cuenta sólo lo que pidan esos 7 días, con la foto diaria de ventas */
        id: 'ch-week', scope: 'unit', type: 'unit_points', title: `Llegar a 600 puntos ${rangeText(thisMonday(), shiftDay(thisMonday(), 6))}`, description: null,
        target: 600, prize: 'Labial a elegir', period: thisMonday().slice(0, 7), starts_on: thisMonday(), own_start: true, is_upcoming: false,
        ends_on: shiftDay(thisMonday(), 6), is_open: true, awards_count: 0, celebrated_count: 1,
        progress: { current: 3, goal: 52, measure: 'people', done: false, detail: null, data_missing: false },
    }, {
        /* Reactivación: las inactivas (T1 a T7) que vuelven a pedir; cada una que regresa es ganadora */
        id: 'ch-react', scope: 'unit', type: 'unit_reactivation', title: 'Pon tu negocio en acción', description: 'Especial para consultoras T1 a T7: regresa a pedir y agrega tu kit especial por $139.',
        target: 1, prize: 'Kit especial por $139', period: monthKey(), ends_on: monthEnd(), is_open: true, awards_count: 0, celebrated_count: 0,
        progress: { current: 2, goal: 69, measure: 'people', done: false, detail: '2 de 69 inactivas ya regresaron', data_missing: false },
    }, {
        /* Puesto para el mes siguiente (así lo deja el Asistente con month=next): se ve como «Próximo» */
        id: 'ch-next', scope: 'unit', type: 'unit_hearts', title: 'Ganar 2 corazones este mes', description: null,
        target: 2, prize: 'Desayuno con la Directora', period: month(-1).slice(0, 7), starts_on: month(-1), is_upcoming: true,
        ends_on: dayOfThisMonth(new Date(now.getFullYear(), now.getMonth() + 2, 0).getDate(), 1), is_open: true, awards_count: 0,
        progress: { current: 0, goal: 2, measure: 'people', done: false, detail: null, data_missing: false },
    }] as Array<Record<string, unknown>>,
}
const challengeRows = [2450, 1910, 1320, 880, 410].map((current, index) => ({
    ...person(index), current, goal: 1800, done: current >= 1800, awarded: false,
    /* Su pieza de ganadora: la primera ya entregada, la segunda todavía en el estudio */
    ...(index === 0 ? { piece: { service_id: 'req-win-0', status: 'ready-for-review', status_name: 'Lista para revisión', url: piece('¡Ganadora!', PEOPLE[0], 300, '9:16'), uri: 'demo/ganadora.svg', ext: 'svg' } } : {}),
    ...(index === 1 ? { piece: { service_id: 'req-win-1', status: 'in-progress', status_name: 'En proceso', url: null, uri: null, ext: null } } : {}),
}))
const suggestions = [
    { type: 'section_share', title: 'Comparte todo Círculo Rosa esta semana', description: 'Es la sección que nunca has enviado y hoy tiene piezas en vivo.\nSon 3 piezas: con mandarlas llegas a 3 consultoras más.', target: 3, params: { section: 'pink_circle' }, people: [] },
    { type: 'leaders_five', title: 'Reto de las 5', description: 'Dos de tus líderes están a una activa de tener 5 en su grupo.', target: 5, params: null, people: [0, 1].map(index => ({ ...person(index), actives: 4 })) },
]

/** Lo que se pidió y a qué se contestó: `window.__cuentas.calls` dice qué no estaba previsto. */
export const calls: Array<{ method: string, path: string, mocked: boolean }> = []

const LENTO = Number(new URLSearchParams(location.search).get('lento') ?? 0) || 0

/* Las directoras adoptivas del boletín nacional: en sessionStorage, como si la API las guardara (la foto, como data:) */
type AdoptivaDemo = { id: string, nombre: string, foto: string | null, datos: Record<string, unknown> }
const ADOPTIVAS = 'cuentas:adoptivas'
const leerAdoptivas = (): Record<string, AdoptivaDemo[]> => { try { return JSON.parse(sessionStorage.getItem(ADOPTIVAS) || '{}') } catch { return {} } }
const clave = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
const ajustesAdoptivas = (mes: string) => {
    const todo = leerAdoptivas()
    const adoptivas = todo[mes] || []
    const ya = new Set(adoptivas.map(a => clave(a.nombre)))
    const [y, m] = mes.split('-').map(Number)
    const desde = `${new Date(y, m - 4, 1).getFullYear()}-${String(new Date(y, m - 4, 1).getMonth() + 1).padStart(2, '0')}`
    const vistas = new Set<string>()
    const anteriores = Object.keys(todo).filter(k => k < mes && k >= desde).sort().reverse()
        .flatMap(k => todo[k].map(a => ({ ...a, mes: k })))
        .filter(a => !ya.has(clave(a.nombre)) && !vistas.has(clave(a.nombre)) && !!vistas.add(clave(a.nombre)))
    return { adoptivas, anteriores, maxAdoptivas: 10 }
}
const comoDataUrl = (b: Blob) => new Promise<string>(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(b) })

let intouchSaved = false
// Se lee al cargar: con `&ir=` la página cambia de dirección y el parámetro se pierde
const INTOUCH = new URLSearchParams(location.search).get('intouch')
const respond = (data: unknown, status = 200) => new Response(JSON.stringify({ success: status < 400, data, message: status < 400 ? 'OK' : 'Sin permiso (simulado)' }), { status, headers: { 'Content-Type': 'application/json' } })

/** Los términos como los manda la API en /me; `…&terminos=0` los deja sin aceptar hasta tocar «Acepto». */
const termsFor = () => ({
    version: 'v1',
    url: 'https://eyplease.com.mx/terminos/',
    privacy_url: 'https://eyplease.com.mx/politicas-privacidad/',
    accepted: sessionStorage.getItem('cuentas:terminos') !== '0',
})

export const installMockApi = (plan: DemoPlan, role: 'director' | 'consultant', rank?: string | null) => {
    const base = import.meta.env.VITE_API_URL as string
    const realFetch = window.fetch.bind(window)
    const owned = new Set<string>(plan.accesses.map(access => access.permission_key))
    const ownedSections = new Set<string>(plan.accesses.flatMap(access => (access.custom_permissions as Array<{ key: string }>).map(item => item.key)))

    // el plan puede cambiar a media sesión: al «pagar» la subida de plan
    let actual = plan
    // Con `?registro=` no hay sesión hasta crear la cuenta en el registro
    let registrada = !REGISTRO
    // «Invitar con regalo» (regalo-demo.ts): las invitaciones de la Directora y el mes que se activa la consultora
    const invitationsDemo = role === 'director' ? createUnitInvitationsDemo() : null
    let giftTrial: string | null = null
    const notFound = (message: string, status = 404) => new Response(JSON.stringify({ success: false, data: null, message }), { status, headers: { 'Content-Type': 'application/json' } })

    // Mis Clientas de la consultora (las de «+ Otra» guardadas se suman) y «Tu estrategia» con su inventario y ventas
    const customers = role !== 'consultant' ? [] : PEOPLE.slice(0, 4).map((name, index) => ({
        id: `customer-${index}`, name, gender: 'female', photo: null, dob: null,
        created_at: new Date(Date.now() - (120 - index * 20) * 86400000).toISOString(), updated_at: new Date().toISOString(),
    }))
    const strategyDemo = createStrategyDemo({
        customerName: id => customers.find(customer => customer.id === id)?.name ?? null,
        onCustomerSaved: name => {
            const id = `customer-${customers.length}`
            customers.push({ id, name, gender: 'female', photo: null, dob: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
            return id
        },
    })

    window.fetch = async (input, init) => {
        const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
        if (!raw.startsWith(base)) return realFetch(input, init)

        const url = new URL(raw)
        const path = url.pathname.replace(new URL(base).pathname.replace(/\/$/, ''), '') || '/'
        const method = (init?.method ?? 'GET').toUpperCase()
        const q = url.searchParams
        let known = true
        let response: Response

        const scenario = sessionStorage.getItem('cuentas:cobro') ?? 'toca'
        // Cuenta de soporte «ver como» (`&vercomo=1`): toda acción, 403 como ReadOnlyWhenViewingAs (salvo las suyas)
        const verComo = sessionStorage.getItem('cuentas:vercomo') === '1'
        const verComoBloquea = verComo && method !== 'GET' && !['/logout', '/users/devices', '/users/change-password'].includes(path)

        const strategyReply = strategyDemo(method, path, q, typeof init?.body === 'string' && init.body ? JSON.parse(init.body) : {})
        const slide = path.match(/^\/consultant\/strategy\/images\/([0-9a-z_]+)$/)

        // «Tu estrategia» no viene en los planes gratis: 403 con el código que la web convierte en candado (EnsureStrategyPlan)
        const strategyRoute = path === '/consultant/strategy' || path.startsWith('/consultant/strategy/') || path.startsWith('/consultant/inventory') || path.startsWith('/consultant/sales')
        if (verComoBloquea) {
            response = new Response(JSON.stringify({ success: false, message: 'Esta cuenta es sólo para mirar la cuenta de Mariana Directora Demo: no puede hacer cambios ni acciones por ella.', errors: { code: 'VIEW_AS_READ_ONLY' } }), { status: 403, headers: { 'Content-Type': 'application/json' } })
        }
        else if (strategyRoute && (PLAN_KEYS[actual.id] ?? '').startsWith('free')) {
            response = new Response(JSON.stringify({ success: false, message: 'PLAN_REQUIRED_STRATEGY', errors: [] }), { status: 403, headers: { 'Content-Type': 'application/json' } })
        }
        // La liga del boletín interactivo (sin sesión): `demoliga0000000001` abre el boletín de ejemplo; otra, «ya no abre»
        else if (/^\/boletin-publico\/[^/]+$/.test(path) && method === 'GET') {
            response = path.endsWith('/demoliga0000000001') ? respond({ ...boletinDinamicoDemo(), piel: 'p10', year_month: month(1).slice(0, 7) }) : respond(null, 404)
        }
        // «Invitar con regalo»: la página del regalo (sin sesión) y activarlo con su cuenta
        else if (/^\/gifts\/[^/]+$/.test(path) && method === 'GET') {
            const view = giftView(path.split('/')[2], { loggedIn: registrada, claimed: !!giftTrial && !REGISTRO, registered: !!giftTrial && !!REGISTRO })
            response = view ? respond(view) : notFound('Esta liga de regalo no existe. Pídele a tu Directora que te la mande otra vez.')
        }
        else if (/^\/gifts\/[^/]+\/open$/.test(path)) response = respond({ opened: true })
        else if (/^\/gifts\/[^/]+\/claim$/.test(path)) {
            if (!registrada) response = notFound('Unauthenticated.', 401)
            else {
                actual = PLANS.find(p => p.id === STANDARD_ID) ?? actual
                giftTrial = giftTrialEnds()
                response = respond({ applied: true, message: null, ends_at: giftTrial, ends_label: new Date(giftTrial).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' }) })
            }
        }
        // La Directora: su unidad con las invitaciones, la de una consultora, «ya la mandé» y su imagen
        else if (path === '/unit/invitations' && method === 'GET') response = invitationsDemo && !(PLAN_KEYS[actual.id] ?? '').startsWith('free')
            ? respond(invitationsDemo.list())
            : respond({ available: false, reason: invitationsDemo ? 'gratis' : 'plan', message: invitationsDemo ? 'Invitar con regalo viene en los planes de paga.' : 'Invitar con regalo es para Directoras.', gift: { months: 1, name: 'Tu estrategia', value: 139, currency: 'MXN' }, totals: { unit: 0, with_app: 0, to_invite: 0, invited: 0, opened: 0, activated: 0, gifts: 0 }, next_person_id: null, people: [] })
        else if (path === '/unit/invitations' && method === 'POST') {
            const found = invitationsDemo?.ensure(typeof init?.body === 'string' && init.body ? JSON.parse(init.body).person_id : '')
            response = found ? respond(found) : notFound('Esa consultora no está en tu unidad.', 422)
        }
        else if (/^\/unit\/invitations\/[^/]+\/sent$/.test(path)) {
            const found = invitationsDemo?.sent(path.split('/')[3], !!(typeof init?.body === 'string' && init.body ? JSON.parse(init.body).reminder : false))
            response = found ? respond(found) : notFound('No encontramos esa invitación.')
        }
        else if (/^\/unit\/invitations\/[^/]+\/image$/.test(path)) {
            const blob = await invitationsDemo?.image(path.split('/')[3])
            response = blob ? new Response(blob, { status: 200, headers: { 'Content-Type': 'image/jpeg' } }) : notFound('No encontramos esa invitación.')
        }
        // Su contraseña de InTouch («Conecta tu Mary Kay», 9-nov-2026): sin ella al entrar; `&intouch=si` ya la trae;
        // `&intouch=rechazada` la trae y Mary Kay la rechazó (10-nov-2026)
        else if (path === '/reports/intouch' && method === 'GET') {
            response = respond({ has_password: intouchSaved || INTOUCH === 'si' || INTOUCH === 'rechazada', account: '581974', rejected: !intouchSaved && INTOUCH === 'rechazada' })
        }
        else if (path === '/reports/intouch' && method === 'PUT') { intouchSaved = true; response = respond({ has_password: true }) }
        else if (path === '/billing/standard' && method === 'GET') response = respond(standardQuote(actual, role))
        else if (path === '/billing/standard' && method === 'POST') {
            const quote = standardQuote(actual, role)
            const elegido = (typeof init?.body === 'string' && init.body ? JSON.parse(init.body).method : null) ?? 'card'
            // OXXO o transferencia: la ficha (pedir la misma forma otra vez da la misma; otra forma cancela la anterior)
            if (quote.available && (elegido === 'oxxo' || elegido === 'transfer')) {
                if (!SIN_TARJETA) response = cashError('Por ahora sólo se puede contratar con tarjeta.')
                else if (elegido === 'oxxo' && SIN_CORREO) response = cashError('Agrega tu correo en tu perfil para pagar en OXXO.')
                else {
                    if (standardCash?.status === 'awaiting' && standardCash.method !== elegido) standardCash.status = 'canceled'
                    if (standardCash?.status !== 'awaiting') standardCash = newCash('standard', elegido, [{ period: periodOf(0), amount: 'due_now' in quote ? Number(quote.due_now) : 139 }])
                    response = respond({ checkout_url: standardCash.url, amount: standardCash.amount, currency: 'MXN', expires_at: null, method: elegido, cash_payment: cashPublic(standardCash) }, 201)
                }
            }
            // Como si Stripe ya hubiera cobrado: regresa directo a la página con su sesión
            else response = quote.available
                ? respond({ checkout_url: '/plan-standard?sesion=cs_demo_standard', amount: 'due_now' in quote ? quote.due_now : 139, currency: 'MXN', expires_at: new Date(Date.now() + 3600000).toISOString() }, 201)
                : new Response(JSON.stringify({ success: false, data: null, message: quote.message }), { status: 422, headers: { 'Content-Type': 'application/json' } })
        }
        else if (path === '/billing/standard/cancel' || path === '/billing/standard/resume') {
            if (!standardSubscription) response = new Response(JSON.stringify({ success: false, data: null, message: 'No encontramos un Plan Standard que se cobre a tu tarjeta.' }), { status: 422, headers: { 'Content-Type': 'application/json' } })
            else {
                const fin = enDias(20)
                standardSubscription = path.endsWith('/cancel')
                    ? { ...standardSubscription, canceled: true, ends_at: fin.date, ends_at_label: fin.label, next_charge_date: null, next_charge_label: null }
                    : { ...standardSubscription, canceled: false, ends_at: null, ends_at_label: null, next_charge_date: fin.date, next_charge_label: fin.label }
                response = respond(standardSubscription)
            }
        }
        else if (path === '/billing/cash-payment' && method === 'POST') {
            const body = typeof init?.body === 'string' && init.body ? JSON.parse(init.body) : {}
            const price = Number(plan.price) || 0
            const owed = (billingFor(plan, scenario).debt.periods as Array<{ period: string }>).map(item => item.period)
            const periods: string[] = Array.isArray(body.periods) && body.periods.length ? body.periods : owed
            if (!SIN_TARJETA) response = cashError('Por ahora no se puede pagar así.')
            else if (body.method !== 'oxxo' && body.method !== 'transfer') response = cashError('Elige OXXO o transferencia.')
            else if (body.method === 'oxxo' && SIN_CORREO) response = cashError('Agrega tu correo en tu perfil para pagar en OXXO.')
            else if (!periods.length) response = cashError('No tienes nada por pagar.')
            else if (periods.some((period, index) => period !== owed[index])) response = cashError('Primero se paga lo más antiguo.')
            else if (body.method === 'oxxo' && price * periods.length > 10000) response = cashError('En OXXO se pagan hasta $10,000 por ficha. Elige menos meses o paga por transferencia.')
            else {
                if (duesCash?.status === 'awaiting') duesCash.status = 'canceled'
                duesCash = newCash('dues', body.method, periods.map(period => ({ period, amount: price })))
                response = respond(cashPublic(duesCash), 201)
            }
        }
        else if (/^\/billing\/cash-payment\/[^/]+$/.test(path)) {
            const id = path.split('/').pop()
            const cash = [standardCash, duesCash].find(item => item?.id === id)
            if (!cash) response = new Response(JSON.stringify({ success: false, data: null, message: 'No encontramos ese pago.' }), { status: 404, headers: { 'Content-Type': 'application/json' } })
            else {
                cash.checks += 1
                if (cash.status === 'awaiting' && (cash.method === 'transfer' || cash.checks >= 2)) {
                    cash.status = 'paid'
                    cash.paid_at = new Date().toISOString()
                    if (cash.method === 'transfer') { clabeDemo = DEMO_CLABE; if (cash.transfer) (cash.transfer as Record<string, unknown>).amount_remaining = 0 }
                    if (cash.purpose === 'standard') actual = PLANS.find(p => p.id === STANDARD_ID) ?? actual
                    else cash.periods.forEach(item => cashPaidPeriods.add(item.period))
                }
                response = respond(cashPublic(cash))
            }
        }
        else if (path === '/billing/standard/confirm') {
            actual = PLANS.find(p => p.id === STANDARD_ID) ?? actual
            response = respond({ status: 'paid', plan: 'standard' })
        }
        // Las láminas de «Tu estrategia» con su logo: en la demo, las de prueba de ./laminas (la API las compone al pedirlas)
        else if (slide) {
            const file = await realFetch(`/src/dev/cuentas/laminas/${slide[1]}.jpg`)
            response = file.ok && (file.headers.get('content-type') ?? '').includes('image')
                ? new Response(await file.blob(), { status: 200, headers: { 'Content-Type': 'image/jpeg' } })
                : respond(null, 404)
        }
        else if (strategyReply) {
            // Un poco de red: la API arma la estrategia (y sincroniza el inventario con sus órdenes) en cada GET
            await new Promise(resolve => setTimeout(resolve, 300))
            response = strategyReply.status < 400
                ? respond(strategyReply.data)
                : new Response(JSON.stringify({ success: false, data: null, message: strategyReply.message }), { status: strategyReply.status, headers: { 'Content-Type': 'application/json' } })
        }
        else if (path === '/customers/client' && method === 'GET' && role === 'consultant') response = respond(page(customers))
        else if (path === '/terms/accept' && method === 'POST') {
            sessionStorage.setItem('cuentas:terminos', '1')
            await new Promise(resolve => setTimeout(resolve, 300))
            response = respond(termsFor())
        }
        else if (path === '/me') response = registrada && sessionStorage.getItem('temporada:puerta') !== '1'
            ? respond({
                ...userFor(actual, role, rank), terms: termsFor(), ...(giftTrial ? { trial_ends_at: giftTrial, on_trial: true } : {}),
                ...(verComo ? { viewing_as: { read_only: true, support_name: 'Soporte Demo', support_username: 'SOPORTE_DEMO', viewed_name: userFor(actual, role, rank).name, banner: `Viendo la cuenta de ${userFor(actual, role, rank).name} · sólo para mirar` } } : {}),
            })
            : new Response(JSON.stringify({ success: false, data: null, message: 'Unauthenticated.' }), { status: 401, headers: { 'Content-Type': 'application/json' } })
        else if (path === '/sign-up/validate-email' || path === '/sign-up/validate-username') response = respond(null)
        else if (path.startsWith('/sign-up/recommended-plan/')) {
            const found = recommendedPlan(path.split('/').pop() ?? '', q.get('prefer_trial') === '1')
            response = found ? respond(found) : new Response(JSON.stringify({ success: false, data: null, message: 'PLAN_NOT_FOUND' }), { status: 422, headers: { 'Content-Type': 'application/json' } })
        }
        else if (path === '/sign-up/register' && method === 'POST') {
            const body = typeof init?.body === 'string' && init.body ? JSON.parse(init.body) : {}
            const elegido = recommendedPlan(body.planKey ?? 'standard')
            sessionStorage.setItem('cuentas:alta', JSON.stringify({ ...body, password: '•••', platformPassword: body.platformPassword ? '•••' : null }))
            // Sin prueba gratis, la consultora nace en la Gratis Consultora (como la API) y contrata el Standard después. La
            // Directora del Buen Fin nace con su plan (Elite o Área).
            actual = (elegido?.offer && body.planKey === 'standard' ? PLANS.find(p => p.id === FREE_CONSULTANT_ID) : PLANS.find(p => p.id === elegido?.id)) ?? actual
            // Con la liga del regalo (y si le toca): el Standard por un mes
            const regalo = body.giftToken ? giftView(body.giftToken, { loggedIn: false, claimed: false, registered: false }) : null
            if (regalo) {
                actual = regalo.gift.available ? PLANS.find(p => p.id === STANDARD_ID) ?? actual : PLANS.find(p => p.id === FREE_CONSULTANT_ID) ?? actual
                if (regalo.gift.available) giftTrial = giftTrialEnds()
            }
            registrada = true
            response = respond({ token: 'simulador', user: userFor(actual, role, rank) })
        }
        /* Cambiar de cuenta: se apunta cuál queda activa para que la recarga abra en ESA */
        else if (/^\/me\/accounts\/[^/]+\/switch$/.test(path)) {
            const destino = path.split('/')[3]
            sessionStorage.setItem('cuentas:activa', destino)
            response = respond({ token: 'simulador', account: numeroDe(destino, role), country: CUENTAS.find(c => c.id === destino)?.country ?? 'MEX' })
        }
        // Zermat: la API manda util-data filtrado por su empresa (sólo su plan, sin preguntas, plantillas ni categorías)
        else if (path === '/util-data') response = respond({ ...(isZermat(plan) ? { ...utilData, plans: [], templates: [], faqs: [], task_categories: [], training_categories: [] } : utilData), temporada: temporadaDemo(Number(sessionStorage.getItem('temporada:nivel') ?? 0)) })
        // La temporada sin sesión, para la pantalla de acceso (en la API sería una ruta pública nueva)
        else if (path === '/temporada') response = respond(temporadaDemo(Number(sessionStorage.getItem('temporada:nivel') ?? 0)))
        else if (path === '/billing/overview') response = respond(billingFor(plan, scenario))
        else if (path === '/billing/payments') response = respond(page(paymentsFor(plan, scenario)))
        /* Subir comprobante: el mes queda en revisión (cubierto), como en la API */
        else if (path === '/billing/receipts' && method === 'POST') { sessionStorage.setItem('cuentas:comprobante', '1'); response = respond(null, 201) }
        else if (path === '/billing/card-automation' && method === 'POST') response = respond({ checkout_url: 'https://checkout.stripe.com/c/pay/cs_live_DOMICILIAR_EJEMPLO', first_charge_date: dayOfThisMonth(5, 1), amount: Number(plan.price) || 0 }, 201)
        else if (path === '/billing/plan-upgrade' && method === 'GET') response = respond(cotizacion(actual, q.get('plan')))
        else if (path === '/billing/plan-upgrade' && method === 'POST') {
            const quiere = JSON.parse(String(init?.body ?? '{}')).plan ?? 'elite'
            response = respond({ checkout_url: `/subir-de-plan?plan=${quiere}&sesion=cs_simulada`, amount: 0, currency: 'MXN', expires_at: new Date(Date.now() + 35 * 60_000).toISOString() }, 201)
        }
        else if (path === '/billing/plan-upgrade/confirm') {
            actual = PLANS.find(p => PLAN_KEYS[p.id] === 'elite') ?? actual
            response = respond({ status: 'paid', plan: 'elite' })
        }
        else if (path.startsWith('/billing/')) response = respond(page([]))
        else if (path === '/referrals/mine') response = owned.has('unity')
            ? respond({
                code: 'DK7M2QX',
                link: 'https://eyplease.com.mx/?invita=DK7M2QX',
                next_plan: ({ 'Plan Gratis': 'Plan Básico', 'Plan Básico': 'Plan Ejecutivo', 'Plan Ejecutivo': 'Plan Elite', 'Plan Elite': 'Plan Nacional' } as Record<string, string>)[plan.name] ?? null,
                referrals: [
                    { name: 'Gabriela Soto Medina', status: 'rewarded', reward_until: dayOfThisMonth(28, 1) },
                    { name: 'Karla Montes Aguirre', status: 'joined', reward_until: null },
                ],
            })
            : respond(null, 422)
        else if (path === '/posts') {
            const section = q.get('section') ?? ''
            // Como la API real: una sección que el plan no trae no devuelve nada
            // `…&vacias=birthdays,pink_circle`: esas secciones sin piezas, como un 1 de mes (Publicaciones abría vacía)
            const vacias = (sessionStorage.getItem('cuentas:vacias') ?? '').split(',').filter(Boolean)
            response = !ownedSections.has(section) ? respond(null, 403) : respond(page(vacias.includes(section) ? [] : postsFor(plan, section).map(withRedo)))
        }
        // Una Directora de un Área cuya Nacional tiene el plan Nacional: su tarjeta se lo avisa una vez
        else if (path === '/posts/stats/coverage') response = respond(owned.has('unity') ? { people_count: 52, people_reached: 7, percent: 13, followed_by: PLAN_KEYS[actual.id] === 'national' ? null : { name: 'Patricia Lozano Garza', title: 'Directora Nacional' } } : { people_count: 0, people_reached: 0, percent: 0, followed_by: null })
        // Mis Directoras: sólo el plan Nacional (como la API)
        else if (path === '/area/directors') response = PLAN_KEYS[actual.id] === 'national' ? respond(misDirectorasDemo()) : respond(null, 403)
        else if (/^\/area\/directors\/[^/]+\/invite$/.test(path) && method === 'POST') response = PLAN_KEYS[actual.id] === 'national' ? respond(invitarEnDemo(path.split('/')[3])) : respond(null, 403)
        else if (path.startsWith('/area/invitation-image/')) response = PLAN_KEYS[actual.id] === 'national' ? await realFetch('/src/dev/cuentas/invitacion-ejemplo.jpg') : respond(null, 403)
        else if (path.startsWith('/invite/')) response = respond({ name: 'Patricia Lozano Garza', first_name: 'Patricia', title: 'Directora Nacional' })
        else if (path === '/posts/stats/month') response = respond((q.get('sections') ?? q.get('section') ?? '').split(',').filter(Boolean).map(section_key => ({ section_key, posts_count: 3, posts_sent_count: section_key === 'pink_circle' ? 0 : 1, posts_live_today_count: section_key.includes('birthdays') ? 2 : 0 })))
        else if (path === '/posts/my-birthday') response = respond(null)
        /* «Rehacer»: la vertical y la cuadrada van juntas; el video, cuando se pide (como en la API) */
        else if (/^\/posts\/[^/]+\/regenerate$/.test(path)) {
            const id = path.split('/')[2]
            const asked = JSON.parse(String(init?.body ?? '{}')).artifact
            const index = id.match(/-(\d+)(?:-[ab])?$/)?.[1]
            const byPhoto = index ? redoRequests.get(`person-${index}`) ?? redoRequests.get(`customer-${index}`) : undefined
            /* Como la API: si ya se está rehaciendo (le acaban de subir la foto), no se encola otra vez */
            const busy = !!byPhoto && Date.now() - byPhoto.at < REDO_SECONDS.image * 1000
            if (!busy) redoRequests.set(id, { at: Date.now(), formats: asked === 'video' ? ['video'] : ['image', 'image_square'] })
            response = respond({ post_id: id, is_regenerating: true, regenerating_formats: (busy ? byPhoto : redoRequests.get(id))?.formats ?? [] }, 202)
        }
        else if (/^\/posts\/[^/]+\/sent$/.test(path)) response = respond(null)
        /* Subir una foto: la firma y la subida son de mentira; guardarla pone a rehacer TODAS las piezas del mes de esa persona */
        else if (path === '/files/sign-url' && method === 'POST') response = respond({ url: `${base.replace(/\/$/, '')}/__subida`, key: 'demo/foto-nueva.jpg', disk: 'private' })
        else if (path === '/__subida') response = respond(null)
        else if (/^\/(sponsored|customers\/client)\/[^/]+$/.test(path) && (method === 'PUT' || method === 'PATCH')) {
            const id = path.split('/').pop() as string
            redoRequests.set(id, { at: Date.now(), formats: ['image', 'image_square', 'video'] })
            if (path.startsWith('/sponsored/') && method === 'PUT') {
                // Como la API: el apodo es de la Directora (vacío o null lo quita) y el nombre oficial no cambia por él
                const body = JSON.parse(String(init?.body ?? '{}')) as { name?: string, gender?: string, nickname?: string | null }
                if ('nickname' in body) nicknames[id] = String(body.nickname ?? '').trim() || null
                personEdits[id] = { ...personEdits[id], ...(body.name ? { name: body.name } : {}), ...(body.gender ? { gender: body.gender } : {}) }
                // Una foto nueva: en la demo, un retrato dibujado distinto (la subida es de mentira)
                const photo = (body as { photo?: string }).photo ? { url: (personPhotos[id] = portrait(personEdits[id]?.name ?? 'Nueva Foto', 140)), uri: `demo/retrato-${id}.svg` } : undefined
                response = respond({ id, ...body, ...(photo ? { photo } : {}), nickname: nicknames[id] ?? null })
            } else response = respond({})
        }
        /* Ocultar en reportes y quitar de su lista (lo que antes se hacía en Galería) */
        else if (/^\/sponsorships\/[^/]+$/.test(path) && method === 'PATCH') {
            const id = path.split('/').pop() as string
            const body = JSON.parse(String(init?.body ?? '{}')) as { display_in_reports?: boolean }
            if (body.display_in_reports === false) hiddenInReports.add(id); else hiddenInReports.delete(id)
            response = respond({ id, display_in_reports: body.display_in_reports !== false })
        }
        else if (/^\/sponsorships\/[^/]+$/.test(path) && method === 'DELETE') {
            removedPeople.add(path.split('/').pop() as string)
            response = respond(null)
        }
        else if (path === '/tools/saved') response = respond(page(savedStore))
        else if (/^\/tools\/saved\/[^/]+$/.test(path) && method === 'DELETE') {
            savedStore = savedStore.filter(item => item.id !== path.split('/')[3])
            response = respond(null)
        }
        else if (/^\/tools\/[^/]+\/save$/.test(path) && method === 'POST') {
            const toolId = path.split('/')[2]
            const section = toolId.replace(/^tool-/, '').replace(/-\d+$/, '')
            const tool = toolsFor(section).find(item => item.id === toolId)
            const entry = { ...tool, id: `saved-${toolId}`, tool_id: toolId }
            savedStore = [entry, ...savedStore.filter(item => item.id !== entry.id)]
            response = respond(entry)
        }
        // Zermat: su Biblioteca trae lo publicado para su plan (desde dic-2026 ya tiene piezas), con sus nombres
        else if (path === '/tools') {
            const section = q.get('section') ?? ''
            response = owned.has(section) ? respond(page(toolsFor(section, isZermat(plan) ? ZERMAT_TOOL_LABELS : TOOL_LABELS))) : respond(null, 403)
        }
        /* Descargar: llega un archivo de verdad (un SVG), para que «descargar y marcar enviada» se pueda probar */
        else if (path === FILE_PATH) response = new Response(new Blob(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 135"><rect width="108" height="135" fill="#6C47FF"/></svg>'], { type: 'image/svg+xml' }))
        else if (path === '/indicators/business') response = respond({ month: monthKey(), unit_size: owned.has('unity') ? 52 : 0, leaders: { count: 2, period: monthKey(), people: [] }, ordered: { count: 11, total: 52, source: 'sales' }, with_hearts: { count: 22 }, near_gift: { count: null } })
        else if (path === '/challenges/suggestions') response = respond(suggestions)
        else if (path === '/challenges' && method === 'POST') {
            const body = JSON.parse(String(init?.body ?? '{}'))
            const unit = String(body.type).startsWith('unit_')
            /* Como la API: uno de una semana trae su inicio, dura 7 días si no dice el fin y lleva sus fechas en el título */
            const week = unit && body.starts_on ? { starts_on: body.starts_on as string, ends_on: (body.ends_on as string | undefined) ?? shiftDay(body.starts_on, 6) } : null
            const created = {
                id: `ch-${Date.now()}`, scope: unit ? 'unit' : 'personal', type: body.type, description: null, target: body.target, prize: body.prize ?? null,
                title: body.title ?? (week
                    ? `Llegar a ${Number(body.target).toLocaleString('es-MX')} puntos ${rangeText(week.starts_on, week.ends_on)}`
                    : unit ? `${Number(body.target).toLocaleString('es-MX')} ${body.type === 'unit_hearts' ? 'corazones' : 'puntos'} antes del cierre` : suggestions.find(item => item.type === body.type)?.title ?? 'Nuevo reto'),
                ...(week
                    ? { period: week.starts_on.slice(0, 7), starts_on: week.starts_on, ends_on: week.ends_on, own_start: true, is_upcoming: week.starts_on > todayKey() }
                    : { period: monthKey(), ends_on: body.ends_on ?? monthEnd() }),
                is_open: true, awards_count: 0,
                /* Como la API: un reto a la unidad trae su pieza, un pedido de diseño que entra solo */
                piece: unit ? { service_id: `req-${Date.now()}`, status: 'unassigned', status_name: 'Sin asignar' } : null, celebrated_count: 0,
                progress: { current: 0, goal: unit ? 52 : body.target, measure: unit ? 'people' : 'pieces', done: false, detail: null, data_missing: false },
            }
            challengeStore[unit ? 'unit' : 'personal'].push(created)
            response = respond(created)
        }
        else if (path === '/challenges') response = respond(challengeStore)
        else if (/^\/challenges\/[^/]+\/awards$/.test(path)) {
            const row = challengeRows.find(item => item.id === JSON.parse(String(init?.body ?? '{}')).person_id)
            if (row) row.awarded = true
            response = respond({ ...challengeStore.unit[0], rows: challengeRows.map(withNickname) })
        }
        else if (/^\/challenges\/[^/]+$/.test(path)) {
            const id = path.split('/')[2]
            if (method === 'DELETE') {
                challengeStore.personal = challengeStore.personal.filter(item => item.id !== id)
                challengeStore.unit = challengeStore.unit.filter(item => item.id !== id)
                response = respond(null)
            } else {
                const found = [...challengeStore.personal, ...challengeStore.unit].find(item => item.id === id)
                const rows = found?.type === 'unit_reactivation'
                    ? [0, 1].map(index => ({ ...person(index + 2), current: 1, goal: 1, done: true, awarded: false, returned_on: dayOfThisMonth(15 + index * 4, 0) }))
                    : challengeRows
                response = found ? respond({ ...found, rows: found.scope === 'unit' ? rows.map(withNickname) : [] }) : respond(null, 404)
            }
        }
        else if (path === '/users/notifications') response = respond(page(CON_TOP10 && isZermat(actual) ? TOP10_AVISOS : []))
        else if (path === '/reports/uploads') {
            // Todos los reportes cargados menos el último de cada boletín: así se ve el aviso de «falta uno»
            const uploads = (utilData.newsletters as Array<{ code: string, sections: Array<{ id: string, name: string, canImported: number }> }>)
                .filter(n => owned.has(n.code))
                .flatMap(n => n.sections.filter(sec => sec.canImported).slice(0, -1).map(sec => ({ id: `up-${sec.id}`, status: 'completed', year_month: month(1).slice(0, 7), created_at: iso(2), updated_at: iso(2), newsletter: n, newsletter_section: sec })))
            response = respond(uploads)
        }
        else if (path.startsWith('/reports/generate-')) response = respond(null, 403)
        /* El boletín interactivo: la data cruda de unidad, con la forma de la API real */
        else if (path === '/reports/boletin-dinamico') response = owned.has('unit_newsletter') && ['elite', 'national'].includes(PLAN_KEYS[actual.id]) ? respond(boletinDinamicoDemo()) : respond(null, 403)
        // Su liga para compartirlo: compartir (la de ejemplo), ver y dejar de compartir
        else if (path === '/reports/boletin-dinamico/liga') {
            const vence = new Date(Date.now() + 60 * 86400000).toISOString()
            response = method === 'DELETE' ? respond(null)
                : respond({ url: `${location.origin}/b/demoliga0000000001`, year_month: month(1).slice(0, 7), piel: 'p10', expires_at: vence, times_opened: 7, last_opened_at: iso(0) })
        }
        else if (path === '/reports/boletin-dinamico/ajustes' && method === 'PUT') {
            const cambios = JSON.parse(String(init?.body ?? '{}'))
            response = respond({ tempraneras: { activa: cambios.tempraneras_activa ?? true, hasta: cambios.tempraneras_hasta ?? 10 }, mensaje: cambios.mensaje ?? null })
        }
        /* El boletín nacional interactivo: sólo el plan Nacional; …&boletin=vacio, un mes sin reportes del Área */
        else if (path === '/reports/boletin-nacional') response = owned.has('national_newsletter') && PLAN_KEYS[actual.id] === 'national'
            ? respond(sessionStorage.getItem('cuentas:boletin') === 'vacio' ? { ...boletinNacionalDemo, personas: [] }
                : { ...structuredClone(boletinNacionalDemo), ajustes: { mensaje: null, ...ajustesAdoptivas(q.get('year_month') || '') } })
            : respond(null, 403)
        else if (path === '/reports/boletin-nacional/ajustes' && method === 'PUT') {
            const body = JSON.parse(String(init?.body ?? '{}'))
            response = respond({ mensaje: body.mensaje || null, ...ajustesAdoptivas(body.year_month) })
        }
        /* Sus directoras adoptivas: agregar o editar (formulario con foto) y quitar */
        else if (/^\/reports\/boletin-nacional\/adoptivas(\/[^/]+)?$/.test(path) && method === 'POST') {
            const f = init?.body as FormData
            const id = path.split('/')[4]
            const mes = String(f.get('year_month'))
            const todo = leerAdoptivas()
            const lista = todo[mes] || []
            const antes = id ? lista.find(a => a.id === id) : undefined
            const foto = f.get('foto') as Blob | null
            const deOtro = f.get('foto_de') ? Object.values(todo).flat().find(a => a.id === f.get('foto_de'))?.foto : null
            const fila: AdoptivaDemo = {
                id: id || crypto.randomUUID(), nombre: String(f.get('nombre')), datos: JSON.parse(String(f.get('datos'))),
                foto: foto ? await comoDataUrl(foto) : deOtro || (f.get('quitar_foto') ? null : antes?.foto ?? null),
            }
            if (!id && lista.length >= 10) response = new Response(JSON.stringify({ success: false, message: 'Ya tienes 10 directoras adoptivas este mes.' }), { status: 422, headers: { 'Content-Type': 'application/json' } })
            else {
                todo[mes] = id ? lista.map(a => (a.id === id ? fila : a)) : [...lista, fila]
                sessionStorage.setItem(ADOPTIVAS, JSON.stringify(todo))
                response = respond({ mensaje: null, ...ajustesAdoptivas(mes) })
            }
        }
        else if (/^\/reports\/boletin-nacional\/adoptivas\/[^/]+$/.test(path) && method === 'DELETE') {
            const mes = q.get('year_month') || ''
            const todo = leerAdoptivas()
            todo[mes] = (todo[mes] || []).filter(a => a.id !== path.split('/')[4])
            sessionStorage.setItem(ADOPTIVAS, JSON.stringify(todo))
            response = respond({ mensaje: null, ...ajustesAdoptivas(mes) })
        }
        else if (path === '/reports/preferences') {
            // Como la API real: sólo los boletines que su plan trae, con las secciones del catálogo
            const newsletters = (utilData.newsletters as Array<{ code: string, name: string, sections: Array<{ sectionKey: string, name: string }> }>)
                .filter(n => owned.has(n.code))
                .map(n => ({ code: n.code, name: n.name, sections: n.sections.filter(sec => owned.has(sec.sectionKey)).map(sec => ({ section_key: sec.sectionKey, name: sec.name, is_hidden: false, positions: [], sub_sections: [] })) }))
            response = respond({ newsletters })
        }
        else if (path.startsWith('/trainings')) response = owned.has('trainings')
            ? respond(path === '/trainings' ? trainingsResponse() : path === '/trainings/tr-web' ? TRAINING_WEB : page(TRAININGS.flatMap(([, items]) => items)))
            : respond(null, 403)
        /* Adjuntar en el chat: la «subida» va a una dirección de la propia API de mentira, que la da por buena */
        else if (path === '/files/sign-url') { const body = JSON.parse(String(init?.body ?? '{}')); response = respond({ url: `${base}/__subida-demo`, key: body.fileName, disk: 'private' }) }
        else if (path === '/__subida-demo') response = new Response(null, { status: 200 })
        /* Pedir un diseño desde el chat: el pedido «se crea» y cerrar sesión responde, como en la API real */
        else if (path === '/request-services' && method === 'POST') response = respond({ id: `req-${Date.now()}`, ...JSON.parse(String(init?.body ?? '{}')) })
        else if (path === '/logout') response = respond(null)
        /* Aquí nadie inicia sesión: la demo no conoce cuentas reales (el aviso de arriba dice a dónde ir) */
        else if (path === '/sign-in') response = respond(null, 401)
        /* Misma forma que la API real: el texto de la respuesta va suelto en `message` */
        /* `&tope=1`: ya usó los mensajes de su plan este mes, como responde la API (429 + ASSISTANT_LIMIT) */
        else if (path === '/chat/services' && TOPE) {
            await new Promise(listo => setTimeout(listo, 600))
            response = new Response(JSON.stringify({ success: false, message: 'Ya usaste los 120 mensajes de tu Asistente de este mes. Se renuevan el 1 de octubre. Si lo usas mucho, con el Plan Ejecutivo tienes más.', errors: { code: 'ASSISTANT_LIMIT' } }), { status: 429, headers: { 'Content-Type': 'application/json' } })
        }
        /* Pedirle algo de la Biblioteca («¿tienes algo de Día de Muertos?», «la frase de hoy»): como show-library en la API real */
        else if (path === '/chat/services' && !isZermat(plan) && /biblioteca|frase|carrusel|muertos/i.test(String(JSON.parse(String(init?.body ?? '{}')).message ?? ''))) {
            await new Promise(listo => setTimeout(listo, 600))
            const slides = ['Portada', 'Paso 1', 'Paso 2', 'Cierre'].map((name, i) => ({
                artifact: 'image', label: `Lámina ${i + 1}`, url: piece('Día de Muertos', name, 20 + i * 12, '4:5'), uri: `demo/muertos-${i + 1}.svg`, ext: 'svg',
            }))
            const libraryCard = (id: string, title: string, section: string, files: unknown[]) => ({
                id, kind: 'library', title, section: `Biblioteca · ${section}`, person: title, shared_at: null, is_regenerating: false, live: false, can_mark_sent: false, files,
            })
            response = respond({
                conversation_id: 'demo',
                message: 'Sí, en su Biblioteca hay 2 de Día de Muertos. Le comparto las dos; el carrusel son 4 láminas, compártalas en orden.',
                pieces: [
                    libraryCard('demo-lib-carrusel', 'Día de Muertos: altar de belleza', 'Publicaciones', slides),
                    libraryCard('demo-lib-frase', 'Frase del día: honrar lo que somos', 'Historias', [{ artifact: 'image', label: 'Imagen', url: piece('Frase del día', 'Honrar lo que somos', 300, '9:16'), uri: 'demo/frase.svg', ext: 'svg' }]),
                ],
            })
        }
        /* Pedirle una pieza («compárteme…», «enséñame…»): contesta con tarjetas, como show-pieces en la API real */
        else if (path === '/chat/services' && !isZermat(plan) && /compart|ense[ñn]a|m[aá]nda|pieza/i.test(String(JSON.parse(String(init?.body ?? '{}')).message ?? ''))) {
            await new Promise(listo => setTimeout(listo, 600))
            const card = (id: string, section: string, name: string, extra: Record<string, unknown> = {}) => ({
                id, title: `${section} · ${name}`, section, person: name, shared_at: null, is_regenerating: false, live: false, can_mark_sent: true,
                files: [
                    { artifact: 'image', label: 'Vertical', url: piece(section, name, hueOf(section), '9:16'), uri: `demo/${id}-v.svg`, ext: 'svg' },
                    { artifact: 'image_square', label: 'Cuadrada', url: piece(section, name, hueOf(section), '1:1'), uri: `demo/${id}-c.svg`, ext: 'svg' },
                ],
                ...extra,
            })
            response = respond({
                conversation_id: 'demo',
                message: 'Claro, aquí las tienes. La de Ana salió hoy en vivo; la de Evangelina es la de cumpleaños.',
                pieces: [
                    card('demo-star', 'Estrellas', 'Ana Valadez Ángeles', { live: true }),
                    card('demo-bday', 'Cumpleaños', 'Evangelina Caracheo', { shared_at: iso(0), files: [{ artifact: 'image', label: 'Vertical', url: piece('Cumpleaños', 'Evangelina Caracheo', 40, '9:16'), uri: 'demo/bday.svg', ext: 'svg' }] }),
                ],
            })
        }
        else if (path === '/chat/services') {
            const sent = JSON.parse(String(init?.body ?? '{}'))
            const files = (sent.attachments ?? []) as Array<{ name: string, previewUri?: string | null }>
            const reply = isZermat(plan)
                ? 'Su grupo tiene 42 personas. Esta semana cumplen años:\n- Cecilia Barrón, el sábado 22\n- Norma Patraca, el jueves 26\n\n¿Le escribo una felicitación para alguna?'
                : files.length
                ? `Esto es el simulador: recibí ${files.length} ${files.length === 1 ? 'archivo' : 'archivos'} (${files.map(f => f.name).join(', ')}); ${files.filter(f => f.previewUri).length} con copia ligera para que la IA los vea. Con tu sesión real la IA los mira y los adjunta al pedido.`
                : 'Esto es el simulador: aquí el Asistente no está conectado. Con tu sesión real contesta con tus datos.'
            // La conversación: la que manda la web, o una nueva arriba del listado
            const nowIso = new Date().toISOString()
            let conversation = demoConversations.find(item => item.id === sent.conversation_id)
            if (!conversation) {
                conversation = { id: `conv-${demoConversations.length + 1}`, title: String(sent.message ?? '').slice(0, 60), last_message_at: nowIso, created_at: nowIso, messages: [] }
                demoConversations.push(conversation)
            }
            conversation.last_message_at = nowIso
            conversation.messages.push({ id: `m-${Date.now()}`, role: 'user', text: String(sent.message ?? ''), created_at: nowIso }, { id: `m-${Date.now()}-r`, role: 'assistant', text: reply, created_at: new Date(Date.now() + 1000).toISOString() })
            response = respond({ conversation_id: conversation.id, message: reply })
        }
        else if (/^\/chat\/conversations\/[^/]+\/messages$/.test(path)) response = respond(demoConversations.find(item => item.id === path.split('/')[3])?.messages ?? [])
        else if (path === '/chat/conversations') response = respond(page([...demoConversations].sort((a, b) => b.last_message_at.localeCompare(a.last_message_at)).map(item => ({ id: item.id, title: item.title, last_message_at: item.last_message_at, created_at: item.created_at }))))
        else if (path === '/unit/people') response = role === 'director' ? respond(unitPeople()) : respond(null, 403)
        else if (path === '/sponsored' && role === 'director') response = respond(galleryPage(q))
        else if (path === '/chat/conversations' || path === '/request-services' || path === '/events' || path === '/customers/client' || path === '/sponsored') response = respond(page([]))
        else { known = false; response = respond(method === 'GET' ? page([]) : null) }

        calls.push({ method, path: path + (url.search || ''), mocked: known })
        /* `?lento=N` retrasa cada respuesta N ms: es la única forma de MIRAR el arranque (`BootShell`),
           que con la API de mentira dura un parpadeo. Sin la marca no cambia nada. */
        if (LENTO) await new Promise(listo => setTimeout(listo, LENTO))
        return response
    }
}
