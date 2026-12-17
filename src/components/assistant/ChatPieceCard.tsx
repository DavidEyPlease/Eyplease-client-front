import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { CheckIcon, CopyIcon, DownloadIcon, Loader2Icon, RadioIcon, RefreshCwIcon, Share2Icon } from 'lucide-react'
import { toast } from 'sonner'

import { API_ROUTES } from '@/constants/api'
import useFiles from '@/hooks/useFiles'
import usePieceShare, { announceCopied, copyPieceMessage, pieceFileName, toastCopyFailed, toastMessageCopied } from '@/hooks/usePieceShare'
import useRequestQuery from '@/hooks/useRequestQuery'
import { IChatPiece, IChatPieceFile } from '@/interfaces/chat'
import { copyText, IOS_SHARE_HINT, isIOS } from '@/lib/share'
import { cn } from '@/lib/utils'
import { HOY_POSTS_KEY } from '@/pages/Hoy/hooks/useSectionPosts'
import { buildToolFileName } from '@/pages/Tools/utils'
import { queryKeys } from '@/utils/cache'

/** Proporción de la miniatura según el formato: la vertical es 9:16, la cuadrada 1:1 */
const THUMB: Record<IChatPieceFile['artifact'], string> = {
	image: 'w-[92px] aspect-[9/16]',
	image_square: 'w-[112px] aspect-square',
	video: 'w-[92px] aspect-[9/16]',
}

/**
 * Una pieza que el Asistente le enseñó en el chat («¿me compartes la de Ana?»), la entrega de un pedido
 * o una pieza de la Biblioteca.
 *
 * Descargar se comporta como en Publicaciones: la pieza sale hacia su gente, así que se marca
 * enviada sola, con «Deshacer» por si sólo quería mirarla (usePostActions.markAsSentOnDownload).
 * Los archivos se eligen por posición: las opciones de un pedido y las láminas de un carrusel
 * comparten formato, así que el formato no basta para distinguirlos.
 */
