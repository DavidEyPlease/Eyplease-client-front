import { CompanyFeature, useCompany } from '@/utils/company'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { BadgeCheckIcon, ChartNoAxesColumnIcon, CrownIcon, NewspaperIcon, SearchIcon, SparklesIcon, UsersRoundIcon } from 'lucide-react'
import { strategyLinks, useStrategyAccess } from '@/pages/Estrategia/feature'
import { planConMisDirectoras } from '@/pages/MyDirectors/useAreaDirectors'

import { ICONS } from '@/components/sidebar/icons'
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { APP_ROUTES } from '@/constants/app'
import { PermissionKeys } from '@/interfaces/permissions'
import { MenuKeys } from '@/interfaces/common'
import useAuthStore from '@/store/auth'
import { askAssistant } from './assistantBridge'

const IS_MAC = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform)

/** Lo que la IA sí sabe hacer: sus pedidos de diseño y consultar su unidad, sus piezas, sus clientas y sus reportes. Las mismas del saludo del panel. */
/*
 * `company`: sólo si su empresa tiene esa función (lo de reportes es de Mary Kay); `without`: sólo si NO la tiene (lo del
 * Asistente de otra empresa, Zermat, que es otro). `{group}` es la palabra de su empresa («unidad», «grupo»).
 */
const QUESTIONS: Array<{ text: string, needs: PermissionKeys, company?: CompanyFeature, without?: CompanyFeature }> = [
    /* La IA entrevista y crea el pedido: es un mensaje más, no un flujo aparte */
    { text: 'Quiero pedir un diseño', needs: PermissionKeys.SERVICES },
    { text: '¿Cómo va mi {group} este mes?', needs: PermissionKeys.POSTS_UNITY },
    { text: '¿Qué activas no han pedido este mes?', needs: PermissionKeys.POSTS_UNITY, company: 'portal' },
    { text: '¿Quién de mi {group} cumple años pronto?', needs: PermissionKeys.POSTS_UNITY, without: 'portal' },
    { text: 'Escríbeme una felicitación para alguien de mi {group}', needs: PermissionKeys.POSTS_UNITY, without: 'portal' },
    { text: '¿Qué piezas me faltan por compartir?', needs: PermissionKeys.POSTS_UNITY },
    { text: '¿Cómo van mis pedidos?', needs: PermissionKeys.SERVICES },
    { text: '¿Cómo van mis Directoras con su seguimiento?', needs: PermissionKeys.POSTS_DIRECTORS },
]

interface Props {
    /** Nombres con los que el marco presenta cada entrada del menú */
    labelOf: (key: string, fallback: string) => string
}

/**
 * La barra ⌘K: ir a cualquier página escribiendo su nombre o pedirle algo al Asistente sin
 * buscar el panel. Lo que se escribe y no es una página se le manda tal cual al chat.
 */
