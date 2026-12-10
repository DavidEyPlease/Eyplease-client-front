export const API_ROUTES = {
    /** Aceptar los términos y condiciones vigentes (el aviso que sale al entrar: TermsGate) */
    TERMS_ACCEPT: '/terms/accept',
    SIGN_UP: {
        GET_RECOMMENDED_PLAN: '/sign-up/recommended-plan/{plan_key}',
        VALIDATE_EMAIL: '/sign-up/validate-email',
        VALIDATE_USERNAME: '/sign-up/validate-username',
        REGISTER: '/sign-up/register',
        REQUEST_ACCESS: '/sign-up/request-access',
    },
    SIGN_IN: '/sign-in',
    LOGOUT: '/logout',
    FORGOT_PASSWORD: {
        VALIDATE_EMAIL: '/forgot-password/send-email',
        RESET_PASSWORD: '/forgot-password/reset-password',
    },
    SIGN_URL: '/files/sign-url',
    GET_FILE: '/files/download',
    CHANGE_PASSWORD: '/users/change-password',
    UPDATE_USER: '/users',
    GET_UTIL_DATA: '/util-data',
    NOTIFICATIONS: '/users/notifications',
    READ_NOTIFICATIONS: '/users/notifications/mark-as-read',
    MY_CLIENTS: {
        LIST: '/customers/client',
        CREATE: '/customers/client',
        UPDATE: '/customers/client/{id}',
        DELETE: '/customers/client/{id}',
    },
    CUSTOM_SERVICES: {
        GET_REQUEST_SERVICES: '/request-services',
        CREATE: '/request-services',
        UPDATE: '/request-services/{id}',
        REQUEST_CORRECTION: '/request-services/{id}/correction',
        GET_ACTIVITY: '/request-services/{id}/activity',
        UPLOAD_FILES: '/request-services/{id}/attachments',
        DOWNLOAD_FILE: '/request-services/{itemId}/attachments/{fileId}/download',
        GET_FILES: '/request-services/{id}/attachments',
        DELETE: '/request-services/{id}',
        DELETE_ATTACHMENT: '/request-services/{id}/attachments/{attachmentId}',
    },
    CREATE_EVENT: '/events',
    UPDATE_EVENT: '/events/{id}',
    GET_EVENTS: '/events',
    GET_EVENT_FILES: '/events/{id}/files',
    DELETE_EVENT: '/events/{id}',
    TRAININGS: {
        LIST: '/trainings',
        FILTER: '/trainings/filter',
        DETAIL: '/trainings/{id}',
        /** «Compártela con mi Unidad» (Elite y Área): GET estado, POST compartir, DELETE dejar de compartir */
        UNIT_LINK: '/trainings/{id}/unit-link',
    },
    POSTS: {
        LIST: '/posts',
        MY_BIRTHDAY: '/posts/my-birthday',
        STATS_MONTH: '/posts/stats/month',
        COVERAGE: '/posts/stats/coverage',
        MARK_AS_SENT: '/posts/{id}/sent',
        REGENERATE: '/posts/{id}/regenerate',
    },
    SPONSORED: {
        GALLERY: '/sponsored',
        GET_AUTOCOMPLETE_LIST: '/sponsored/autocomplete',
        UPDATE: '/sponsored/{id}',
    },
    SPONSORSHIP: {
        REMOVE: '/sponsorships/{id}',
        UPDATE: '/sponsorships/{id}',
    },
    TOOLS: {
        LIST: '/tools',
        SAVED: '/tools/saved',
        SAVE: '/tools/{id}/save',
        REMOVE_SAVED: '/tools/saved/{id}',
    },
    INDICATORS: {
        BUSINESS: '/indicators/business',
    },
    /** Mis Directoras (plan Nacional): el seguimiento de cada Directora de su Área */
    AREA: {
        DIRECTORS: '/area/directors',
        /** «Invítala»: la anota como su invitación (POST) */
        INVITE: '/area/directors/{id}/invite',
        /** Su invitación con foto y nombre, en JPEG (1080x1920 o 1200x630) */
        INVITATION_IMAGE: '/area/invitation-image/{format}',
        /** Pública: quién invita con un código (la página de invitación y el registro) */
        INVITER: '/invite/{code}',
    },
    CHALLENGES: {
        LIST: '/challenges',
        SUGGESTIONS: '/challenges/suggestions',
        DETAIL: '/challenges/{id}',
        AWARD: '/challenges/{id}/awards',
    },
    REPORTS: {
        PREFERENCES: '/reports/preferences',
        /* La data cruda de cada sección (la misma del PDF), sin diseño */
        UNITY: '/reports/unity',
        /* El boletín dinámico (el cierre del mes contado cómo pasó) y lo que la Directora decide de él */
        BOLETIN_DINAMICO: '/reports/boletin-dinamico',
        BOLETIN_DINAMICO_AJUSTES: '/reports/boletin-dinamico/ajustes',
        /** Su liga para compartirlo con su unidad: GET (la de ese mes), POST (compartir), DELETE (dejar de compartir) */
        BOLETIN_DINAMICO_LIGA: '/reports/boletin-dinamico/liga',
        /* El boletín nacional interactivo y el mensaje de la Directora Nacional para su junta */
        BOLETIN_NACIONAL: '/reports/boletin-nacional',
        BOLETIN_NACIONAL_AJUSTES: '/reports/boletin-nacional/ajustes',
        /** Directoras adoptivas del boletín nacional: POST agrega (o edita con id, con su foto) y DELETE quita. */
        BOLETIN_NACIONAL_ADOPTIVAS: (id?: string) => `/reports/boletin-nacional/adoptivas${id ? `/${id}` : ''}`,
        NATIONAL: '/reports/national',
        LIST_UPLOADS: '/reports/uploads',
        UPLOAD: '/reports/upload',
        GENERATE_REPORT_PDF: '/reports/generate-pdf/{templateId}/{reportType}',
        GENERATE_REPORT_PPTX: '/reports/generate-pptx/{templateId}/{reportType}',
        GENERATE_ANNUAL_REPORT: '/reports/generate-annual-report',
        /** Su contraseña de InTouch: GET dice si ya la tiene (y con qué cuenta entra el robot); PUT la guarda cifrada */
        INTOUCH: '/reports/intouch',
    },
    CHAT: {
        SEND_SERVICES_MESSAGE: '/chat/services',
        CONVERSATIONS: '/chat/conversations',
        CONVERSATION_MESSAGES: '/chat/conversations/{id}/messages',
        DELETE_CONVERSATION: '/chat/conversations/{id}',
    },
    /** «Invite a una Directora»: su liga para recomendar y a quién ha recomendado */
    REFERRALS: {
        MINE: '/referrals/mine',
    },
    BILLING: {
        OVERVIEW: '/billing/overview',
        PAYMENTS: '/billing/payments',
        UPLOAD_RECEIPTS: '/billing/receipts',
        CARD_CHECKOUT: '/billing/card-checkout',
        CARD_AUTOMATION: '/billing/card-automation',
        /** Subir de plan con tarjeta: cuánto cuesta hoy (GET ?plan=), la liga de pago (POST) y la confirmación al volver */
        PLAN_UPGRADE: '/billing/plan-upgrade',
        PLAN_UPGRADE_CONFIRM: '/billing/plan-upgrade/confirm',
        /** Contratar el Plan Standard de consultora con tarjeta (cotiza, abre Stripe) y confirmarlo al volver */
        STANDARD: '/billing/standard',
        STANDARD_CONFIRM: '/billing/standard/confirm',
        /** Cancelar su Standard (sigue hasta el fin del mes que pagó) o reanudarlo antes de ese día */
        STANDARD_CANCEL: '/billing/standard/cancel',
        STANDARD_RESUME: '/billing/standard/resume',
        /** Pagar sus meses en OXXO o por transferencia SPEI (ficha nueva) y ver cómo va una (pregunta a Stripe) */
        CASH_PAYMENT: '/billing/cash-payment',
        CASH_PAYMENT_ITEM: '/billing/cash-payment/{id}',
    },
    /** «Tu estrategia» (plan Standard de consultora): su estrategia del mes, su inventario y lo que vende a sus clientas */
    CONSULTANT: {
        STRATEGY: '/consultant/strategy',
        /** Una lámina de su estrategia con su logo (JPEG; pide sesión) */
        STRATEGY_IMAGE: '/consultant/strategy/images/{key}',
        /** «Compartí estas láminas» (`{ keys, piece }`; API del banco de imágenes): silenciosa, la API anota una vez por imagen y día */
        STRATEGY_SHARES: '/consultant/strategy/shares',
        INVENTORY: '/consultant/inventory',
        /** «Ya lo revisé»: su revisión de una sola vez */
        INVENTORY_REVIEW: '/consultant/inventory/review',
        /** Agregar algo que no sale en sus pedidos */
        INVENTORY_ITEMS: '/consultant/inventory/items',
        /** «Agrega lo que tienes»: varios productos de una vez (`{ items: [...] }`) */
        INVENTORY_ITEMS_BATCH: '/consultant/inventory/items/batch',
        /**
         * La lista de productos de Mary Kay de su país para agregar a mano: `?q=` (mín. 2 letras) busca; sin `q`, lo más
         * pedido (con `?category=piel|maquillaje|fragancia|cuerpo`, lo más pedido de esa categoría)
         */
        INVENTORY_CATALOG: '/consultant/inventory/catalog',
        /** Corregir «te quedan» de un producto */
        INVENTORY_ITEM: '/consultant/inventory/items/{sku}',
        /** «Ya me compró»: lista paginada (con `client_customer_id`, la de una clienta) y anotar */
        SALES: '/consultant/sales',
        SALE: '/consultant/sales/{id}',
    },
    /** «Invitar con regalo», lado de la Directora: su unidad con cada invitación, la de una consultora y «ya la mandé» */
    UNIT: {
        /** El directorio de su unidad (el de la app): de aquí sale el sexo de cada consultora */
        PEOPLE: '/unit/people',
        INVITATIONS: '/unit/invitations',
        INVITATION_SENT: '/unit/invitations/{id}/sent',
        /** La imagen de la invitación (JPEG 1080×1350; pide sesión) */
        INVITATION_IMAGE: '/unit/invitations/{id}/image',
    },
    /** La página del regalo de la consultora (sin sesión, por el token de su liga) y activarlo con su cuenta */
    /** La liga del boletín interactivo de una Directora: pública, sólo para ver */
    BOLETIN_PUBLICO: '/boletin-publico/{token}',
    /** La presentación que una Directora compartió con su Unidad: pública */
    CAPACITACION_PUBLICA: {
        SHOW: '/capacitacion-publica/{token}',
        ABRIR: '/capacitacion-publica/{token}/abrir',
    },
    GIFTS: {
        SHOW: '/gifts/{token}',
        OPEN: '/gifts/{token}/open',
        CLAIM: '/gifts/{token}/claim',
    },
    VERIFICATION_TEMPORARY_CODE: '/verification-temporary-code',
    DASHBOARD: '/dashboard',
    CANVA: {
        AUTHORIZE: '/canva/authorize',
        DISCONNECT: '/canva/disconnect',
    }
}