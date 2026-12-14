import { Link, useLocation, useNavigate } from 'react-router'
import { BadgeCheckIcon, ChartNoAxesColumnIcon, ChevronDownIcon, CrownIcon, LogOutIcon, PanelRightIcon, UsersRoundIcon, WalletIcon } from 'lucide-react'

import { APP_ROUTES } from '@/constants/app'
import { BILLING_PATH } from '@/components/billing/SubscriptionCard'
import useBilling from '@/components/billing/useBilling'
import { billingStatusFrom } from '@/components/billing/utils'
import LoggedUserAvatar from '@/components/generics/LoggedUserAvatar'
import { NotificationsDropdown } from '@/components/generics/Notifications'
import { ICONS } from '@/components/sidebar/icons'
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import useAuth from '@/hooks/useAuth'
import { MenuItem, MenuKeys } from '@/interfaces/common'
import { PermissionKeys } from '@/interfaces/permissions'
import { cn } from '@/lib/utils'
import { formatCurrency } from '@/utils'
import useAuthStore from '@/store/auth'
import CommandBar from './CommandBar'
import AccountSwitcher from '@/components/accounts/AccountSwitcher'
import { requestLogout } from './logoutBridge'
import ThemeModeSelector from './ThemeModeSelector'
import { strategyLinks, useStrategyAccess } from '@/pages/Estrategia/feature'
import { planConMisDirectoras } from '@/pages/MyDirectors/useAreaDirectors'
import { CompanyFeature, CompanyTerm, useCompany } from '@/utils/company'
import { ConGorro, GuirnaldaBarra } from '@/components/temporada/Adornos'

/**
 * Cómo se reparte el menú de siempre en la barra. NO inventa entradas: agrupa las que ya
 * trae `sidebarMenu`, que llega filtrado por los permisos del plan. Un grupo al que el plan
 * le deja una sola entrada se pinta como enlace directo; uno vacío no se pinta.
 */
const DIRECT_FIRST: MenuKeys[] = [MenuKeys.HOME]
const GROUPS: Array<{ label: string, keys: MenuKeys[] }> = [
    /* Sin Galería (David, 1-dic-2026: «es demasiado extensa»): las fotos de cada consultora están en Mi unidad («Todas»
       y su ficha) y las de las Directoras en Mis Directoras, como en la app. Publicaciones salió ese día y regresó el
       14-dic-2026 (David: «Sí, regrésala»); va entre los extras, después de Mi unidad y Mis Directoras (ver `postsExtra`). */
    { label: 'Mi negocio', keys: [MenuKeys.MY_CLIENTS] },
    { label: 'Contenido', keys: [MenuKeys.TOOLS, MenuKeys.TRAININGS, MenuKeys.SERVICES] },
]
const DIRECT_LAST: MenuKeys[] = [MenuKeys.UPLOAD_REPORTS]

/** El nombre y la bajada con que se presenta cada entrada en el marco nuevo («unidad» o «grupo», según su empresa). */
const copyFor = (t: (term: CompanyTerm) => string): Partial<Record<MenuKeys, { label?: string, hint: string }>> => ({
    [MenuKeys.HOME]: { label: 'Hoy', hint: `Lo que pasó hoy en tu ${t('group')}` },
    [MenuKeys.POSTS]: { label: 'Publicaciones', hint: 'Todas las piezas del mes, sección por sección' },
    [MenuKeys.GALLERY]: { hint: `Las fotos de tu ${t('group')} para sus reconocimientos` },
    [MenuKeys.MY_CLIENTS]: { label: 'Mis clientas', hint: 'Sus cumpleaños con la pieza lista' },
    [MenuKeys.TOOLS]: { hint: 'Todo lo que la biblioteca preparó para que compartas' },
    [MenuKeys.TRAININGS]: { label: 'Entrenamiento', hint: 'Un tema nuevo cada lunes, listo para tu junta' },
    [MenuKeys.SERVICES]: { label: 'Pedidos de diseño', hint: 'Lo que le encargas al equipo y sus entregas' },
    [MenuKeys.UPLOAD_REPORTS]: { hint: 'Tus reportes de Mary Kay: los que se cargan solos y los que faltan' },
})

