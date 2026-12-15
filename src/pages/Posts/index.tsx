import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import RestrictedSectionNotice from '@/components/billing/enforcement/RestrictedSectionNotice'
import { useBillingEnforcement } from '@/components/billing/enforcement/context'
import { API_ROUTES } from '@/constants/api'
import useInfiniteListQuery from '@/hooks/useInfiniteListQuery'
import { BillingRestrictedFeature } from '@/interfaces/billing'
import { IPost, IPostsFilters, MainPostSectionTypes, PostSectionTypes } from '@/interfaces/posts'
import { usePostsStore } from '@/store/posts'
import { groupPostVersions, isImageRegenerating, isPostRegenerating } from './lib'
import FilterPosts from './components/FilterPosts'
import PostsHeader from './components/PostsHeader'
import PostsTray from './components/PostsTray'
import usePostSections from './hooks/usePostSections'
import useSectionPosts from '@/pages/Hoy/hooks/useSectionPosts'

/** Ritmo del sondeo mientras haya regeneraciones: las imágenes salen rápido, los videos tardan mucho más. */
const REGENERATE_POLL_MS = 4000
const REGENERATE_VIDEO_POLL_MS = 25000

/** Secciones que son publicaciones de cumpleaños: las que cierra la escalada por atraso. */
const BIRTHDAY_SECTIONS: string[] = [
	PostSectionTypes.BIRTHDAYS,
	PostSectionTypes.NATIONAL_BIRTHDAYS,
	PostSectionTypes.CUSTOMER_BIRTHDAYS,
	/* El cumpleaños de Zermat (26-nov-2026) */
	'zermat_birthday',
]
const isBirthdaySection = (section: PostSectionTypes) => BIRTHDAY_SECTIONS.includes(section.toString())

