import { QueryClient, useQuery } from '@tanstack/react-query'

import { API_ROUTES } from '@/constants/api'
import { ApiResponse, PaginationResponse } from '@/interfaces/common'
import { ISponsored, VendorFilterType } from '@/interfaces/sponsored'
import HttpService from '@/services/http'

/** Toda la lista de una vez (la app pide lo mismo): una unidad no pasa de unos cientos */
const PER_PAGE = 400

export const unitDirectoryKey = (role: VendorFilterType) => ['unit', 'directory', role] as const

/**
 * Las personas de su lista con su foto, si sale en reportes y su cuenta (lo que enseñaba Galería). En Mi unidad es lo
 * que deja ver la foto de cada consultora en su ficha y en su tarjeta, aunque este mes no tenga piezas.
 */
const useUnitDirectory = (role: VendorFilterType = 'unity', enabled = true) => useQuery({
    queryKey: unitDirectoryKey(role),
    queryFn: async () => {
        const response = await HttpService.get<ApiResponse<PaginationResponse<ISponsored>>>(`${API_ROUTES.SPONSORED.GALLERY}?vendorRole=${role}&per_page=${PER_PAGE}`)
        return response.data?.items ?? []
    },
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: false,
})

/**
 * Después de cambiarle algo a alguien (foto, salir en reportes, quitarla): el directorio al momento, sin volver a
 * pedirlo; `null` la quita. La lista de «Todas» (la de Galería, otra caché) se vuelve a pedir la próxima vez.
 */
export const patchDirectoryPerson = (queryClient: QueryClient, id: string, data: Partial<ISponsored> | null, role: VendorFilterType = 'unity') => {
    queryClient.setQueryData<ISponsored[]>(unitDirectoryKey(role), current => {
        if (!current) return current
        return data ? current.map(item => item.id === id ? { ...item, ...data } : item) : current.filter(item => item.id !== id)
    })
    queryClient.invalidateQueries({ queryKey: ['entity', 'gallery'] })
}

export default useUnitDirectory