/**
 * Lo que nace con el marco nuevo no está en el menú de siempre: se suma aquí a «Mi negocio», y
 * sólo para quien tiene unidad (los números, los retos y las personas son de la unidad). Cada uno
 * dice qué función de su empresa pide (Indicadores sale de los reportes de Mary Kay).
 */
const unitExtras = (t: (term: CompanyTerm) => string) => [
    { key: 'indicators', feature: 'indicators' as CompanyFeature, label: 'Indicadores', hint: `Tus números, tu seguimiento y los retos de tu ${t('group')}`, path: APP_ROUTES.INDICATORS, Icon: ChartNoAxesColumnIcon },
    { key: 'my-unit', feature: null, label: t('my_group'), hint: `Lo que logró cada ${t('member')}, lo que falta compartirle y su foto`, path: APP_ROUTES.MY_UNIT, Icon: UsersRoundIcon },
]

/** Sólo el plan Nacional: el seguimiento de las Directoras de su Área. */
const NATIONAL_EXTRAS = [
    { key: 'my-directors', feature: 'directors' as CompanyFeature, label: 'Mis Directoras', hint: 'Cómo va el seguimiento de cada Directora de tu Área', path: APP_ROUTES.MY_DIRECTORS, Icon: CrownIcon },
]

const NAV_BUTTON = 'relative flex h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-[13.5px] font-semibold text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground data-[state=open]:bg-foreground/5 data-[state=open]:text-foreground'

const ActiveBar = () => <span className="shell-grad absolute inset-x-3 bottom-[3px] h-[2.5px] rounded-full" />

interface Props {
    assistantOpen: boolean
    onToggleAssistant: () => void
}