const PostsPage = () => {
	const { filters, setFilters, getListQueryKey, regeneratingArtifacts } = usePostsStore(state => state)
	const [pollInterval, setPollInterval] = useState<number | false>(false)

	const mainSection = filters.post_type as MainPostSectionTypes
	const { mainSections, sections, getDefaultSection } = usePostSections(mainSection)

	const { isFeatureRestricted, requestFeature } = useBillingEnforcement()
	/* Con cumpleaños cerrados no se pide la lista: la API respondería 403 igual */
	const birthdaysRestricted = isFeatureRestricted(BillingRestrictedFeature.BIRTHDAY_POSTS) && isBirthdaySection(filters.section)

	/* Un aviso abre su sección (`/posts?section=…&mainSection=…`, lo arma `Notifications/destino.ts`). El ámbito, el que
	   traiga el aviso si esa sección está ahí; si no, el primero del plan que la tenga. Se aplica y se quita de la
	   dirección: así el mismo aviso, tocado otra vez, vuelve a abrirla aunque ella haya cambiado de sección. Una sección
	   que su plan no tiene se ignora y Publicaciones abre como siempre. Mientras esté en la dirección, los dos efectos de
	   abajo no eligen sección por su cuenta. */
	const [searchParams, setSearchParams] = useSearchParams()
	const requestedSection = searchParams.get('section')
	const [sectionPicked, setSectionPicked] = useState(false)
	useEffect(() => {
		if (!requestedSection || !mainSections.length) return
		const hasIt = (scope: string | null) => !!scope && !!mainSections
			.find(access => access.permission_key.toString() === scope)?.custom_permissions
			?.some(section => section.key.toString() === requestedSection)
		const requestedScope = searchParams.get('mainSection')
		const scope = hasIt(requestedScope) ? requestedScope : mainSections.map(access => access.permission_key.toString()).find(hasIt)
		if (scope) {
			setFilters({ post_type: scope as MainPostSectionTypes, section: requestedSection as PostSectionTypes })
			setSectionPicked(true)
		}
		setSearchParams(params => {
			params.delete('section')
			params.delete('mainSection')
			return params
		}, { replace: true })
	}, [requestedSection, searchParams, mainSections, setFilters, setSearchParams])

	// El filtro inicial del store es fijo: si el plan no incluye esa sección, se cae a la primera disponible.
	useEffect(() => {
		if (requestedSection) return
		if (!sections.length) return
		if (sections.some(section => section.key.toString() === filters.section.toString())) return
		setFilters({ section: getDefaultSection(mainSection) })
	}, [requestedSection, sections, filters.section, mainSection, getDefaultSection, setFilters])

	/* Abre en la primera sección que tenga piezas (David, 1-dic-2026: «entré y me sale vacía»). Antes abría siempre en
	   Cumpleaños y, a principio de mes o un día sin cumpleaños, se veía vacía aunque otras secciones tuvieran piezas.
	   Se sabe con las mismas peticiones del Hoy (misma caché). Sólo al entrar o al cambiar de ámbito: si ella elige una
	   sección, o llega con una (desde Hoy «Ver todo el mes»), se respeta. */
	const conPiezas = useSectionPosts(mainSection)
	useEffect(() => {
		if (requestedSection || sectionPicked || conPiezas.loading || !conPiezas.sections.length) return
		const piecesIn = (index: number) => (conPiezas.postsBySection[index] ?? []).length
		const current = conPiezas.sections.findIndex(section => section.key.toString() === filters.section.toString())
		if (current < 0 || piecesIn(current) === 0) {
			const first = conPiezas.sections.findIndex((_, index) => piecesIn(index) > 0)
			if (first >= 0) setFilters({ section: conPiezas.sections[first].key.toString() as PostSectionTypes })
		}
		setSectionPicked(true)
	}, [requestedSection, sectionPicked, conPiezas.loading, conPiezas.sections, conPiezas.postsBySection, filters.section, setFilters])

	const {
		data,
		isFetchingNextPage,
		isLoading,
		hasNextPage,
		fetchNextPage,
	} = useInfiniteListQuery<IPost, IPostsFilters>(
		API_ROUTES.POSTS.LIST,
		{
			queryParams: filters,
			customQueryKey: getListQueryKey(),
			enabled: !birthdaysRestricted,
			staleTime: 5000,
			refetchInterval: pollInterval,
		},
	)

	const posts = useMemo(() => data?.pages.flatMap(page => page.items) ?? [], [data])
	/* Se cuentan noticias, no filas: una con versiones A/B son dos filas en el servidor.
	   Con todo cargado el conteo es exacto; si falta página se le quitan al total del
	   servidor las versiones de más ya cargadas (lo que no ha llegado aún puede sobrar). */
	const groupedCount = useMemo(() => groupPostVersions(posts).length, [posts])
	const serverTotal = data?.pages[0]?.total_items ?? posts.length
	const total = hasNextPage ? serverTotal - (posts.length - groupedCount) : groupedCount
	const sectionLabel = sections.find(section => section.key.toString() === filters.section.toString())?.label ?? ''

	// Mientras alguna publicación se esté regenerando, se sondea la lista para reflejar el artefacto nuevo.
	// El ritmo lo marca lo pendiente: si hay imágenes (o no se sabe qué es) manda el rápido; solo-videos, el lento.
	useEffect(() => {
		const regenerating = posts.filter(isPostRegenerating)
		if (!regenerating.length) {
			setPollInterval(false)
			return
		}
		/* La API dice qué formatos faltan; si no lo dice, vale lo que se pidió en esta sesión */
		const hasFastArtifact = regenerating.some(post =>
			post.regenerating_formats?.length ? isImageRegenerating(post) : regeneratingArtifacts[post.id] !== 'video')
		setPollInterval(hasFastArtifact ? REGENERATE_POLL_MS : REGENERATE_VIDEO_POLL_MS)
	}, [posts, regeneratingArtifacts])

	/* Cambiar a una sección de cumpleaños pasa por la puerta: si está cerrada, abre el aviso y no navega */
	const onSelectSection = (section: PostSectionTypes) => {
		if (isBirthdaySection(section) && !requestFeature(BillingRestrictedFeature.BIRTHDAY_POSTS)) return
		setSectionPicked(true)
		setFilters({ section })
	}

	const filterPosts = (
		<FilterPosts
			mainSection={mainSection}
			activeSection={filters.section}
			setMainSection={section => { setSectionPicked(false); setFilters({ post_type: section, section: getDefaultSection(section) }) }}
			setPostSection={onSelectSection}
		/>
	)

	if (birthdaysRestricted) {
		return (
			<div className="flex flex-col gap-4">
				<PostsHeader mainSection={mainSection} />
				{filterPosts}
				<RestrictedSectionNotice feature={BillingRestrictedFeature.BIRTHDAY_POSTS} />
			</div>
		)
	}

	return (
		<div className="flex flex-col gap-4">
			<PostsHeader mainSection={mainSection} />

			<PostsTray
				posts={posts}
				total={total}
				sectionLabel={sectionLabel}
				loading={isLoading}
				hasNextPage={hasNextPage}
				loadingMore={isFetchingNextPage}
				onLoadMore={fetchNextPage}
				filters={filterPosts}
			/>
		</div>
	)
}

export default PostsPage