const ChatPieceCard = ({ piece }: { piece: IChatPiece }) => {
	const queryClient = useQueryClient()
	const { executing: downloading, downloadFile } = useFiles()
	const [index, setIndex] = useState(0)
	const [downloadingAll, setDownloadingAll] = useState(false)
	const [sharedAt, setSharedAt] = useState<string | null>(piece.shared_at)
	const isLibrary = piece.kind === 'library'

	/* Marcar o desmarcar mueve también las cuentas de Hoy, Publicaciones y el seguimiento de unidad */
	const { request } = useRequestQuery({
		invalidateQueries: [queryKeys.entity('posts'), queryKeys.entity('posts-stats'), queryKeys.entity('posts-coverage')],
		onError: () => { },
	})

	const file = piece.files[index] ?? piece.files[0]
	const sentUrl = API_ROUTES.POSTS.MARK_AS_SENT.replace('{id}', piece.id)

	const refreshHoy = () => queryClient.invalidateQueries({ queryKey: HOY_POSTS_KEY })

	const unmark = async () => {
		setSharedAt(null)
		try {
			await request('DELETE', sentUrl)
			refreshHoy()
		} catch {
			setSharedAt(new Date().toISOString())
			toast.error('No se pudo quitar la marca de enviada')
		}
	}

	const fileName = (item: IChatPieceFile, position: number) => isLibrary
		? buildToolFileName(piece.title, position, item.ext)
		: `${[piece.section, piece.person, piece.files.length > 1 ? item.label : null].filter(Boolean).join(' - ')}.${item.ext}`

	/* Un carrusel de la Biblioteca se baja completo, en orden (como en la Biblioteca) */
	const onDownloadAll = async () => {
		setDownloadingAll(true)
		for (const [position, item] of piece.files.entries()) {
			await downloadFile(item.uri, fileName(item, position))
		}
		setDownloadingAll(false)
	}

	/* El mensaje que va con la pieza (las metas de Zermat): en el teléfono se comparte junto con la imagen; en la
	   computadora se copia al bajarla. Sin mensaje, todo como siempre. */
	const message = piece.share_text || null
	const pieceShare = usePieceShare(message, file ?? null, pieceFileName(piece.person ?? piece.title, file?.ext ?? 'jpg'))

	const copyMessage = async () => {
		if (!message) return
		if (await copyText(message)) toastMessageCopied()
		else toastCopyFailed()
	}

	const onDownload = async () => {
		if (!file) return
		/* El mensaje se copia en el mismo toque, antes de bajar la imagen */
		const copied = copyPieceMessage(message)
		const arrived = await downloadFile(file.uri, fileName(file, piece.files.indexOf(file)))
		if (arrived) await markSent()
		/* El aviso del mensaje, al último: queda encima de «Marcada como enviada» */
		await announceCopied(copied, arrived)
	}

	/* En el teléfono: la hoja de compartir con la imagen y el mensaje. Si no se pudo, se baja y se copia. */
	const onShare = async () => {
		const outcome = await pieceShare.share()
		if (outcome === 'failed') return onDownload()
		if (outcome === 'shared') await markSent()
	}

	const markSent = async () => {
		if (!piece.can_mark_sent || sharedAt) return

		setSharedAt(new Date().toISOString())
		try {
			await request('PATCH', sentUrl)
			refreshHoy()
			toast.success('Marcada como enviada', { action: { label: 'Deshacer', onClick: unmark } })
		} catch {
			setSharedAt(null)
		}
	}

	if (!file) return null

	return (
		<div className="flex gap-3 rounded-2xl border border-border bg-background p-2.5">
			<a
				href={file.url}
				target="_blank"
				rel="noreferrer"
				title="Verla completa"
				className={cn('relative shrink-0 self-start overflow-hidden rounded-xl bg-surface-soft', THUMB[file.artifact])}
			>
				{file.artifact === 'video'
					? <video src={file.url} muted playsInline preload="metadata" className="size-full object-cover" />
					: <img src={file.url} alt={piece.title} loading="lazy" className="size-full object-cover" />}
				{piece.is_regenerating && (
					<span className="absolute inset-0 grid place-content-center bg-background/70">
						<RefreshCwIcon className="size-5 animate-spin text-primary" />
					</span>
				)}
			</a>

			<div className="flex min-w-0 flex-1 flex-col gap-1.5">
				<div className="min-w-0">
					<small className="block truncate text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{piece.section}</small>
					{piece.person && <b className="block truncate text-[13px] font-bold text-foreground">{piece.person}</b>}
				</div>

				<div className="flex flex-wrap gap-1">
					{piece.live && (
						<span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10.5px] font-semibold text-primary">
							<RadioIcon className="size-3" /> En vivo
						</span>
					)}
					{piece.is_regenerating && (
						<span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10.5px] font-semibold text-amber-600">Rehaciéndose</span>
					)}
					{sharedAt && (
						<span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-600">
							<CheckIcon className="size-3" /> Enviada
						</span>
					)}
				</div>

				{piece.files.length > 1 && (
					<div className="flex flex-wrap gap-1">
						{piece.files.map((item, position) => (
							<button
								key={`${item.artifact}-${position}`}
								type="button"
								onClick={() => setIndex(position)}
								className={cn(
									'cursor-pointer rounded-full border px-2 py-0.5 text-[10.5px] font-semibold transition-colors',
									item === file ? 'border-primary bg-primary text-white' : 'border-border text-muted-foreground hover:text-foreground',
								)}
							>
								{item.label}
							</button>
						))}
					</div>
				)}

				{message && (
					<p className="line-clamp-2 text-[11.5px] leading-snug whitespace-pre-line text-muted-foreground" title={message}>{message.replace(/\n{2,}/g, '\n')}</p>
				)}

				<div className="mt-auto flex flex-wrap gap-1.5">
					<button
						type="button"
						onClick={pieceShare.status === 'ready' ? onShare : onDownload}
						title={message ? (pieceShare.status === 'off' ? 'Baja la imagen y copia su mensaje' : 'Comparte la imagen con su mensaje') : undefined}
						disabled={downloading || downloadingAll || piece.is_regenerating || pieceShare.status === 'loading'}
						className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg bg-primary-gradient px-3 py-1.5 text-[12px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-60"
					>
						{(downloading && !downloadingAll) || pieceShare.status === 'loading' ? <Loader2Icon className="size-3.5 animate-spin" /> : pieceShare.status === 'ready' ? <Share2Icon className="size-3.5" /> : <DownloadIcon className="size-3.5" />}
						{/* En la tarjeta no cabe más: «Descargar» también copia el mensaje (y lo avisa) */}
						{pieceShare.status === 'ready' || pieceShare.status === 'loading' ? 'Compartir' : 'Descargar'}
					</button>
					{message && (
						<button
							type="button"
							onClick={copyMessage}
							className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg border border-primary px-3 py-1.5 text-[12px] font-semibold text-primary transition-colors hover:bg-primary/5"
						>
							<CopyIcon className="size-3.5" /> Copiar mensaje
						</button>
					)}
					{isLibrary && piece.files.length > 1 && (
						<button
							type="button"
							onClick={onDownloadAll}
							disabled={downloading || downloadingAll}
							className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg border border-primary px-3 py-1.5 text-[12px] font-semibold text-primary transition-colors hover:bg-primary/5 disabled:cursor-default disabled:opacity-60"
						>
							{downloadingAll ? <Loader2Icon className="size-3.5 animate-spin" /> : <DownloadIcon className="size-3.5" />}
							Todas ({piece.files.length})
						</button>
					)}
				</div>
				{pieceShare.status !== 'off' && isIOS() && <p className="text-[11px] leading-snug text-muted-foreground">{IOS_SHARE_HINT}</p>}
			</div>
		</div>
	)
}

export default ChatPieceCard
