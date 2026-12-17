import { useEffect, useState } from "react"
import { Navigate } from "react-router"

import { API_ROUTES } from "@/constants/api"
import { APP_ROUTES } from "@/constants/app"
import { ISponsored, VendorFilterType } from "@/interfaces/sponsored"
import VendorItem from "./components/Item"

import SearchInput from "@/components/generics/SearchInput"
import PageLoader from "@/components/generics/PageLoader"
import LoadMorePaginator from "@/components/generics/LoadMorePaginator"
import AlphabetFilter from "@/components/generics/AlphabetFilter"
import { Badge } from "@/components/ui/badge"
import useInfiniteListQuery from "@/hooks/useInfiniteListQuery"
import { EmptySection } from "@/components/generics/EmptySection"
import { IconGallery } from "@/components/Svg/IconGallery"
import { useGalleryStore } from "@/store/gallery"

/** Dónde quedó Galería (1-dic-2026): «Todas» en Mi unidad; las fotos de las Directoras, en Mis Directoras */
export const GALLERY_IN_MY_UNIT = `${APP_ROUTES.MY_UNIT}?vista=todas`

/**
 * El directorio con la foto de cada persona (lo que antes era la página Galería): buscar, filtrar por letra, subir o
 * cambiar su foto y, en el menú de cada tarjeta, editarla, ocultarla en reportes o quitarla de su lista.
 *
 * David (1-dic-2026): «¿por qué galería nos está apareciendo? esas funciones ya vienen en mi unidad, mis directoras…».
 * Ya no es una página del menú: es «Todas» dentro de Mi unidad (`vendorRole: unity`) y «Fotos de tus Directoras» dentro
 * de Mis Directoras (`directors`), igual que en la app. Usa la misma lista y caché de siempre (el store de galería), así
 * que la foto nueva, ocultar y quitar se ven al instante.
 */
export const GalleryList = ({ vendorRole, memberLabel = 'vendedora' }: { vendorRole: VendorFilterType, memberLabel?: string }) => {
    const { filters, setFilters, getListQueryKey } = useGalleryStore(state => state)
    const listQueryKey = getListQueryKey()

    /* El store es uno solo: al montarse dice de quién es la lista (unidad o Directoras) y empieza sin búsqueda */
    useEffect(() => {
        setFilters({ vendorRole, letter: '', search: '' })
    }, [vendorRole, setFilters])

    const {
        data: sponsoredList,
        isFetchingNextPage,
        isLoading,
        hasNextPage,
        fetchNextPage,
    } = useInfiniteListQuery<ISponsored>(
        API_ROUTES.SPONSORED.GALLERY,
        {
            queryParams: filters,
            customQueryKey: listQueryKey,
            enabled: filters.vendorRole === vendorRole,
        }
    )

    const vendors = sponsoredList?.pages.flatMap(page => page.items) ?? []
    const total = sponsoredList?.pages[0]?.total_items

    // Al cambiar de filtro la query se vacía un instante: se retiene el último total para que el chip no parpadee
    const [displayTotal, setDisplayTotal] = useState<number | null>(null)
    useEffect(() => {
        if (total !== undefined) setDisplayTotal(total)
    }, [total])

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3.5 rounded-3xl border bg-card bg-hero-glow px-5 py-4 shadow-card">
                <div className="flex flex-col items-stretch gap-3 md:flex-row md:items-center">
                    <div className="min-w-60 flex-1">
                        <SearchInput
                            placeholder="Buscar por nombre o cuenta…"
                            live
                            onSubmitSearch={(e) => setFilters({ search: e })}
                        />
                    </div>
                    {displayTotal !== null && (
                        <Badge
                            variant="outline"
                            className="rounded-full border-primary/20 bg-primary/[0.07] px-3.5 py-1.5 text-[13px] font-bold text-primary"
                        >
                            {displayTotal} {displayTotal === 1 ? memberLabel : `${memberLabel}s`}
                        </Badge>
                    )}
                </div>
                <AlphabetFilter onFilter={letter => setFilters({ letter })} />
            </div>

            {isLoading && !isFetchingNextPage ? (
                <div className="relative grid min-h-64 place-content-center">
                    <PageLoader />
                </div>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {vendors.map(sponsored => (
                        <VendorItem key={sponsored.id} item={sponsored} />
                    ))}
                </div>
            )}

            {vendors.length === 0 && !isLoading && (
                <EmptySection
                    title="No hay resultados"
                    description="Intenta ajustar los filtros o buscar con otras palabras clave."
                    media={<IconGallery />}
                />
            )}

            {hasNextPage &&
                <LoadMorePaginator disabled={!hasNextPage} loading={isFetchingNextPage} onLoadMore={() => fetchNextPage()} />
            }
        </div>
    )
}

/** La dirección de siempre (/gallery, avisos y ligas viejas) lleva a Mi unidad, en «Todas» */
const GalleryPage = () => <Navigate to={GALLERY_IN_MY_UNIT} replace />

export default GalleryPage
