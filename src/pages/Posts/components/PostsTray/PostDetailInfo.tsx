import { useState } from 'react'

import PrimaryButton from '@/components/common/Button'
import PieceMessage from '@/components/posts/PieceMessage'
import { Button } from '@/components/ui/button'
import useFiles from '@/hooks/useFiles'
import usePieceShare, { copyPieceMessage, pieceFileName, toastMessageCopied } from '@/hooks/usePieceShare'
import { IPost } from '@/interfaces/posts'
import { IOS_SHARE_HINT, isIOS } from '@/lib/share'
import { cn } from '@/lib/utils'
import { useCompany } from '@/utils/company'
import { formatDate } from '@/utils/dates'
import { CalendarIcon, CheckIcon, DownloadIcon, ImagesIcon, RefreshCwIcon, Share2Icon, Undo2Icon } from 'lucide-react'
import usePostActions from '../../hooks/usePostActions'
import RegeneratePhotoDialog from './RegeneratePhotoDialog'
import { canMarkPostAsSent, getAvailableMediaTypes, getPostDate, getPostMediaFile, getPostMediaLabel, isFormatRegenerating, isPostSent, MEDIA_TYPE_ICONS, PostMedia, PostMediaType } from '../../lib'

const PILL_CLASSES = 'inline-flex items-center gap-1.5 rounded-full border bg-surface-soft px-2.5 py-1 text-[11px] font-bold text-muted-foreground [&_svg]:size-3'
const ACTION_CLASSES = 'h-auto rounded-xl py-2.5 text-[12.5px] font-semibold text-muted-foreground hover:bg-surface-soft hover:text-primary'

interface Props {
	post: IPost
	media: PostMedia
	mediaType: PostMediaType
}

