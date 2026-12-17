import { MenuItem, MenuKeys } from "@/interfaces/common"
import { PermissionKeys } from "@/interfaces/permissions"
import { MainPostSectionTypes } from "@/interfaces/posts"
import { UserRequestStatusTypes } from "@/interfaces/requestService"
import { ToolSectionTypes } from "@/interfaces/tools"
import { TrainingCategoryTypes, TrainingFilterTypes } from "@/interfaces/trainings"

export const APP_ROUTES = {
    AUTH: {
        SIGN_UP: '/auth/sign-up',
        SIGN_IN: '/auth/sign-in',
        FORGOT_PASSWORD: '/auth/forgot-password',
        FORGOT_PASSWORD_VERIFICATION_CODE: '/auth/forgot-password/verification-code',
        CHANGE_PASSWORD: '/auth/change-password',
        SUCCESS_REGISTER: '/auth/success-register',
        PENDING_REVIEW: '/auth/pending-review',
    },
    HOME: {
        INITIAL: '/dashboard',
        NEWSLETTER: '/newsletter',
        NEWSLETTER_INTERACTIVE: '/newsletter/interactivo',
        /** El boletín nacional interactivo (plan Nacional): el cierre del Área para la junta */
        NEWSLETTER_NATIONAL: '/newsletter/nacional',
        /** Subir de plan pagando con tarjeta (`?plan=elite`); Stripe regresa aquí con `&sesion=` o `&cancelado=1` */
        PLAN_UPGRADE: '/subir-de-plan',
        /** Contratar el Plan Standard («Tu estrategia») con tarjeta; Stripe regresa aquí con `?sesion=` o `?cancelado=1` */
        PLAN_STANDARD: '/plan-standard',
        PROFILE: '/profile',
        GALLERY: '/gallery',
        MY_CLIENTS: '/my-clients',
    },
    TRAININGS: {
        LIST: '/trainings',
        FILTER: '/trainings/:sectionKey/filter',
        WEB: '/trainings/:id/presentacion',
    },
    POSTS: {
        LIST: '/posts',
    },
    REPORTS: '/reports',
    INDICATORS: '/indicators',
    MY_UNIT: '/my-unit',
    /** Mis Directoras (plan Nacional): cómo va el seguimiento de cada Directora de su Área */
    MY_DIRECTORS: '/my-directors',
    /** La página del regalo de una consultora («Invitar con regalo»): pública, la abre con la liga que le mandó su Directora */
    GIFT: '/regalo/:token',
    /** El boletín interactivo que una Directora compartió con su unidad: público, sólo para ver */
    BOLETIN_PUBLICO: '/b/:token',
    /** La presentación que una Directora (Elite o Área) compartió con su Unidad: pública, la abre la consultora sin cuenta */
    UNIDAD: '/u/:token',
    UNIDAD_REGISTRO: '/u/:token/registro',
    /** «Tu estrategia» de la consultora (plan Standard) y su inventario */
    STRATEGY: '/tu-estrategia',
    INVENTORY: '/tu-inventario',
    HELP_CENTER: '/help-center',
    PAYMENTS_AND_BILLS: '/payments-and-bills',
    CHANGE_PASSWORD: '/change-password',
    FAQ: '/faq',
    HELP_VIDEOS: '/help-videos',
    NEWS: '/news',
    NEWS_BY_SECTION: '/news/:filter',
    TOOLS: '/tools',
    SERVICES: '/services',
    EVENTS: '/events',
    SUBSCRIPTION: '/subscription',
    CUSTOM_DETAIL: '/custom-detail',
    EVENT_DETAIL: '/event-detail/:id',
    EVENT_DETAIL_ONLINE: '/event-detail-online',
    CREATE_EVENT: '/create-event',
    NEW_CONSULTING: '/new-consulting-gallery',
}

export const SESSION_KEY = 'eyWebPleaseToken'
/** Páginas que se abren sin sesión (fuera de /auth): sin cuenta, no se manda al acceso. La del regalo, la liga del boletín y la de la presentación para la Unidad */
export const PUBLIC_PREFIXES = ['/regalo/', '/b/', '/u/']
export const isPublicPath = (pathname: string) => PUBLIC_PREFIXES.some(prefix => pathname.startsWith(prefix))
/** El regalo que quería activar quien ya tenía cuenta: al entrar, se le regresa a su página */
export const PENDING_GIFT_KEY = 'eyplease:regalo'
/** La página que pidió sin sesión (una liga del bot o de un correo, p. ej. `/tu-estrategia?conectar=1`): al entrar regresa ahí */
export const RETURN_AFTER_LOGIN_KEY = 'eyplease:volver'

