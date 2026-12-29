/**
 * Las pieles del boletín interactivo, en UN solo lugar (30-nov-2026). Las usan la página de la Directora, la liga pública
 * (`/b/{token}`) y el visor de la app (`boletin-visor.html`): la app del teléfono ya NO trae pieles; pinta el visor de la
 * web, así que una plantilla nueva sólo se agrega aquí (y su arte en `public/boletin/<piel>`), sin publicar otra versión
 * de la app. David, 30-nov: «quiero no tener que estar subiendo versiones para un tema de boletín».
 *
 * Para agregar una piel: su clave en `Piel`, sus piezas de arranque en `PIEZAS` (lo primero que se ve, para precargar),
 * su mes en `pielDelMes`, si es clara u oscura en `TONO`, y su estructura y estilo en `dinamico/plantilla.ts` y `dinamico/estilo.css`.
 */
import type { Piel } from './dinamico/plantilla'

export type { Piel }

export const PIELES: Piel[] = ['p9', 'p10', 'p11', 'p12']

/** La unidad de ejemplo es el cierre de septiembre de 2026 (piel de la Plantilla 9). */
export const MES_DEL_EJEMPLO = '2026-09'

/** Lo primero que se ve de cada piel: las piezas de la portada y del Cuadro de Honor. */
export const PIEZAS: Record<Piel, string[]> = {
    p9: ['kit-titulo', 'kit-honor', 'kit-joya', 'kit-marco', 'kit-silueta'],
    p10: ['portada_titulo', 'portada_filete', 'honor_linea1', 'honor_linea2', 'honor_emblema'],
    p11: ['portada_titulo', 'honor_titulo', 'honor_emblema', 'adorno_cortina', 'adorno_copos'],
    p12: ['portada_titulo', 'honor_titulo', 'honor_emblema', 'abanico', 'columna'],
}

/** La piel es la plantilla del mes de los datos: la 9 («CELEBRA») hasta septiembre; la 10 («Papel en relieve») sale en
 *  noviembre, con el boletín de octubre; la 11 («Navideña», Blanco Perla) en diciembre, con el de noviembre; la 12 («Ovación») en enero, con el de
 *  diciembre. */
export const pielDelMes = (yearMonth: string): Piel => (yearMonth >= '2026-12' ? 'p12' : yearMonth >= '2026-11' ? 'p11' : yearMonth >= '2026-10' ? 'p10' : 'p9')

/** Si la piel es clara u oscura: la app pinta su barra de abajo (Secciones, Presentar, Compartir) a juego. */
export const TONO: Record<Piel, 'claro' | 'oscuro'> = { p9: 'oscuro', p10: 'oscuro', p11: 'claro', p12: 'oscuro' }

export const esPiel = (valor: unknown): valor is Piel => typeof valor === 'string' && (PIELES as string[]).includes(valor)

/** El fondo de la piel que lo lleva aparte (la 9), en su versión vertical u horizontal. */
export const fondoDe = (piel: Piel, vertical: boolean): string[] => (piel === 'p9' ? [vertical ? 'kit-fondo-v' : 'kit-fondo-h'] : [])
