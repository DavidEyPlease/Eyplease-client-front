// SÓLO DEV: la temporada en el simulador de la web (temporada.html). Copia en JS de lo que hace la API
// (config/temporadas.php + TemporadaService::actual) para poder «ser» cualquier día sin tocar la API:
//   cuentas.html?plan=elite&nivel=4&fecha=2026-12-24
// `nivel` = `web.nivel` (lo único que la web suma a la temporada de la app). Si cambian las temporadas de la API, cambiar aquí.

const BASE = '/temporadas'

const LISTA = [
    {
        clave: 'navidad', desde: '12-01', hasta: '12-25', saludo: 'Felices fiestas',
        adornos: { cabecera: 'navidad/guirnalda.svg', asistente: 'navidad/gorro.svg', particula: 'navidad/copo.svg', barra: 'navidad/nieve-barra.svg', avatar: 'navidad/gorro.svg' },
        colores: { fuerte: '#b3122e', anillos: ['#e23b4e', '#f5c451', '#2f9e63'] },
        cuentas: [{ fecha: '12-25', antes: 'para Navidad', dia: '¡Feliz Navidad!', icono: 'navidad/arbolito.svg' }],
        mensaje: {
            desde: '12-24', titulo: '¡Feliz Navidad!',
            texto: 'Hola, {nombre}:\nGracias por dejarnos acompañarte este año a ti y a tu equipo. Cada reconocimiento que compartiste y cada reto que pusiste fueron tuyos; nosotros sólo pusimos la herramienta.\nDisfruta estos días con los tuyos. Te deseamos una Navidad llena de paz.',
            firma: 'David y el equipo de Eyplease+',
        },
    },
    {
        clave: 'ano-nuevo', desde: '12-26', hasta: '01-06', saludo: 'Feliz {anio}',
        adornos: { cabecera: 'ano-nuevo/guirnalda.svg', asistente: 'ano-nuevo/gorro.svg', particulas: ['ano-nuevo/confeti-oro.svg', 'ano-nuevo/confeti-plata.svg', 'ano-nuevo/confeti-rosa.svg', 'ano-nuevo/confeti-serpentina.svg'], barra: 'ano-nuevo/barra.svg', avatar: 'ano-nuevo/gorro.svg' },
        colores: { fuerte: '#8a6a1f', cuenta: '#2a2433', anillos: ['#f5c451', '#cfd5e2', '#221d2b'] },
        cuentas: [
            { fecha: '01-01', antes: 'para {anio}', dia: '¡Feliz {anio}!', icono: 'ano-nuevo/fuegos.svg' },
            { fecha: '01-06', antes: 'para el Día de Reyes', dia: '¡Feliz Día de Reyes!', icono: 'ano-nuevo/fuegos.svg' },
        ],
        mensaje: {
            desde: '12-31', titulo: '¡Feliz {anio}!',
            texto: 'Hola, {nombre}:\nCerramos el año agradecidos contigo. Todo lo que construiste en estos meses es la base de lo que viene.\nQue {anio} te traiga metas cumplidas, un equipo que crece y tiempo para lo que más quieres.',
            firma: 'David y el equipo de Eyplease+',
        },
    },
]

const dos = (n: number) => String(n).padStart(2, '0')
const iso = (d: Date) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
const fechaDe = (anio: number, md: string) => new Date(`${anio}-${md}T00:00:00`)
const url = (ruta?: string | null) => (ruta ? `${BASE}/${ruta}` : null)

/** La vuelta de esa temporada que corresponde a hoy (las que cruzan el año, como Año Nuevo) */
const ventana = (desde: string, hasta: string, hoy: Date) => {
    const inicio = fechaDe(hoy.getFullYear(), desde)
    const fin = fechaDe(hoy.getFullYear(), hasta)
    if (fin < inicio) {
        const finMas2 = new Date(fin); finMas2.setDate(finMas2.getDate() + 2)
        if (hoy < finMas2) inicio.setFullYear(inicio.getFullYear() - 1)
        else fin.setFullYear(fin.getFullYear() + 1)
    }
    return [inicio, fin] as const
}

/** Lo mismo que manda `util-data.temporada` ese día (o null), más `web.nivel` */
export const temporadaDemo = (nivel: number) => {
    if (!nivel) return null
    const ahora = new Date()
    const hoy = fechaDe(ahora.getFullYear(), `${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`)
    for (const t of LISTA) {
        const [desde, hasta] = ventana(t.desde, t.hasta, hoy)
        if (hoy < desde || hoy > hasta) continue
        const conAnio = (s: string | undefined, anio: number) => (s ?? '').replace(/\{anio\}/g, String(anio))
        const cuentas = t.cuentas.map(c => {
            const f = fechaDe(desde.getFullYear(), c.fecha)
            if (f < desde) f.setFullYear(f.getFullYear() + 1)
            return { fecha: iso(f), antes: conAnio(c.antes, f.getFullYear()), dia: conAnio(c.dia, f.getFullYear()), icono: url(c.icono) }
        }).sort((a, b) => a.fecha.localeCompare(b.fecha))
        const m = t.mensaje
        const dm = fechaDe(desde.getFullYear(), m.desde)
        if (dm < desde) dm.setFullYear(dm.getFullYear() + 1)
        const adornos = Object.fromEntries(Object.entries(t.adornos).map(([k, v]) => [k, Array.isArray(v) ? v.map(url) : url(v)]))
        return {
            clave: `${t.clave}-${desde.getFullYear()}`,
            desde: iso(desde), hasta: iso(hasta),
            saludo: conAnio(t.saludo, hasta.getFullYear()),
            adornos, colores: t.colores, cuentas,
            mensaje: { clave: `${t.clave}-${desde.getFullYear()}-mensaje`, desde: iso(dm), titulo: conAnio(m.titulo, hasta.getFullYear()), texto: conAnio(m.texto, hasta.getFullYear()), firma: m.firma, video: null, poster: null, boton: null },
            web: { nivel },
        }
    }
    return null
}

/**
 * «Ser» otro día (`&fecha=2026-12-28`): mueve el reloj de toda la página, así la web entera (la fecha
 * de Hoy, la cuenta regresiva, qué temporada toca) se comporta como ese día. Va antes de cargar la web.
 */
export const fijarFecha = (fecha: string | null) => {
    if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return
    const Real = Date
    const offset = new Real(`${fecha}T11:30:00`).getTime() - Real.now()
    class Fingida extends Real {
        constructor(...args: unknown[]) {
            if (args.length === 0) super(Real.now() + offset)
            else super(...(args as [string]))
        }
        static now() { return Real.now() + offset }
    }
    ;(window as unknown as { Date: DateConstructor }).Date = Fingida as unknown as DateConstructor
}
