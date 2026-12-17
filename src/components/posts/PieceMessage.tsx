import { useState } from 'react'
import { CopyIcon, MessageSquareTextIcon } from 'lucide-react'

import { toastCopyFailed, toastMessageCopied } from '@/hooks/usePieceShare'
import { copyText } from '@/lib/share'
import { cn } from '@/lib/utils'

interface Props {
    message: string
    className?: string
}

/**
 * El mensaje que va con la pieza (las metas de Zermat): se ve, se copia con un toque y se abre completo. Al compartir o
 * descargar la pieza se copia solo; esto es para verlo y para volver a copiarlo.
 */
const PieceMessage = ({ message, className }: Props) => {
    const [open, setOpen] = useState(false)

    const copy = async () => {
        if (await copyText(message)) toastMessageCopied()
        else toastCopyFailed()
    }

    return (
        <div className={cn('rounded-[13px] border border-border bg-foreground/[0.03] p-3', className)}>
            <div className="flex items-center justify-between gap-2">
                <p className="inline-flex min-w-0 items-center gap-1.5 text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                    <MessageSquareTextIcon className="size-3.5 shrink-0" /> <span className="truncate">El mensaje de la pieza</span>
                </p>
                <button type="button" onClick={copy} className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#6C47FF]/10 px-3 text-[11.5px] font-bold text-[#5B3BE0] transition-colors hover:bg-[#6C47FF]/15 dark:bg-white/10 dark:text-[#CFC3FF] dark:hover:bg-white/15">
                    <CopyIcon className="size-3.5" /> Copiar mensaje
                </button>
            </div>
            <p className={cn('mt-2 text-[12.5px] leading-snug whitespace-pre-line text-foreground/85 select-text', !open && 'line-clamp-3')}>
                {open ? message : message.replace(/\n{2,}/g, '\n')}
            </p>
            <button type="button" onClick={() => setOpen(value => !value)} className="mt-1 cursor-pointer text-[11.5px] font-bold text-[#5B3BE0] hover:underline dark:text-[#CFC3FF]">
                {open ? 'Ver menos' : 'Ver el mensaje completo'}
            </button>
        </div>
    )
}

export default PieceMessage