/** Título, metadatos y acciones de una publicación. Compartido por la tarjeta lateral y el drawer. */
const PostDetailInfo = ({ post, media, mediaType }: Props) => {
	const { requestState, markAsSent, markAsSentOnDownload, unmarkAsSent, regenerate, updateCachedPost } = usePostActions()
	const { executing, downloadFile } = useFiles()
	const [photoDialogOpen, setPhotoDialogOpen] = useState(false)

	/* Sin foto propia el render repetiría la pieza con el avatar por defecto: primero
	   se pide la foto y solo después se encola. */
	const needsPhoto = post.has_photo === false && !!post.vendorable
	/* Volver a generar, sólo si su empresa tiene piezas del render o si ESTA pieza sale del render (el cumpleaños de
	   Zermat: lo demás de Zermat lo sube el equipo terminado) */
	const canRegenerate = useCompany().can('regenerate') || !!post.regenerable

	const onRegenerate = () => {
		if (needsPhoto) {
			setPhotoDialogOpen(true)
			return
		}
		regenerate(post.id, mediaType)
	}

	const onPhotoUploaded = () => {
		updateCachedPost(post.id, { has_photo: true })
		regenerate(post.id, mediaType)
	}

	const sent = isPostSent(post)
	const regenerating = isFormatRegenerating(post, mediaType)
	const activeFile = getPostMediaFile(media, mediaType)
	const mediaTypes = getAvailableMediaTypes(media)
	const mediaLabel = getPostMediaLabel(media)
	// Con un solo formato el icono es el suyo; con varios, uno que signifique "hay más de uno".
	const MediaLabelIcon = mediaTypes.length === 1 ? MEDIA_TYPE_ICONS[mediaTypes[0]] : ImagesIcon

	/* El mensaje que va con la pieza (las metas de Zermat): en el teléfono se comparte junto con la imagen; en la
	   computadora se copia al bajarla. Sin mensaje, todo como siempre. */
	const message = post.share_text || null
	const pieceShare = usePieceShare(message, activeFile ?? null, pieceFileName(post.vendorable?.name ?? post.title, activeFile?.ext ?? 'jpg'))

	/* Sólo se marca si el archivo llegó de verdad: un fallo de descarga no es un envío. */
	const onDownload = async () => {
		if (!activeFile) return
		/* El mensaje se copia en el mismo toque, antes de bajar la imagen */
		const copied = copyPieceMessage(message)
		const arrived = await downloadFile(activeFile.uri)
		if (copied && await copied) toastMessageCopied(arrived ? 'Bajé la imagen: pégalo en WhatsApp junto con ella.' : undefined)
		if (arrived) await markAsSentOnDownload(post)
	}

	/* En el teléfono: la hoja de compartir con la imagen y el mensaje. Si no se pudo, se baja y se copia. */
	const onShare = async () => {
		const outcome = await pieceShare.share()
		if (outcome === 'failed') return onDownload()
		if (outcome === 'shared') await markAsSentOnDownload(post)
	}

	return (
		<div className="p-3.5">
			<h2 className="text-[15px] font-extrabold leading-snug tracking-tight">{post.title}</h2>

			<div className="mt-2 flex flex-wrap items-center gap-2">
				<span className={PILL_CLASSES}>
					<CalendarIcon />
					{formatDate(getPostDate(post), { formatter: { date: 'medium' }, dateOnly: true })}
				</span>
				{mediaLabel && (
					<span className={PILL_CLASSES}>
						<MediaLabelIcon />
						{mediaLabel}
					</span>
				)}
			</div>

			{message && <PieceMessage message={message} className="mt-3.5" />}

			<div className="mt-3.5 flex flex-col gap-2">
				{canMarkPostAsSent(post) && (
					/* Enviada NO es un estado muerto: se puede deshacer. Si no, quien la marcó
					   sin querer —o probó la descarga— se queda con el sello para siempre. */
					<Button
						variant="outline"
						disabled={regenerating || requestState.loading}
						onClick={() => sent ? unmarkAsSent(post.id) : markAsSent(post.id)}
						title={sent ? 'Quitar la marca de enviada' : 'Marcar esta publicación como enviada'}
						className={cn(ACTION_CLASSES, 'group w-full', sent && 'border-green-200 bg-green-50 text-green-700 hover:bg-green-100 hover:text-green-800')}
					>
						{sent ? (
							<>
								<CheckIcon className="group-hover:hidden" />
								<Undo2Icon className="hidden group-hover:block" />
								<span className="group-hover:hidden">Enviada</span>
								<span className="hidden group-hover:inline">Quitar marca</span>
							</>
						) : (
							<>
								<CheckIcon />
								Marcar como enviada
							</>
						)}
					</Button>
				)}

				<div className="flex gap-2">
					{canRegenerate && (
						<Button
							variant="outline"
							disabled={regenerating}
							onClick={onRegenerate}
							className={cn(ACTION_CLASSES, 'flex-1')}
						>
							<RefreshCwIcon className={cn(regenerating && 'animate-spin')} />
							{regenerating ? 'Generando…' : 'Volver a generar'}
						</Button>
					)}
					<PrimaryButton
						text={pieceShare.status === 'ready' ? (
							<>
								<Share2Icon className="size-4" />
								Compartir con el mensaje
							</>
						) : (
							<>
								<DownloadIcon className="size-4" />
								{message ? 'Descargar y copiar el mensaje' : 'Descargar'}
							</>
						)}
						className="w-full flex-1 justify-center rounded-xl px-3 py-2.5 text-[12.5px]"
						loading={executing || pieceShare.status === 'loading'}
						disabled={!activeFile || regenerating}
						onClick={pieceShare.status === 'ready' ? onShare : onDownload}
					/>
				</div>
				{pieceShare.status !== 'off' && isIOS() && <p className="text-[11.5px] leading-snug text-muted-foreground">{IOS_SHARE_HINT}</p>}
			</div>

			{needsPhoto && post.vendorable && (
				<RegeneratePhotoDialog
					open={photoDialogOpen}
					person={post.vendorable}
					onUploaded={onPhotoUploaded}
					onOpenChange={setPhotoDialogOpen}
				/>
			)}
		</div>
	)
}

export default PostDetailInfo
