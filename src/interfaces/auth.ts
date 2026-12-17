import { FileUrls } from "./common"
import { IPlan } from "./plans"
import { ClientRole } from "./users"

type Photo = FileUrls & {
    has_photo: boolean
    filename: string
}

/** Los términos y condiciones vigentes (versión y ligas) y si esta cuenta ya los aceptó */
export interface IAuthUserTerms {
    version: string
    url: string
    privacy_url?: string
    accepted: boolean
}

export interface IAuthUser {
    id: string
    user_id: string
    name: string
    email: string
    profile_picture: Photo | null
    account: string
    country: string
    phone: string
    client_role: ClientRole
    logotype: FileUrls | null
    on_notifications: boolean
    on_biometric_auth: boolean
    plan: IPlan
    /** Su empresa de venta directa: Mary Kay o, desde nov-2026, Zermat (`@/utils/company`). Sin el dato, Mary Kay. */
    company?: 'mary_kay' | 'zermat'
    /** Qué permite su empresa (la API: `Companies::featureMap`). Se lee con `useCompany().can()`. */
    company_features?: Partial<Record<import('@/utils/company').CompanyFeature, boolean>>
    /** Cómo nombra su empresa a su gente («grupo», «unidad»…). Se lee con `useCompany().t()`. */
    company_terms?: Partial<Record<import('@/utils/company').CompanyTerm, string>>
    /**
     * Cómo se llama cada sección de su Biblioteca en su empresa (la API: `Companies::toolsSections`; Zermat: «Invita»).
     * Se lee con `useCompany().section()`. Sin el dato, los de siempre.
     */
    company_tools_sections?: Partial<Record<import('./tools').ToolSectionTypes, { name: string, short_name: string }>>
    /** Términos y condiciones vigentes y si ya los aceptó (TermsService de la API). Sin aceptar, `TermsGate` se los pide. */
    terms?: IAuthUserTerms
    canva_connected: boolean
    template_id: string | null
    /** Hasta cuándo dura su prueba o su regalo (el de «Invitar con regalo»); null si no tiene */
    trial_ends_at?: string | null
    /**
     * Las otras cuentas de la MISMA persona (su unidad de otro país). Vacío para casi todas:
     * el selector sólo se pinta cuando hay más de una. El `id` es OPACO — no es el id de la
     * cuenta, sino el de la liga — y es lo único que entiende el endpoint de cambio.
     */
    accounts?: ILinkedAccount[]
    /** Sólo en una cuenta de soporte «ver como»: el perfil es el de la clienta que mira y no puede hacer nada por ella */
    viewing_as?: IAuthUserViewingAs | null
}

export interface IAuthUserViewingAs {
    read_only: true
    support_name: string
    support_username: string
    viewed_name: string
    /** «Viendo la cuenta de … · sólo para mirar» */
    banner: string
}

export interface ILinkedAccount {
    id: string
    account: string
    country: string
    name: string
    plan: string | null
    active: boolean
    current: boolean
}