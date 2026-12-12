/* eslint-disable react-refresh/only-export-components -- es un punto de entrada, no un módulo que se recargue en caliente */
// SÓLO DEV (no entra en el build): la web ENTERA entrando como cada plan real, sin sesión ni contraseñas.
//   http://localhost:5196/cuentas.html?plan=elite          (gratis | standard | basico | ejecutivo | elite | nacional)
//   …&rango=national_director                              (por defecto: Directora; el Standard entra como consultora)
//   …&ir=/indicators                                       (página en la que abre; por defecto el Inicio)
//   …&cobro=aldia|toca|atrasado                            (cómo va su pago; por defecto «toca»)
//   …&boletin=sin-ordenes | con-fotos | sin-fotos          (boletín dinámico sin órdenes / con siluetas / productos sin foto)
//   …&inventario=empieza | vacio | a-mano | revisado | sin-ligar  («Tu estrategia» de la consultora, plan=standard; ver estrategia-demo.ts)
//   …&compartidas=404                                      (la API sin `consultant/strategy/shares`: «la compartí» no debe notarse)
//   plan=gratis-consultora …&standard=apagado | prueba | automatica | contacto | sin-oferta  (contratar el Standard con tarjeta)
//   plan=standard&tarjeta=si (o &cancelada=1)&ir=/profile?section=billing  (su Standard a tarjeta: cancelarlo o reanudarlo)
//   …&sintarjeta=1 (y &ficha=oxxo|transfer, &sincorreo=1, &clabe=1)   (pagar en OXXO o por transferencia: ver mock-api.ts)
//   ?registro=lanzamiento | prueba                         (el registro SIN sesión: el Standard con su oferta o con su mes gratis)
//   ?registro=buenfin (&plan=elite|national en la liga real)  (el Buen Fin: Elite y Área a $659 sin prueba, Standard 6 meses a $99)
//   ?registro=regalo&ir=/regalo/demo                       («Invitar con regalo»: la página del regalo; más casos en regalo-demo.ts)
//   plan=elite&ir=/my-unit                                 (la Directora invita con regalo, una por una)
//   …&nivel=4&fecha=2026-12-24 (&muestra=1)               (la temporada en la web: Navidad / Año Nuevo; ver temporada.html)
//   …&ir=/auth/sign-in                                     (la pantalla de acceso, sin sesión: así se ve la puerta en temporada)
//   …&chat=0|1 (&antes=1)                                  (Hoy con el Asistente cerrado o abierto; «antes» = una sola columna, hoy-ancho.html)
//   …&vercomo=1                                            (una cuenta de soporte «ver como»: el letrero y el 403 VIEW_AS_READ_ONLY a toda acción)
// La API es de mentira (mock-api.ts): planes y catálogo copiados de producción, gente y piezas inventadas.
import { createRoot } from 'react-dom/client'
import { BrowserRouter, useLocation } from 'react-router'

import '../../index.css'
import { SESSION_KEY } from '@/constants/app'
import { calls, installMockApi, PLANS } from './mock-api'
import { fijarFecha } from '../temporada/demo'

