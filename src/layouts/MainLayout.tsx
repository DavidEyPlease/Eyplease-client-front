import { useEffect, useState } from "react"
import { Navigate, Outlet, useLocation } from "react-router"
import { useQueryClient } from "@tanstack/react-query"

import { APP_ROUTES, RETURN_AFTER_LOGIN_KEY, SESSION_KEY, safeReturnPath } from "@/constants/app"
import { SidebarProvider } from "@/components/ui/sidebar"
import { BillingEnforcementProvider } from "@/components/billing/enforcement/BillingEnforcementContext"
import { AppSidebar } from "@/components/sidebar/app-sidebar"
import BootShell from "@/components/sidebar/boot-shell"
import MainContainer from "@/components/sidebar/main-container"
import UploadToastProgress from "@/components/generics/UploadToastProgress"
import ReportTaskCenter from "@/components/generics/ReportTasks/ReportTaskCenter"
import BoletinNacionalAnuncio from "@/components/announcements/BoletinNacionalAnuncio"
import TermsGate from "@/components/legal/TermsGate"
import ViewingAsBanner from "@/components/viewAs/ViewingAsBanner"
import useAuthStore from "@/store/auth"
import TopShell from "./TopShell"
import { isNewShell } from "./TopShell/useNewShell"

/**
 * Área autenticada. Arranca en dos puertas encadenadas: primero la sesión (/me y
 * su util-data), después el overview de facturación. Hasta que las dos han
 * respondido solo existe la shell de arranque, que no hace peticiones, así que
 * ninguna página puede pedir antes de tiempo.
 */
const MainLayout = () => {
    const location = useLocation()
    const queryClient = useQueryClient()
    const user = useAuthStore(state => state.user)
    const initialLoading = useAuthStore(state => state.initialLoading)

    /*
     * Al salir del área autenticada se vacía la caché de datos del usuario.
     * Se difiere un microtask: en este mismo commit se están desmontando las
     * queries hijas, y vaciar la caché con ellas aún suscritas las relanza.
     */
    useEffect(() => () => {
        queueMicrotask(() => queryClient.clear())
    }, [queryClient])

    const [animationKey, setAnimationKey] = useState(0)

    useEffect(() => {
        setAnimationKey((prev) => prev + 1)
    }, [location.pathname])

    if (!localStorage.getItem(SESSION_KEY)) {
        // Llegó por una liga (del bot, de un correo) sin sesión: al entrar se le regresa ahí, no a «Hoy»
        const wanted = safeReturnPath(location.pathname + location.search)
        if (wanted && location.pathname !== APP_ROUTES.HOME.INITIAL) {
            try { sessionStorage.setItem(RETURN_AFTER_LOGIN_KEY, wanted) } catch { /* sin almacenamiento: va a «Hoy» */ }
        }
        return <Navigate to={APP_ROUTES.AUTH.SIGN_IN} replace />
    }

    /* Primera puerta: sin sesión resuelta no hay app. Si /me falla, getMe redirige al login. */
    if (initialLoading || !user) {
        return <BootShell />
    }

    return (
        <section className='flex'>
            {/* Segunda puerta: el provider retiene todo esto hasta que el overview responde */}
            <BillingEnforcementProvider fallback={<BootShell />}>
                {/* El marco nuevo se enciende por persona (`?nuevo=1`). Sólo cambia el marco: las
                    páginas entran por el mismo Outlet en los dos. */}
                {isNewShell() ? <TopShell /> : (
                    <SidebarProvider>
                        <AppSidebar />
                        <MainContainer page={location.pathname}>
                            <div key={animationKey} className="animate-fade flex flex-col flex-1 gap-4 p-4">
                                <Outlet />
                            </div>
                        </MainContainer>
                    </SidebarProvider>
                )}

                <UploadToastProgress />
                <ReportTaskCenter />
                {/* La novedad del boletín interactivo: una vez por cuenta, al entrar */}
                {/* Y la del boletín nacional, sólo a las Directoras Nacionales: espera a que se cierre la otra */}
                <BoletinNacionalAnuncio />
                {/* Términos y condiciones: si no ha aceptado la versión vigente, tapan todo hasta aceptarlos */}
                <TermsGate />
                {/* Cuenta de soporte «ver como»: siempre a la vista que es sólo para mirar */}
                <ViewingAsBanner />
            </BillingEnforcementProvider>
        </section>
    )
}

export default MainLayout
