import { NewsletterSectionKeys } from '@/interfaces/common'
import { ARTIFACT_TYPES, EypleaseFile, artifactOf } from '@/interfaces/files'
import { IPost, PostArtifactType, PostTypes } from '@/interfaces/posts'
import { RectangleVerticalIcon, SquareIcon, VideoIcon } from 'lucide-react'

export const POST_MEDIA_TYPES = ARTIFACT_TYPES

export type PostMediaType = PostArtifactType

/** Orden en que se ofrecen los formatos: la vertical primero, que es la que más se publica. */
export const MEDIA_TYPE_ORDER: PostMediaType[] = [
	POST_MEDIA_TYPES.IMAGE,
	POST_MEDIA_TYPES.IMAGE_SQUARE,
	POST_MEDIA_TYPES.VIDEO,
]

export const MEDIA_TYPE_LABELS: Record<PostMediaType, string> = {
	[POST_MEDIA_TYPES.IMAGE]: 'Vertical',
	[POST_MEDIA_TYPES.IMAGE_SQUARE]: 'Cuadrada',
	[POST_MEDIA_TYPES.VIDEO]: 'Video',
}

/** El icono dice la forma del artefacto: la etiqueta y el dibujo cuentan lo mismo. */
export const MEDIA_TYPE_ICONS = {
	[POST_MEDIA_TYPES.IMAGE]: RectangleVerticalIcon,
	[POST_MEDIA_TYPES.IMAGE_SQUARE]: SquareIcon,
	[POST_MEDIA_TYPES.VIDEO]: VideoIcon,
}

/**
 * Secciones cuya vertical se enseña COMPLETA en las tarjetas, sin recortarla al marco 4:5. Las demás se recortan
 * por arriba (lo importante de una felicitación es la cara); en una LISTA eso esconde los últimos lugares.
 * Para sumar otra sección de lista, agregar aquí su llave.
 */
export const WHOLE_VERTICAL_SECTIONS: string[] = [
	/* El Top 10 de Zermat (dic-2026): los 10 lugares en una sola pieza */
	'zermat_top10_list',
]

/** ¿Esta sección enseña su vertical completa? Acepta la llave de la sección (del plan o de `newsletter_section`). */
export const showsWholeVertical = (sectionKey?: string | null): boolean =>
	!!sectionKey && WHOLE_VERTICAL_SECTIONS.includes(sectionKey.toString())

export interface PostMedia {
	image?: EypleaseFile
	imageSquare?: EypleaseFile
	video?: EypleaseFile
}

/**
 * Archivos de la publicación separados por ARTEFACTO, no por extensión.
 *
 * Separar por extensión funcionó mientras sólo había dos: uno acababa en .jpeg y el otro en
 * .mp4. Con la imagen cuadrada hay DOS archivos con la misma extensión, así que un `find`
 * por extensión se queda con el primero y el otro no se ve nunca.
 */
export const getPostMedia = (post: IPost): PostMedia => {
	const de = (artifact: PostMediaType) => post.files.find(file => artifactOf(file) === artifact)
	return {
		image: de(POST_MEDIA_TYPES.IMAGE),
		imageSquare: de(POST_MEDIA_TYPES.IMAGE_SQUARE),
		video: de(POST_MEDIA_TYPES.VIDEO),
	}
}

export const getPostMediaFile = (media: PostMedia, type: PostMediaType): EypleaseFile | undefined => {
	if (type === POST_MEDIA_TYPES.VIDEO) return media.video
	if (type === POST_MEDIA_TYPES.IMAGE_SQUARE) return media.imageSquare
	return media.image
}

/** Los formatos que la publicación tiene de verdad: una pestaña que lleva a un hueco no se ofrece. */
export const getAvailableMediaTypes = (media: PostMedia): PostMediaType[] =>
	MEDIA_TYPE_ORDER.filter(type => !!getPostMediaFile(media, type))

/** Con un solo formato se nombra; con varios el conmutador ya dice cuáles, aquí basta cuántos. */
export const getPostMediaLabel = (media: PostMedia): string | null => {
	const types = getAvailableMediaTypes(media)
	if (!types.length) return null
	return types.length === 1 ? MEDIA_TYPE_LABELS[types[0]] : `${types.length} formatos`
}

