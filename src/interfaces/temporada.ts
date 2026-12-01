/**
 * La temporada del año (Navidad, Año Nuevo…) tal como la manda la API en `util-data.temporada`
 * (config/temporadas.php → TemporadaService). Es EXACTAMENTE la misma que lee la app: la web sólo
 * suma `web.nivel`, qué tanto se viste la web (1 detalles · 2 nevada · 3 portada · 4 gran entrada).
 * Fuera de temporada la API manda null y la web se ve como siempre.
 */
export interface Temporada {
    clave: string
    desde: string
    hasta: string
    saludo?: string | null
    adornos?: {
        cabecera?: string | null
        asistente?: string | null
        particula?: string | null
        particulas?: string[] | null
        barra?: string | null
        avatar?: string | null
    } | null
    colores?: { fuerte?: string, cuenta?: string, anillos?: string[] } | null
    cuentas?: Array<{ fecha: string, antes: string, dia: string, icono?: string | null }>
    mensaje?: {
        clave: string
        desde?: string | null
        titulo: string
        texto: string
        firma?: string | null
        video?: string | null
        poster?: string | null
        boton?: string | null
    } | null
    web?: { nivel?: number } | null
}