/**
 * Sólo rutas internas de la app (nada de otro dominio ni de las pantallas de acceso). La raíz tampoco: no es una
 * pantalla, y «regresar» ahí al entrar dejaba la página en blanco en vez de llevarla a «Hoy» (25-nov-2026).
 */
export const safeReturnPath = (path: string | null | undefined): string | null =>
    path && path.startsWith('/') && !path.startsWith('//') && !path.startsWith('/auth') && !/^\/(?:[?#]|$)/.test(path)
        ? path
        : null
/** Lo que se acaba de activar, para el aviso de bienvenida en «Tu estrategia» (una sola vez) */
export const GIFT_WELCOME_KEY = 'eyplease:regalo-activo'
/** Nombre de quien acaba de cerrar sesión: el acceso lo lee una vez para despedirla */
export const FAREWELL_KEY = 'eyplease:farewell'

export const SIDEBAR_ITEMS: MenuItem[] = [
    {
        key: MenuKeys.HOME,
        path: APP_ROUTES.HOME.INITIAL,
        label: 'Inicio',
        icon: 'home',
    },
    {
        key: MenuKeys.GALLERY,
        label: 'Galería',
        path: APP_ROUTES.HOME.GALLERY,
        requiredPermission: true,
        permissionKeys: [PermissionKeys.GALLERY],
        icon: 'gallery',
    },
    {
        key: MenuKeys.TOOLS,
        label: 'Biblioteca',
        path: APP_ROUTES.TOOLS,
        requiredPermission: true,
        permissionKeys: [PermissionKeys.TOOLS],
        icon: 'tools',
    },
    {
        key: MenuKeys.POSTS,
        label: 'Publicaciones',
        path: APP_ROUTES.POSTS.LIST,
        requiredPermission: true,
        permissionKeys: [PermissionKeys.POSTS],
        icon: 'posts',
    },
    {
        key: MenuKeys.SERVICES,
        label: "Servicios",
        path: APP_ROUTES.SERVICES,
        icon: 'services',
        requiredPermission: true,
        permissionKeys: [PermissionKeys.SERVICES, PermissionKeys.EVENTS],
    },
    {
        key: MenuKeys.MY_CLIENTS,
        label: "Mis clientes",
        path: APP_ROUTES.HOME.MY_CLIENTS,
        icon: 'myClients',
        requiredPermission: true,
        permissionKeys: [PermissionKeys.MY_CLIENTS]
    },
    {
        key: MenuKeys.TRAININGS,
        label: "Entrenamientos",
        path: APP_ROUTES.TRAININGS.LIST,
        icon: 'training',
        requiredPermission: true,
        permissionKeys: [PermissionKeys.TRAININGS]
    },
    {
        key: MenuKeys.UPLOAD_REPORTS,
        label: "Reportes",
        path: APP_ROUTES.REPORTS,
        icon: 'reports',
        requiredPermission: true,
        permissionKeys: [PermissionKeys.REPORTS_UPLOAD]
    },
]

/* Chips suaves del rediseño: cada estado con color propio (antes Pendiente y En proceso compartían el warning) */
export const MAP_USER_REQUEST_STATUS: Record<UserRequestStatusTypes, { label: string; classes: string, bgBorder: string }> = {
    [UserRequestStatusTypes.UNASSIGNED]: {
        label: 'Pendiente',
        classes: 'border-amber-200 bg-amber-50 text-amber-700',
        bgBorder: 'bg-amber-500',
    },
    [UserRequestStatusTypes.IN_PROGRESS]: {
        label: 'En proceso',
        classes: 'border-primary/25 bg-primary/[0.07] text-primary',
        bgBorder: 'bg-primary',
    },
    [UserRequestStatusTypes.COMPLETED]: {
        label: 'Entregado',
        classes: 'border-emerald-200 bg-emerald-50 text-emerald-700',
        bgBorder: 'bg-emerald-500',
    },
    [UserRequestStatusTypes.PENDING_CORRECTION]: {
        label: 'En corrección',
        classes: 'border-rose-200 bg-rose-50 text-rose-700',
        bgBorder: 'bg-rose-500',
    },
    [UserRequestStatusTypes.READY_FOR_REVIEW]: {
        label: 'Para revisión',
        classes: 'border-teal-200 bg-teal-50 text-teal-700',
        bgBorder: 'bg-teal-500',
    },
    [UserRequestStatusTypes.READY_FOR_PUBLISH]: {
        label: 'Publicada',
        classes: 'border-blue-200 bg-blue-50 text-blue-700',
        bgBorder: 'bg-blue-500',
    }
}

export const EVENT_TYPES_LABEL = {
    online: 'Online',
    presential: 'Presencial',
}

export const TRANSLATE_MAP_CATEGORIES = {
    [TrainingCategoryTypes.SALES]: 'Ventas',
    [TrainingCategoryTypes.MARKETING]: 'Marketing',
    [TrainingFilterTypes.ALL]: 'Todos',
    [TrainingFilterTypes.RECENT]: 'Recientes',
}

export const MAP_STATUS_USER_REQUEST_SERVICES = {
    [UserRequestStatusTypes.UNASSIGNED]: 'Pendiente',
    [UserRequestStatusTypes.IN_PROGRESS]: 'En proceso',
    [UserRequestStatusTypes.READY_FOR_REVIEW]: 'Revisión',
    [UserRequestStatusTypes.READY_FOR_PUBLISH]: 'Publicado',
    [UserRequestStatusTypes.COMPLETED]: 'Entregado',
    [UserRequestStatusTypes.PENDING_CORRECTION]: 'En corrección',
}

/**
 * Los nombres de siempre de las secciones de la Biblioteca. Son el RESPALDO: el nombre que ve cada clienta lo manda la API
 * por empresa en `/me` (`company_tools_sections`; Zermat: «Invita») y se lee con `useCompany().section()`.
 */
export const MAP_TOOLS_SECTIONS: Record<ToolSectionTypes, string> = {
    [ToolSectionTypes.STAY_INFORMED]: 'Entérate Ya',
    [ToolSectionTypes.EXPLAIN]: 'Historia en Redes Sociales',
    [ToolSectionTypes.LEARN]: 'Publicación de Redes Sociales',
    [ToolSectionTypes.PROPOSALS]: 'Propuestas',
    [ToolSectionTypes.PRODUCTS]: 'Productos',
    [ToolSectionTypes.GET_STARTED]: 'Inicia',
}

/** Los cortos, los de la app: en un anillo de Novedades no cabe «Publicación de Redes Sociales». También son respaldo. */
export const MAP_TOOLS_SECTIONS_SHORT: Record<ToolSectionTypes, string> = {
    [ToolSectionTypes.PROPOSALS]: 'Propuestas',
    [ToolSectionTypes.PRODUCTS]: 'Productos',
    [ToolSectionTypes.GET_STARTED]: 'Inicia',
    [ToolSectionTypes.STAY_INFORMED]: 'Entérate Ya',
    [ToolSectionTypes.LEARN]: 'Publicaciones',
    [ToolSectionTypes.EXPLAIN]: 'Historias',
}

export const MAP_MAIN_POSTS_SECTIONS = {
    [MainPostSectionTypes.CLIENTS]: 'Clientes',
    [MainPostSectionTypes.DIRECTORS]: 'Directoras',
    [MainPostSectionTypes.UNITY]: 'Unidad',
}

export const BROWSER_EVENTS = {
    CUSTOMER_CLIENTS_LIST_UPDATED: 'customer-clients-list-updated',
    GALLERY_LIST_UPDATED: 'gallery-list-updated',
    POSTS_LIST_UPDATED: 'posts-list-updated',
    UPLOAD_REPORT: 'upload-report',
    CLEAR_FILE_UPLOADER: 'clear-file-uploader',
    /** La API respondió 403 por atraso en el pago (lo emite el servicio HTTP). */
    BILLING_RESTRICTED: 'billing-restricted',
}

/** Códigos con los que la API cierra funciones o la cuenta por atraso en el pago. */
export const BILLING_ERROR_CODES = {
    FEATURE_RESTRICTED: 'BILLING_FEATURE_RESTRICTED',
    ACCOUNT_BLOCKED: 'ACCOUNT_BLOCKED_BY_BILLING',
} as const

/**
 * Cuentas a las que no se les muestra nada de facturación: ni el estado de cobro
 * ni el acceso a pagos y facturas. Su cobro se lleva por fuera de la app.
 *
 * `186234MX` es la unidad de COLOMBIA de una Directora que también tiene la de México
 * (`186234`, esa sí paga y ve todo): no se le cobra por estar abriéndonos ese mercado. Sin día de
 * pago no se le genera ningún cobro, pero la pantalla seguiría anunciándole el precio del plan
 * «MX$…» —el importe sale del plan y la moneda está fija en MXN (`BillingService::overview`)—, y
 * eso en su cuenta colombiana no significa nada. Va aquí, y no en la de México, porque el
 * interruptor es por NÚMERO de cuenta: al cambiar de país cambia el número.
 */
export const BILLING_EXCLUDED_ACCOUNTS = ['028616', '186234MX']

export const TRANSPARENT_SHIELD = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="