/** Tipo de media que se muestra al abrir: la vertical manda salvo que la publicación no la tenga. */
export const getDefaultMediaType = (media: PostMedia): PostMediaType =>
	getAvailableMediaTypes(media)[0] ?? POST_MEDIA_TYPES.IMAGE

/** Las publicaciones de la sección "early" se fechan por metadata, no por created_at. */
export const getPostDate = (post: IPost): Date | string =>
	post.newsletter_section?.sectionKey === NewsletterSectionKeys.EARLY && post.metadata
		? post.metadata
		: post.created_at

export const isPostSent = (post: IPost): boolean => !!post.shared_at

/**
 * Pieza que celebra algo que ACABA de pasar, no el cierre del mes.
 *
 * Viene marcada desde la API: deducirlo de `created_at` no sirve porque el día
 * que corre el lote mensual todas sus piezas son de hoy.
 */
export const isPostLive = (post: IPost): boolean => !!post.live_event_at

/** Pasó hoy — es lo que justifica el aviso, no solo que sea reciente. */
export const isLiveToday = (post: IPost): boolean => {
	if (!post.live_event_at) return false

	const event = new Date(post.live_event_at)
	if (Number.isNaN(event.getTime())) return false

	const today = new Date()
	return (
		event.getFullYear() === today.getFullYear() &&
		event.getMonth() === today.getMonth() &&
		event.getDate() === today.getDate()
	)
}

/** Algo de la pieza se está rehaciendo: mientras sea así, la lista se vuelve a pedir. */
export const isPostRegenerating = (post: IPost): boolean => !!post.is_regenerating || !!post.regenerating_formats?.length

/**
 * ¿Se está rehaciendo ESTE formato? La imagen queda en segundos y el video tarda minutos: con una
 * sola marca para toda la pieza, o el video se rehacía sin avisar o la imagen ya lista quedaba
 * tapada. Cuando la API no desglosa los formatos manda la marca de toda la pieza, como antes.
 */
export const isFormatRegenerating = (post: IPost, type: PostMediaType): boolean =>
	post.regenerating_formats?.length ? post.regenerating_formats.includes(type) : !!post.is_regenerating

/** Falta alguna imagen (segundos) y no sólo el video (minutos): decide cada cuánto se vuelve a preguntar. */
export const isImageRegenerating = (post: IPost): boolean =>
	isFormatRegenerating(post, POST_MEDIA_TYPES.IMAGE) || isFormatRegenerating(post, POST_MEDIA_TYPES.IMAGE_SQUARE)

/** Lo que se le dice mientras espera: el video avisa que tarda, para que no crea que se atoró. */
export const regeneratingLabel = (type: PostMediaType): string =>
	type === POST_MEDIA_TYPES.VIDEO ? 'Rehaciendo el video… tarda unos minutos' : 'Generando nuevo diseño…'

/** Las publicaciones de clientes de eyplease no las envía el usuario, no se marcan. */
export const canMarkPostAsSent = (post: IPost): boolean => post.type !== PostTypes.EYPLEASE_CLIENTS

/** Solo entra en la selección múltiple lo que aún se puede marcar como enviado y no tiene la imagen rehaciéndose. */
export const canSelectPost = (post: IPost): boolean =>
	canMarkPostAsSent(post) && !isPostSent(post) && !isImageRegenerating(post)

export interface PostVersionGroup {
	/** Clave estable del grupo; el id de la pieza cuando no hay versiones. */
	key: string
	/** Todas las versiones de la misma noticia, en el orden que llegaron. */
	versions: IPost[]
}

/**
 * Junta las piezas que son la MISMA noticia contada de dos formas.
 *
 * Sin esto, Círculo Rosa saca dos filas con el mismo nombre y la Directora las
 * lee como duplicado, aunque sean alternativas a propósito. Se agrupan por
 * `version_group`, que la API sólo llena cuando la subsección maneja versiones:
 * el resto de las secciones cae en grupos de uno y se comporta igual que antes.
 *
 * Se respeta el orden de aparición en vez de reordenar: la lista se pagina, y
 * mover filas al cargar más haría bailar lo que la clienta está mirando.
 */
