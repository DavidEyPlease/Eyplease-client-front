import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { EyeIcon, EyeOffIcon, PencilIcon, Trash2Icon } from 'lucide-react'

import Spinner from '@/components/common/Spinner'
import AlertConfirm from '@/components/generics/AlertConfirm'
import PersonPhotoUploader from '@/components/generics/PersonPhoto'
import { API_ROUTES } from '@/constants/api'
import useRequestQuery from '@/hooks/useRequestQuery'
import { ISponsored } from '@/interfaces/sponsored'
import { cn } from '@/lib/utils'
import { HOY_POSTS_KEY } from '@/pages/Hoy/hooks/useSectionPosts'
import { useCompany } from '@/utils/company'
import useUnitDirectory, { patchDirectoryPerson } from './useUnitDirectory'

const ACTION = 'flex h-8 cursor-pointer items-center gap-1.5 rounded-[11px] bg-foreground/5 px-3 text-[12px] font-bold transition-colors hover:bg-foreground/10 disabled:cursor-default disabled:opacity-60 [&_svg]:size-[15px]'

interface Props {
    person: { id: string, name: string }
    onEdit: () => void
    /** Ya no está en su lista: se cierra su ficha */
    onRemoved: () => void
}

/**
 * Lo que antes se hacía en Galería, en la ficha de cada consultora (como en la app): su foto (la de sus reconocimientos:
 * se toca para subirla o cambiarla, y sus piezas del mes se rehacen con ella), editar su apodo, nombre y sexo, ocultarla
 * en reportes y quitarla de su lista.
 */
const PersonTools = ({ person, onEdit, onRemoved }: Props) => {
    const { t } = useCompany()
    const queryClient = useQueryClient()
    const { request } = useRequestQuery()
    const directory = useUnitDirectory('unity')
    const record = directory.data?.find(item => item.id === person.id)
    const [busy, setBusy] = useState<'display' | 'remove' | null>(null)

    const hasPhoto = !!record?.photo?.url
    const shown = record?.display_in_reports !== false

    const toggleDisplay = async () => {
        if (!record) return
        setBusy('display')
        try {
            const response = await request<{ display_in_reports: boolean }, ISponsored>('PATCH', API_ROUTES.SPONSORSHIP.UPDATE.replace('{id}', person.id), { display_in_reports: !shown })
            if (response.success) patchDirectoryPerson(queryClient, person.id, { display_in_reports: !shown })
        } finally {
            setBusy(null)
        }
    }

    const remove = async () => {
        setBusy('remove')
        try {
            const response = await request('DELETE', API_ROUTES.SPONSORSHIP.REMOVE.replace('{id}', person.id))
            if (response.success) {
                patchDirectoryPerson(queryClient, person.id, null)
                onRemoved()
            }
        } finally {
            setBusy(null)
        }
    }

    return (
        <div className="shell-glass flex flex-wrap items-center gap-3.5 rounded-[20px] p-3.5">
            <PersonPhotoUploader
                personType="sponsored"
                personId={person.id}
                src={record?.photo?.url ?? ''}
                uri={record?.photo?.uri ?? null}
                alt={person.name}
                sizeClasses="size-16"
                onUploaded={updated => {
                    patchDirectoryPerson(queryClient, person.id, updated as Partial<ISponsored>)
                    /* La foto nueva rehace sus piezas del mes: Hoy y Mi unidad las vuelven a pedir para verlas rehacerse */
                    queryClient.invalidateQueries({ queryKey: HOY_POSTS_KEY })
                }}
            />
            <div className="min-w-[180px] flex-1 leading-snug">
                <b className="block text-[13px] font-extrabold">{hasPhoto ? 'Su foto' : 'Falta su foto'}</b>
                <small className="block text-[12px] text-muted-foreground">
                    {hasPhoto
                        ? 'Es la que sale en sus reconocimientos. Tócala para cambiarla.'
                        : 'Tócala para subirla: se usa en todos sus reconocimientos.'}
                    {record?.account ? ` · Cuenta ${record.account}` : ''}
                </small>
                {!shown && <small className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-bold text-muted-foreground"><EyeOffIcon className="size-3.5" /> Oculta en reportes</small>}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
                <button type="button" onClick={onEdit} className={ACTION}>
                    <PencilIcon /> Editar su apodo, nombre y sexo
                </button>
                {record && (
                    <button type="button" onClick={toggleDisplay} disabled={busy === 'display'} className={ACTION}>
                        {busy === 'display' ? <Spinner size="xs" className="w-auto" /> : shown ? <EyeOffIcon /> : <EyeIcon />}
                        {shown ? 'Ocultar en reportes' : 'Mostrar en reportes'}
                    </button>
                )}
                {record && (
                    <AlertConfirm
                        trigger={
                            <button type="button" disabled={busy === 'remove'} className={cn(ACTION, 'text-red-600 dark:text-red-400')}>
                                {busy === 'remove' ? <Spinner size="xs" className="w-auto" /> : <Trash2Icon />}
                                Quitar de mi {t('group')}
                            </button>
                        }
                        description={`Dejará de estar en tu lista de ${t('members')}.`}
                        onConfirm={remove}
                    />
                )}
            </div>
        </div>
    )
}

export default PersonTools