const CommandBar = ({ labelOf }: Props) => {
    const navigate = useNavigate()
    const sidebarMenu = useAuthStore(state => state.sidebarMenu)
    const hasNewsletter = useAuthStore(state => state.utilData.newsletters.length > 0)
    const permissions = useAuthStore(state => state.permissions)
    const hasUnit = permissions.includes(PermissionKeys.POSTS_UNITY)
    const strategy = useStrategyAccess()
    const { can, t } = useCompany()
    const nationalPlan = useAuthStore(state => planConMisDirectoras(state.user))
    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState('')

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault()
                setOpen(value => !value)
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    useEffect(() => { if (!open) setQuery('') }, [open])

    const go = (path: string) => { setOpen(false); navigate(path) }
    const ask = (text: string) => { setOpen(false); askAssistant(text) }

    const pages = [
        /* Galería ya no es una página: es «Todas» en Mi unidad (abajo) */
        ...sidebarMenu.filter(item => item.key !== MenuKeys.GALLERY).map(item => ({ key: item.key.toString(), label: labelOf(item.key.toString(), item.label), path: item.path, Icon: ICONS[item.icon] })),
        ...(hasNewsletter && can('newsletter') ? [{ key: 'newsletter', label: 'Boletín', path: APP_ROUTES.HOME.NEWSLETTER, Icon: NewspaperIcon }] : []),
        ...(hasUnit ? [
            ...(can('indicators') ? [{ key: 'indicators', label: 'Indicadores', path: APP_ROUTES.INDICATORS, Icon: ChartNoAxesColumnIcon }] : []),
            { key: 'my-unit', label: t('my_group'), path: APP_ROUTES.MY_UNIT, Icon: UsersRoundIcon },
        ] : []),
        ...(nationalPlan && can('directors') ? [{ key: 'my-directors', label: 'Mis Directoras', path: APP_ROUTES.MY_DIRECTORS, Icon: CrownIcon }] : []),
        ...(strategy.show ? strategyLinks(strategy.locked) : []),
        { key: 'profile', label: 'Perfil', path: APP_ROUTES.HOME.PROFILE, Icon: BadgeCheckIcon },
    ]

    const typed = query.trim()

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="ml-2 hidden h-[38px] min-w-0 flex-1 cursor-text items-center gap-2 rounded-xl border border-border bg-foreground/[.03] px-3 text-[12.5px] text-muted-foreground transition-colors hover:border-[#6C47FF]/40 hover:bg-foreground/[.05] lg:flex lg:max-w-[300px]"
            >
                <SearchIcon className="size-[15px] shrink-0" />
                <span className="min-w-0 flex-1 truncate text-left">{can('assistant') ? 'Busca o pídele algo al Asistente…' : 'Busca una página…'}</span>
                <kbd className="shrink-0 rounded-md border border-border bg-card/70 px-1.5 py-0.5 text-[10px] font-bold">{IS_MAC ? '⌘' : 'Ctrl'} K</kbd>
            </button>

            <CommandDialog open={open} onOpenChange={setOpen} title="Buscar o pedir" description={can('assistant') ? 'Ve a una página o pídele algo al Asistente' : 'Ve a una página'} className="shell-drop top-[22%] translate-y-0 rounded-[22px] sm:max-w-[560px]">
                <CommandInput value={query} onValueChange={setQuery} placeholder="Escribe una página o lo que necesitas…" />
                <CommandList className="max-h-[52vh]">
                    <CommandEmpty>{can('assistant') ? 'Nada con ese nombre. Pulsa Enter abajo para pedírselo al Asistente.' : 'Nada con ese nombre.'}</CommandEmpty>

                    {can('assistant') && typed.length > 2 && (
                        <CommandGroup heading="Asistente" forceMount>
                            <CommandItem forceMount value={`preguntar ${typed}`} onSelect={() => ask(typed)} className="cursor-pointer gap-3 rounded-xl">
                                <span className="shell-grad grid size-8 shrink-0 place-items-center rounded-[10px] text-white"><SparklesIcon className="!size-4" /></span>
                                <span className="min-w-0 truncate">Pedirle al Asistente: <b>«{typed}»</b></span>
                            </CommandItem>
                        </CommandGroup>
                    )}

                    <CommandGroup heading="Ir a">
                        {pages.map(({ key, label, path, Icon }) => (
                            <CommandItem key={key} value={label} onSelect={() => go(path)} className="cursor-pointer gap-3 rounded-xl">
                                <span className="shell-drop-icon grid size-8 shrink-0 place-items-center rounded-[10px] text-primary [&_svg]:!size-4">{Icon && <Icon />}</span>
                                {label}
                            </CommandItem>
                        ))}
                    </CommandGroup>

                    {can('assistant') && <CommandGroup heading="Pídele al Asistente">
                        {QUESTIONS
                            .filter(question => permissions.includes(question.needs))
                            .filter(question => (!question.company || can(question.company)) && (!question.without || !can(question.without)))
                            .map(question => ({ text: question.text.replace('{group}', t('group')) }))
                            .map(({ text }) => (
                            <CommandItem key={text} value={text} onSelect={() => ask(text)} className="cursor-pointer gap-3 rounded-xl">
                                <span className="shell-drop-icon grid size-8 shrink-0 place-items-center rounded-[10px] text-primary"><SparklesIcon className="!size-4" /></span>
                                {text}
                            </CommandItem>
                        ))}
                    </CommandGroup>}
                </CommandList>
            </CommandDialog>
        </>
    )
}

export default CommandBar
