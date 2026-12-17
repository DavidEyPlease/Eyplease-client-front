import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { canShareFiles, copyText, sharePieceWithMessage } from '@/lib/share'
import { getFileByUri } from '@/utils/apiUtils'

/** off: en la computadora (o sin mensaje) · loading: bajando la imagen · ready: lista para la hoja · failed: no bajó */
export type PieceShareStatus = 'off' | 'loading' | 'ready' | 'failed'
export type PieceShareOutcome = 'shared' | 'canceled' | 'failed'

interface ShareableFile {
    uri: string
    ext: string
}

/** Pantalla táctil: el teléfono o la tableta. En la computadora la pieza se baja y el mensaje se copia. */
const touchScreen = () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches

/** ¿Aquí se comparte con la hoja del teléfono? (sabe compartir archivos y es pantalla táctil) */
export const sharesWithSheet = (): boolean => canShareFiles() && touchScreen()

/** Copia el mensaje SIN esperar (en el mismo toque, antes de cualquier descarga): la promesa dice si se pudo. */
export const copyPieceMessage = (message: string | null | undefined): Promise<boolean> | null => message ? copyText(message) : null

/**
 * Una pieza con su mensaje (`share_text`, las metas de Zermat). En el teléfono la imagen se baja ANTES del toque: así
 * «Compartir» abre la hoja en el mismo toque (si se baja al tocar, el teléfono ya no deja abrirla). Sin mensaje, o en la
 * computadora, no hace nada: la pieza se comparte como siempre.
 */
const usePieceShare = (message: string | null | undefined, file: ShareableFile | null, fileName: string) => {
    const [withSheet] = useState(sharesWithSheet)
    const isImage = !!file && file.ext !== 'mp4'
    const uri = withSheet && !!message && isImage ? file.uri : null
    const type = file?.ext === 'png' ? 'image/png' : 'image/jpeg'
    const [loaded, setLoaded] = useState<{ uri: string, file: File | null } | null>(null)

    useEffect(() => {
        if (!uri) return
        let canceled = false
        getFileByUri(uri)
            .then(blob => {
                if (canceled) return
                setLoaded({ uri, file: blob instanceof Blob && blob.size ? new File([blob], fileName, { type }) : null })
            })
            .catch(() => { if (!canceled) setLoaded({ uri, file: null }) })
        return () => { canceled = true }
    }, [uri, fileName, type])

    const current = uri && loaded?.uri === uri ? loaded : null
    const status: PieceShareStatus = !uri ? 'off' : !current ? 'loading' : current.file ? 'ready' : 'failed'

    /** Abre la hoja con la imagen y el mensaje (antes lo copia). «failed»: no se pudo; toca bajarla y copiarlo. */
    const share = async (): Promise<PieceShareOutcome> => {
        if (!message || !current?.file) return 'failed'
        try {
            await sharePieceWithMessage(current.file, message)
            return 'shared'
        } catch (error) {
            return (error as { name?: string } | null)?.name === 'AbortError' ? 'canceled' : 'failed'
        }
    }

    return { status, share }
}

/** El aviso de «Mensaje copiado», el mismo en todos lados. */
export const toastMessageCopied = (description = 'Pégalo en WhatsApp junto con la imagen.') =>
    toast.success('Mensaje copiado', { description })

export const toastCopyFailed = () => toast.error('No se pudo copiar el mensaje. Selecciónalo y cópialo a mano.')

/** Tras bajar la pieza: avisa que el mensaje quedó copiado o, si el navegador no dejó, que se copie a mano. */
export const announceCopied = async (copied: Promise<boolean> | null, arrived: boolean) => {
    if (!copied) return
    if (await copied) toastMessageCopied(arrived ? 'Bajé la imagen: pégalo en WhatsApp junto con ella.' : undefined)
    else toastCopyFailed()
}

/** Nombre del archivo que se comparte: el de la persona, sin acentos ni signos. */
export const pieceFileName = (name: string, ext: string) =>
    `${name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'pieza'}.${ext || 'jpg'}`

export default usePieceShare