const TopBar = ({ assistantOpen, onToggleAssistant }: Props) => {
    const { user } = useAuth()
    const sidebarMenu = useAuthStore(state => state.sidebarMenu)
    /* El boletín no es una entrada del menú de siempre (vivía dentro del Inicio): con el marco
       nuevo tiene su página, y el enlace sale sólo si el plan trae algún boletín. */
    const hasNewsletter = useAuthStore(state => state.utilData.newsletters.length > 0)
    const hasUnit = useAuthStore(state => state.permissions.includes(PermissionKeys.POSTS_UNITY))
    const strategy = useStrategyAccess()
    const { can, t } = useCompany()
    const COPY = copyFor(t)
    const labelOf = (item: MenuItem) => COPY[item.key]?.label ?? item.label
    const nationalPlan = planConMisDirectoras(user)
    /* Su plan y su cobro, en el menú de la cuenta. A las cuentas que se cobran por fuera no se les pide ni se les pinta */
    const { overview, canSeeBilling } = useBilling()
    const billing = canSeeBilling && overview ? billingStatusFrom(overview) : null
    const location = useLocation()
    const navigate = useNavigate()

    const byKey = new Map(sidebarMenu.map(item => [item.key, item]))
    const pick = (keys: MenuKeys[]) => keys.map(key => byKey.get(key)).filter((item): item is MenuItem => !!item)
    const isActive = (item: MenuItem) => location.pathname.includes(item.path)

    /* Publicaciones sale sólo si `sidebarMenu` la trae (permiso POSTS del plan), como antes del 1-dic */
    const posts = byKey.get(MenuKeys.POSTS)
    const postsExtra = posts ? [{ key: posts.key.toString(), feature: null, label: labelOf(posts), hint: COPY[MenuKeys.POSTS]?.hint ?? '', path: posts.path, Icon: ICONS[posts.icon] as React.FC<{ className?: string }> }] : []

    const direct = (item: MenuItem) => (
        <Link key={item.key} to={item.path} className={cn(NAV_BUTTON, isActive(item) && 'text-foreground')}>
            {labelOf(item)}
            {isActive(item) && <ActiveBar />}
        </Link>
    )

    return (
        <header className="shell-glass t-barra sticky top-3 z-40 mx-auto mt-3 flex h-[62px] w-[min(1500px,calc(100%-28px))] items-center gap-1.5 rounded-[20px] pr-2.5 pl-3.5">
            <Link to={APP_ROUTES.HOME.INITIAL} className="flex items-center gap-2.5 pr-2.5">
                <span className="shell-grad shell-mark grid size-9 place-items-center rounded-xl shadow-[0_8px_18px_-8px_rgba(108,71,255,.9)]">
                    <img src="/images/isotipo-blanco.png" alt="" className="relative z-[1] w-[21px]" />
                </span>
                <span className="hidden text-[15px] leading-none font-extrabold tracking-tight sm:block">
                    eyplease<span className="text-[#6C47FF] dark:text-[#2CD4D9]">+</span>
                </span>
            </Link>

            <nav className="ml-1.5 hidden items-center gap-0.5 md:flex">
                {pick(DIRECT_FIRST).map(direct)}

                {hasNewsletter && can('newsletter') && (
                    <Link to={APP_ROUTES.HOME.NEWSLETTER} className={cn(NAV_BUTTON, location.pathname.includes(APP_ROUTES.HOME.NEWSLETTER) && 'text-foreground')}>
                        Boletín
                        {location.pathname.includes(APP_ROUTES.HOME.NEWSLETTER) && <ActiveBar />}
                    </Link>
                )}

                {GROUPS.map(group => {
                    const items = pick(group.keys)
                    const extras = group.label !== 'Mi negocio' ? [] : [...(hasUnit ? unitExtras(t) : []), ...(nationalPlan ? NATIONAL_EXTRAS : []), ...postsExtra, ...(strategy.show ? strategyLinks(strategy.locked) : [])]
                        .filter(extra => {
                            const feature = (extra as { feature?: CompanyFeature | null }).feature
                            return !feature || can(feature)
                        })
                    if (!items.length && !extras.length) return null
                    if (items.length === 1 && !extras.length) return direct(items[0])
                    /* Un grupo con una sola entrada (p. ej. Zermat: sólo Mi grupo) es un enlace directo, no un desplegable de uno */
                    if (!items.length && extras.length === 1) {
                        const only = extras[0]
                        const activeOnly = location.pathname.includes(only.path)
                        return (
                            <Link key={only.key} to={only.path} className={cn(NAV_BUTTON, activeOnly && 'text-foreground')}>
                                {only.label}
                                {activeOnly && <ActiveBar />}
                            </Link>
                        )
                    }

                    const active = items.some(isActive) || extras.some(extra => location.pathname.includes(extra.path))
                    return (
                        <DropdownMenu key={group.label}>
                            <DropdownMenuTrigger className={cn(NAV_BUTTON, 'group outline-none', active && 'text-foreground')}>
                                {group.label}
                                <ChevronDownIcon className="size-3.5 opacity-60 transition-transform duration-300 group-data-[state=open]:rotate-180" />
                                {active && <ActiveBar />}
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" sideOffset={12} className="shell-drop w-[340px] rounded-[20px] border-border p-2 shadow-[0_18px_50px_-24px_rgba(27,20,80,.5)]">
                                {extras.map((extra, index) => (
                                    <DropdownMenuItem key={extra.key} onClick={() => navigate(extra.path)} style={{ '--i': index } as React.CSSProperties} className="shell-drop-row cursor-pointer gap-3 rounded-[14px] px-2.5 py-2.5">
                                        <span className="shell-drop-icon grid size-[38px] shrink-0 place-items-center rounded-xl text-primary [&_svg]:size-[18px]"><extra.Icon className="size-[18px]" /></span>
                                        <span className="min-w-0">
                                            <b className="block text-[13.5px] font-bold">{extra.label}</b>
                                            <small className="block text-[11.5px] text-muted-foreground">{extra.hint}</small>
                                        </span>
                                    </DropdownMenuItem>
                                ))}
                                {items.map((item, index) => {
                                    const Icon = ICONS[item.icon]
                                    return (
                                        <DropdownMenuItem
                                            key={item.key}
                                            onClick={() => navigate(item.path)}
                                            style={{ '--i': index + extras.length } as React.CSSProperties}
                                            className="shell-drop-row cursor-pointer gap-3 rounded-[14px] px-2.5 py-2.5"
                                        >
                                            <span className="shell-drop-icon grid size-[38px] shrink-0 place-items-center rounded-xl text-primary [&_svg]:size-[18px]">
                                                {Icon && <Icon />}
                                            </span>
                                            <span className="min-w-0">
                                                <b className="block text-[13.5px] font-bold">{labelOf(item)}</b>
                                                <small className="block text-[11.5px] text-muted-foreground">{COPY[item.key]?.hint}</small>
                                            </span>
                                        </DropdownMenuItem>
                                    )
                                })}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )
                })}

                {pick(DIRECT_LAST).map(direct)}
            </nav>

            <CommandBar labelOf={(key, fallback) => COPY[key as MenuKeys]?.label ?? fallback} />

            <div className="ml-auto flex items-center gap-1">
                {can('assistant') && <button
                    type="button"
                    title={assistantOpen ? 'Plegar el Asistente' : 'Abrir el Asistente'}
                    onClick={onToggleAssistant}
                    className={cn('hidden size-[38px] cursor-pointer place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground lg:grid', assistantOpen && 'text-primary')}
                >
                    <PanelRightIcon className="size-[18px]" />
                </button>}
                <ThemeModeSelector className="mx-1 hidden sm:inline-flex" />
                <NotificationsDropdown />

                <DropdownMenu>
                    <DropdownMenuTrigger className="group ml-1 flex cursor-pointer items-center gap-2 rounded-[14px] py-1 pr-2 pl-1 outline-none transition-colors hover:bg-foreground/5 data-[state=open]:bg-foreground/5">
                                {user && <ConGorro><LoggedUserAvatar user={user} /></ConGorro>}
                        <span className="hidden text-left leading-tight whitespace-nowrap sm:block">
                            <b className="block max-w-[140px] truncate text-[12.5px] font-bold">{user?.name}</b>
                            <small className="block text-[10.5px] text-muted-foreground">{user?.account}</small>
                        </span>
                        <ChevronDownIcon className="size-3.5 opacity-55 transition-transform duration-300 group-data-[state=open]:rotate-180" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" sideOffset={12} className="shell-drop min-w-60 rounded-[20px] p-2">
                        <DropdownMenuLabel className="px-2.5 pt-2 pb-1 text-[10px] font-extrabold tracking-[.12em] text-muted-foreground uppercase">Tu cuenta</DropdownMenuLabel>
                        {/* Sólo aparece si tiene cuenta en más de un país */}
                        <AccountSwitcher />
                        <DropdownMenuItem className="cursor-pointer gap-2.5 rounded-xl px-2.5 py-2" onClick={() => navigate(APP_ROUTES.HOME.PROFILE)}>
                            <BadgeCheckIcon /> Perfil
                        </DropdownMenuItem>
                        {billing && (
                            <DropdownMenuItem className="cursor-pointer items-start gap-2.5 rounded-xl px-2.5 py-2" onClick={() => navigate(BILLING_PATH)}>
                                <WalletIcon className="mt-0.5" />
                                <span className="min-w-0 leading-tight">
                                    Pagos y suscripción
                                    <small className={cn('block text-[11px]', billing.tone === 'overdue' ? 'font-bold text-red-600 dark:text-red-400' : billing.tone === 'due' ? 'font-bold text-amber-600 dark:text-amber-400' : 'text-muted-foreground')}>
                                        {billing.tone === 'calm' ? `${billing.planName} · ${formatCurrency(billing.amount, billing.currency)}` : `${billing.headline} · ${formatCurrency(billing.amount, billing.currency)}`}
                                    </small>
                                    <small className="block text-[11px] text-muted-foreground">{billing.detail}</small>
                                </span>
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="cursor-pointer gap-2.5 rounded-xl px-2.5 py-2" onClick={requestLogout}>
                            <LogOutIcon /> Cerrar sesión
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
            <GuirnaldaBarra />
        </header>
    )
}

export default TopBar