const slug = (name: string) => name.replace(/^plan\s+/i, '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, '-')

const params = new URLSearchParams(window.location.search)

// La temporada (Navidad, Año Nuevo) en la web: SÓLO si se pide, para no meter la entrada animada en otras pruebas.
//   …&nivel=4 (lo que manda la API en `web.nivel`; 0 = sin temporada) …&fecha=2026-12-24 (ser otro día)
//   …&muestra=1 (la entrada y el mensaje salen cada vez, sin avisos encima ni el selector del simulador) · temporada.html
const nivel = params.get('nivel')
if (nivel !== null) sessionStorage.setItem('temporada:nivel', nivel)
else if (params.has('plan')) sessionStorage.removeItem('temporada:nivel')
fijarFecha(params.get('fecha'))
const muestra = params.has('muestra')
// La entrada animada sale cada vez sólo con …&entrada=1 (temporada.html); si no, una vez al día como en la web real
if (params.get('entrada') === '1') sessionStorage.setItem('temporada:entrada-siempre', '1')
else sessionStorage.removeItem('temporada:entrada-siempre')
if (muestra) {
    sessionStorage.setItem('temporada:mensaje-siempre', '1')
    for (const cuenta of ['DEMOTIENDA', 'ZM-DEMO']) for (const aviso of ['eyp:anuncio:boletin-interactivo:v1', 'eyp:anuncio:boletin-nacional:v1']) localStorage.setItem(`${aviso}:${cuenta}`, '1')
}
// El Asistente abierto o cerrado al entrar (…&chat=1|0) y Hoy como era antes de aprovechar el ancho (…&antes=1, hoy-ancho.html)
const chat = params.get('chat')
if (chat === '1' || chat === '0') localStorage.setItem('eyplease:assistant-dock', chat === '1' ? 'open' : 'closed')
// (por ventana, no en sessionStorage: hoy-ancho.html pone «antes» y «ahora» lado a lado y comparten almacenamiento)
if (params.get('antes') === '1') Object.assign(window, { __hoyAntes: true })
// La pieza sin foto a la vista al entrar (sin-foto.html, …&sinfoto=1): la 1.ª de cada sección sale sin foto
if (params.get('sinfoto') === '1') Object.assign(window, { __sinFoto: true })
// Secciones sin piezas (…&vacias=birthdays): para ver Publicaciones como un 1 de mes
const vacias = params.get('vacias')
if (vacias !== null) sessionStorage.setItem('cuentas:vacias', vacias)
else if (params.has('plan')) sessionStorage.removeItem('cuentas:vacias')
const tema = params.get('tema')
if (tema === 'light' || tema === 'dark') localStorage.setItem('vite-ui-theme', tema)
// El registro empieza sin sesión y, al crear la cuenta, entra como consultora
const registro = params.has('registro')
const wanted = params.get('plan') ?? (registro ? 'gratis-consultora' : null) ?? sessionStorage.getItem('cuentas:plan') ?? 'elite'
const plan = PLANS.find(p => slug(p.name) === wanted) ?? PLANS[0]
sessionStorage.setItem('cuentas:plan', slug(plan.name))
// El Standard es el plan de la consultora: no tiene unidad, sólo sus clientas
const role = plan.accesses.some(access => access.permission_key === 'unity') ? 'director' : 'consultant'

const rank = params.get('rango') ?? sessionStorage.getItem('cuentas:rango')
if (params.has('rango')) sessionStorage.setItem('cuentas:rango', params.get('rango') ?? '')
else if (params.has('plan')) sessionStorage.removeItem('cuentas:rango')

const cobro = params.get('cobro')
if (cobro) sessionStorage.setItem('cuentas:cobro', cobro)

// El boletín dinámico de una Directora que no nos dio su acceso a Mary Kay: sin órdenes (…&boletin=sin-ordenes)
const boletin = params.get('boletin')
if (boletin) sessionStorage.setItem('cuentas:boletin', boletin)
else if (params.has('plan')) sessionStorage.removeItem('cuentas:boletin')

/*
 * OJO: cambiar de cuenta hace `location.replace('/dashboard')`, una recarga COMPLETA que SALE del
 * simulador (la API de mentira la instala este archivo, y `index.html` no lo carga), así que acaba
 * en el acceso. No se puede evitar parcheando `location.replace`: en el navegador es de sólo
 * lectura y asignarla revienta la página entera. Para ver cómo queda la cuenta DESTINO se entra
 * directo: `…/cuentas.html?cuentas=1&cuenta=col`.
 */
const cuenta = params.get('cuenta')
if (cuenta === 'col' || cuenta === 'mex') sessionStorage.setItem('cuentas:activa', cuenta === 'col' ? 'liga-col' : 'liga-mex')

// Contratar el Standard (plan=gratis-consultora): por qué no podría sola; sin él, puede y con la oferta de 3 meses a $99
const standard = params.get('standard')
if (standard) sessionStorage.setItem('cuentas:standard', standard)
else if (params.has('plan') || registro) sessionStorage.removeItem('cuentas:standard')

// «Tu estrategia» de la consultora: con qué inventario entra (la API de mentira lo lee al crearse)
const inventario = params.get('inventario')
if (inventario) sessionStorage.setItem('cuentas:inventario', inventario)
else if (params.has('plan')) sessionStorage.removeItem('cuentas:inventario')

// ?compartidas=404: la API todavía sin `consultant/strategy/shares` (el aviso de «la compartí» no debe notarse)
const compartidas = params.get('compartidas')
if (compartidas) sessionStorage.setItem('cuentas:compartidas', compartidas)
else if (params.has('plan')) sessionStorage.removeItem('cuentas:compartidas')

// Los términos y condiciones sin aceptar (…&terminos=0): sale el aviso que los pide al entrar (TermsGate)
const terminos = params.get('terminos')
if (terminos) sessionStorage.setItem('cuentas:terminos', terminos)
else if (params.has('plan')) sessionStorage.removeItem('cuentas:terminos')
if (params.get('vercomo') === '1') sessionStorage.setItem('cuentas:vercomo', '1')
else if (params.has('plan')) sessionStorage.removeItem('cuentas:vercomo')

installMockApi(plan, role, params.has('plan') && !params.has('rango') ? null : rank)
// Para revisar desde la consola qué pidió la web y qué no estaba previsto
Object.assign(window, { __cuentas: { plan, role, calls } })

// Lo que la web abre en OTRA pestaña (el boletín interactivo, su ejemplo) se abre también dentro del simulador: una
// pestaña nueva carga `index.html`, sin la API de mentira, y acabaría en el acceso
document.addEventListener('click', event => {
    const liga = (event.target as Element | null)?.closest('a[target="_blank"]') as HTMLAnchorElement | null
    if (!liga || liga.origin !== window.location.origin || liga.pathname === '/cuentas.html') return
    event.preventDefault()
    window.open(`/cuentas.html?plan=${slug(plan.name)}&ir=${encodeURIComponent(liga.pathname + liga.search)}`, '_blank', 'noopener')
}, true)

// La sesión es de mentira y vive sólo en esta pestaña: MainLayout pide que exista la clave
const hadSession = localStorage.getItem(SESSION_KEY)
const aLaPuerta = (params.get('ir') ?? '').startsWith('/auth/sign-in')
if (aLaPuerta) sessionStorage.setItem('temporada:puerta', '1')
else sessionStorage.removeItem('temporada:puerta')
if (registro || aLaPuerta) { if (hadSession === 'simulador') localStorage.removeItem(SESSION_KEY) }
else if (!hadSession) localStorage.setItem(SESSION_KEY, 'simulador')
window.addEventListener('pagehide', () => { if (!muestra && localStorage.getItem(SESSION_KEY) === 'simulador') localStorage.removeItem(SESSION_KEY) })

// `?nuevo=0|1` elige el marco igual que en la web real (sólo para esta pestaña); aquí hay que
// guardarlo a mano porque la dirección se reescribe abajo, antes de que `isNewShell()` llegue a leerla
const shell = params.get('nuevo')
if (shell === '0') sessionStorage.setItem('eyplease:shell', 'old')
if (shell === '1') sessionStorage.removeItem('eyplease:shell')

// La web no conoce la ruta /cuentas.html: arranca en el Inicio, o donde diga `ir` (el plan ya quedó en sessionStorage)
const startAt = params.get('ir') ?? (registro ? '/auth/sign-up' : '')
window.history.replaceState(null, '', startAt.startsWith('/') && !startAt.startsWith('//') ? startAt : '/dashboard')


/**
 * La pantalla de acceso DENTRO de la demo no puede iniciar sesión: aquí la API es de mentira. David
 * intentó entrar con su cuenta desde ella y «no pudo» sin saber por qué. Se dice arriba, bien claro,
 * con las dos salidas: volver a la demo o ir a la web real (carga completa, ya sin la API de mentira).
 */
const BackToDemo = () => {
    const { pathname } = useLocation()
    if (!pathname.startsWith('/auth')) return null

    const link = { padding: '8px 16px', borderRadius: 999, font: '800 12.5px Inter, Arial', textDecoration: 'none' } as const
    if (registro) return (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 2147483647, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '8px 16px', background: '#FDE68A', color: '#1A1830', font: '700 12.5px Inter, Arial' }}>
            <span>DEMO del registro: no se crea ninguna cuenta. Usuario Mary Kay y contraseña pueden ser cualquiera.</span>
            <a href={`/cuentas.html?registro=${params.get('registro')}`} style={{ ...link, padding: '6px 14px', background: '#4E31C0', color: '#fff' }}>Empezar de nuevo</a>
        </div>
    )
    return (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 2147483647, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '10px 16px', background: '#FDE68A', color: '#1A1830', font: '700 13px Inter, Arial', boxShadow: '0 8px 24px -10px rgba(10,5,60,.5)' }}>
            <span>Estás en la DEMO: aquí no se entra con tu usuario y contraseña.</span>
            <a href={`/cuentas.html?plan=${slug(plan.name)}`} style={{ ...link, background: '#4E31C0', color: '#fff' }}>Volver a la demo ({plan.name})</a>
            <a href="/auth/sign-in" style={{ ...link, background: '#fff', color: '#4E31C0' }}>Ir a la web real para entrar con mi cuenta</a>
        </div>
    )
}

const Switcher = () => (
    <select
        aria-label="Entrar como…"
        value={slug(plan.name)}
        onChange={event => { window.location.href = `/cuentas.html?plan=${event.target.value}` }}
        style={{ position: 'fixed', bottom: 10, left: 10, zIndex: 2147483647, padding: '4px 10px', borderRadius: 999, border: 0, background: 'rgba(20,16,46,.88)', color: '#fff', font: '700 11px Inter, Arial' }}
    >
        {PLANS.map(p => <option key={p.id} value={slug(p.name)}>Simulador · {p.name}</option>)}
    </select>
)

// La app se importa DESPUÉS de instalar la API de mentira: al montar ya pide /me
import('../../App').then(({ default: App }) => {
    createRoot(document.getElementById('root')!).render(
        <BrowserRouter>
            <App />
            {!muestra && <Switcher />}
            {!muestra && <BackToDemo />}
        </BrowserRouter>,
    )
})