export const groupPostVersions = (posts: IPost[]): PostVersionGroup[] => {
	const groups: PostVersionGroup[] = []
	const porClave = new Map<string, PostVersionGroup>()

	for (const post of posts) {
		const clave = post.version_group ?? post.id
		const existente = porClave.get(clave)

		if (existente) {
			existente.versions.push(post)
			continue
		}

		const grupo: PostVersionGroup = { key: clave, versions: [post] }
		porClave.set(clave, grupo)
		groups.push(grupo)
	}

	/* Dentro del grupo manda la clave de versión: la A siempre primero. El orden
	   que trae la consulta sale del id de la subsección, que es un uuid y por lo
	   tanto arbitrario — la Directora vería la A o la B según el día. */
	for (const grupo of groups) {
		grupo.versions.sort((a, b) => (a.version_key ?? '').localeCompare(b.version_key ?? ''))
	}

	return groups
}

/** Nombre del mes en español, a partir de una fecha `YYYY-MM-DD`. */
const nombreDeMes = (fecha: string): string => {
	/* Se parte la cadena en vez de pasarla a `new Date`: un `YYYY-MM-DD` se
	   interpreta como UTC y en México eso cae el día anterior, así que el día 1
	   de un mes saldría con el nombre del mes pasado. */
	const [anio, mes] = fecha.split('-').map(Number)
	if (!anio || !mes) return ''
	return new Date(anio, mes - 1, 1).toLocaleDateString('es-MX', { month: 'long' })
}

export interface PostsSection {
	key: 'live' | 'closed'
	/** Campaña con tramo propio (`group_key`); vacío en los dos tramos de siempre */
	groupKey?: string
	title: string
	posts: IPost[]
}

/**
 * Parte la lista en lo que se mueve y lo que ya cerró.
 *
 * Las dos hablan de meses distintos y con diseños distintos, y mezcladas se leen
 * como repetidas: la Directora ve dos veces a la misma consultora sin entender
 * que una es de agosto y la otra de septiembre. Separarlas con su rótulo lo
 * explica sin que nadie tenga que deducirlo.
 *
 * Lo vivo va primero porque es lo que cambia hoy. Cada tramo conserva el orden
 * en que llegó.
 */
export const splitPostsByStage = (posts: IPost[]): PostsSection[] => {
	/* Una campaña va en su propio tramo y con su nombre: «Recupera tu Círculo Rosa»
	   mezclada con las de constancia se leía como si todas fueran de recuperar. */
	const campanas: Record<string, IPost[]> = {}
	const resto = posts.filter(post => {
		if (!post.group_key) return true
		;(campanas[post.group_key] = campanas[post.group_key] || []).push(post)
		return false
	})

	const live = resto.filter(isPostLive)
	const closed = resto.filter(post => !isPostLive(post))

	const tramo = (key: PostsSection['key'], lista: IPost[], prefijo: string, sinMes: string): PostsSection => {
		/* Sólo se nombra el mes si TODAS las piezas del tramo son del mismo. Un
		   listado que mezclara dos cierres saldría rotulado con el de la primera,
		   y un rótulo que miente es peor que uno genérico.
		   Se compara sólo año-mes: la API usa el DÍA de `newsletter_date` para
		   distinguir escalones o lugares de una misma persona en el mes (día 1, 2,
		   3…), y con la fecha completa un mismo mes contaba como varios. */
		const meses = new Set(lista.map(post => (post.newsletter_date ?? '').slice(0, 7)))
		const mes = meses.size === 1 ? nombreDeMes([...meses][0]) : ''
		return { key, title: mes ? `${prefijo} ${mes}` : sinMes, posts: lista }
	}

	return [
		...(live.length > 0 ? [tramo('live', live, 'Actualizado en vivo ·', 'Actualizado en vivo')] : []),
		...Object.entries(campanas).map(([groupKey, lista]): PostsSection => ({
			key: isPostLive(lista[0]) ? 'live' : 'closed',
			groupKey,
			title: lista[0].group_label || 'Actualizado en vivo',
			posts: lista,
		})),
		...(closed.length > 0 ? [tramo('closed', closed, 'Al cierre de', 'Al cierre del mes')] : []),
	]
}
