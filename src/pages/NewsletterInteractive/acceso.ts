import { APP_ROUTES } from '@/constants/app'
import type { IUser } from '@/interfaces/users'
import { companyCan } from '@/utils/company'

/** El boletín dinámico viene en los planes Elite y Nacional (David, 22-oct-2026). La API pide lo mismo. */
const PLANES = ['elite', 'national']

/**
 * Para probar algo nuevo con Directoras reales antes de abrirlo: sólo estas cuentas lo ven (el bloque «Nuevo», la
 * página, el formato «Interactivo» y el aviso). `null` = todas las de su plan. Abierto a todas el 22-oct-2026 (David:
 * «ya es momento de abrirla a todas»); la cuenta de prueba fue la 028616.
 */
const CUENTAS_DE_PRUEBA = null as string[] | null

export { MES_DEL_EJEMPLO } from './pieles'
import { esPiel, type Piel } from './pieles'

/** Y su empresa tiene boletín CON reportes de InTouch (utils/company): a otra empresa no se le ofrece el de Mary Kay ni con
    candado. Zermat tiene boletín desde el 28-nov-2026, pero el suyo sale de su portal y no tiene versión interactiva. */
const lanzado = (user?: IUser | null): boolean =>
    companyCan(user as Parameters<typeof companyCan>[0], 'newsletter')
    && companyCan(user as Parameters<typeof companyCan>[0], 'portal')
    && (import.meta.env.DEV || CUENTAS_DE_PRUEBA === null || (!!user?.account && CUENTAS_DE_PRUEBA.includes(user.account)))

export const planConBoletinDinamico = (user?: IUser | null): boolean =>
    !!user?.plan?.plan_key && PLANES.includes(user.plan.plan_key)

export const puedeVerBoletinDinamico = (user?: IUser | null): boolean => planConBoletinDinamico(user) && lanzado(user)

/** A las de los demás planes se les enseña con candado y con la unidad de ejemplo, para que sepan que existe. */
export const ofrecerBoletinDinamico = (user?: IUser | null): boolean => !!user && !planConBoletinDinamico(user) && lanzado(user)

/** La plantilla que trae versión interactiva: su número dice su piel («Plantilla 11 - Navideña» → p11) y vale si esa piel
    existe (`PIELES`, con sus piezas en public/boletin/<piel>). Una plantilla nueva con piel llega sola a la página Boletín. */
export const pielDePlantilla = (nombre?: string | null): Piel | null => {
    const numero = nombre?.match(/\b(\d+)\b/)?.[1]
    const piel = numero ? `p${numero}` : null
    return esPiel(piel) ? piel : null
}

/** «Lo quiero en mi unidad»: directo a subir al Plan Elite (paga con tarjeta y se le abre en ese momento). */
export const LIGA_LO_QUIERO = `${APP_ROUTES.HOME.PLAN_UPGRADE}?plan=elite`

/** El boletín NACIONAL interactivo viene sólo en el plan Nacional. La API pide lo mismo. */
const PLANES_NACIONAL = ['national']

/** Para probarlo con cuentas reales antes de abrirlo: sólo estas lo ven. `null` = todas las Nacionales. Abierto a todas el
 *  26-oct-2026 (David: «ya lo revisé, colócalo para las demás»); la cuenta de prueba fue la 028616. */
const CUENTAS_DE_PRUEBA_NACIONAL = null as string[] | null

export const puedeVerBoletinNacional = (user?: IUser | null): boolean =>
    !!user?.plan?.plan_key && PLANES_NACIONAL.includes(user.plan.plan_key)
    && (import.meta.env.DEV || CUENTAS_DE_PRUEBA_NACIONAL === null || (!!user.account && CUENTAS_DE_PRUEBA_NACIONAL.includes(user.account)))
