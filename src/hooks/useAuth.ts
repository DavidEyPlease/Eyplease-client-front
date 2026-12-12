import { useState } from "react"

import HttpService from '@/services/http'
import { ApiResponse, GlobalUtilData } from "@/interfaces/common"
import { useLocation, useNavigate } from "react-router"
import useAuthStore from "@/store/auth"
import { APP_ROUTES, FAREWELL_KEY, isPublicPath, SESSION_KEY, RETURN_AFTER_LOGIN_KEY, safeReturnPath } from "@/constants/app"
import { API_ROUTES } from "@/constants/api"
import { IChangePasswordData, IUser, IUserUpdate } from "@/interfaces/users"
import { toast } from "sonner"
import { FileTypes } from "@/interfaces/files"
import { uploadFile } from "@/utils/files"
import { IAuthUser } from "@/interfaces/auth"
import { PermissionKeys } from "@/interfaces/permissions"

const useAuth = () => {
    const navigate = useNavigate()
    const location = useLocation()
    const { user, logout, setUtilData, setAuth, setUser, setInitialLoading } = useAuthStore(state => state)
    const [loadingAction, setLoadingAction] = useState('')
    const [pending, setPending] = useState(true)

    const updateUser = async (data: IUserUpdate) => {
        try {
            const response = await HttpService.put<ApiResponse<IAuthUser>>(API_ROUTES.UPDATE_USER, data)
            if (response.data) {
                // Se combina con lo que ya se sabía: la respuesta de editar no trae todo lo de `/me` (su empresa, lo que
                // su empresa permite, sus palabras) y reemplazarlo le enseñaría lo de Mary Kay hasta recargar.
                const current = useAuthStore.getState().user
                setUser(current ? { ...current, ...response.data } : response.data)
                toast.success('Perfil actualizado correctamente')
            }
            return response?.data
        } catch (error) {
            console.error(error)
            toast.error(error?.message || 'Error al actualizar el perfil')
        }
    }

    const getAuthUtilData = async (user: IAuthUser) => {
        const response = await HttpService.get<ApiResponse<GlobalUtilData>>('/util-data')
        if (response.data) {
            setUtilData({
                ...response.data,
                newsletters: response.data.newsletters.filter(({ code }) => user.plan.accesses.find(i => i.permission_key.toString() === code.toString()))
            })
        }
    }

    const handleLogout = () => {
        /* El acceso la despide por su nombre. Va en la pestaña y no en el estado de la ruta: al vaciarse
           la sesión MainLayout redirige por su cuenta (sin estado) y pisaba lo que se mandara aquí. */
        try {
            sessionStorage.setItem(FAREWELL_KEY, (user?.name ?? '').trim().split(/\s+/)[0] ?? '')
        } catch {
            /* Sin almacenamiento sólo se pierde la despedida */
        }

        HttpService.post(API_ROUTES.LOGOUT, {}).finally(() => {
            /* Primero sin token: cualquier petición que se cuele ya no lleva sesión */
            localStorage.removeItem(SESSION_KEY)
            logout()
            navigate(APP_ROUTES.AUTH.SIGN_IN)
            /* La caché la vacía MainLayout al desmontarse: hacerlo aquí, con las
               queries aún montadas, las relanza sin sesión (los 401 tras el logout) */
        })
    }

    const hasAccess = (access: PermissionKeys) => {
        const { accesses = [] } = user?.plan || {}
        const accessesKeys = accesses.map(({ permission_key }) => permission_key)
        return accessesKeys.includes(access)
    }

    /** Resuelve cuando la sesión (y su util-data) está en el store, o cuando se decidió que no hay sesión. */
    const getMe = async () => {
        return HttpService.getMe<ApiResponse<IAuthUser>>().then(async response => {
            if (response.data) {
                const { plan } = response.data
                setAuth(response.data, plan.accesses.filter(i => i.permission_key).map(({ permission_key }) => permission_key))
                if (['/', APP_ROUTES.AUTH.SIGN_IN].includes(location.pathname)) {
                    navigate(APP_ROUTES.HOME.INITIAL)
                }
                await getAuthUtilData(response.data)
            } else if (!isPublicPath(location.pathname)) {
                navigate(APP_ROUTES.AUTH.SIGN_IN)
            }
        }).catch((error: unknown) => {
            // Cuenta de soporte «ver como» sin clienta válida que mirar (409): se dice por qué no entra
            const failed = error as { status?: number, message?: unknown } | null
            if (failed?.status === 409 && typeof failed.message === 'string') toast.error(failed.message)
            // Sin sesión: el acceso, salvo en el registro y las páginas públicas (la del regalo)
            if (!Object.values(APP_ROUTES.AUTH).includes(location.pathname) && !isPublicPath(location.pathname)) {
                // Su sesión venció en una liga (del bot, de un correo): al entrar regresa ahí
                const wanted = safeReturnPath(location.pathname + location.search)
                if (wanted && location.pathname !== APP_ROUTES.HOME.INITIAL) {
                    try { sessionStorage.setItem(RETURN_AFTER_LOGIN_KEY, wanted) } catch { /* va a «Hoy» */ }
                }
                navigate(APP_ROUTES.AUTH.SIGN_IN)
            }
        }).finally(() => {
            setPending(false)
            setInitialLoading(false)
        })
    }

    const uploadUserPhoto = async (file: File, type: FileTypes, filename: string, updateKey?: keyof IUserUpdate) => {
        try {
            const fileKey = await uploadFile({
                file, fileType: type, filename
            })
            if (fileKey && updateKey) {
                await updateUser({ [updateKey]: filename })
            }
        } catch (error) {
            console.error(error)
            toast.error('Error al subir la foto de perfil')
        }
    }

    const changePassword = async (data: IChangePasswordData) => {
        try {
            setLoadingAction('changePassword')
            const response = await HttpService.post<ApiResponse<IUser>>(API_ROUTES.CHANGE_PASSWORD, data)
            if (response.success && response.data) {
                toast.success(response.message || 'Contraseña modificada correctamente')
                handleLogout()
                localStorage.removeItem(SESSION_KEY)
                navigate(APP_ROUTES.AUTH.SIGN_IN)
            }
        } catch (error) {
            console.error(error)
            toast.error('Error al cambiar la contraseña')
        } finally {
            setLoadingAction('')
        }
    }

    return {
        pending,
        user,
        isLogged: !!user,
        loadingAction,
        getAuthUtilData,
        setUser,
        hasAccess,
        uploadUserPhoto,
        getMe,
        handleLogout,
        updateUser,
        changePassword
    }
}

export default useAuth