import { EyeIcon } from "lucide-react"

import useAuthStore from "@/store/auth"

/**
 * El letrero de una cuenta de soporte «ver como»: siempre a la vista, abajo al centro (lejos del menú y del botón del
 * Asistente) y sin estorbar los clics. Sólo sale si `/me` trae `viewing_as`.
 */
const ViewingAsBanner = () => {
    const viewingAs = useAuthStore(state => state.user?.viewing_as)
    if (!viewingAs) return null

    return (
        <div role="status" className="pointer-events-none fixed bottom-4 left-1/2 z-[60] w-max max-w-[calc(100%-2rem)] -translate-x-1/2">
            <p className="flex items-center gap-2 rounded-full bg-amber-100 px-4 py-2 text-[12.5px] font-bold text-amber-900 shadow-lg ring-1 ring-amber-300/70 dark:bg-amber-400/20 dark:text-amber-200 dark:ring-amber-300/30">
                <EyeIcon className="size-4 shrink-0" />
                <span className="truncate">{viewingAs.banner}</span>
            </p>
        </div>
    )
}

export default ViewingAsBanner
