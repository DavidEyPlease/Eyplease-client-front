import { IPost } from '@/interfaces/posts'
import { cn } from '@/lib/utils'
import { getPostMediaFile, POST_MEDIA_TYPES, PostMedia as PostMediaFiles, PostMediaType, regeneratingLabel, showsWholeVertical } from '../../lib'

interface Props {
	post: IPost
	media: PostMediaFiles
	mediaType: PostMediaType
	/** 'cover' recorta al 4/5 de la tarjeta; 'contain' muestra la pieza completa (drawer). */
	fit: 'cover' | 'contain'
	regenerating?: boolean
}

const PostMedia = ({ post, media, mediaType, fit, regenerating }: Props) => {
	const showVideo = mediaType === POST_MEDIA_TYPES.VIDEO && !!media.video
	const image = getPostMediaFile(media, mediaType)
	// La cuadrada dentro del marco vertical de la tarjeta: `contain` para no recortarla. Tampoco se recorta la vertical
	// de una sección de lista (el Top 10 de Zermat): recortada escondía los últimos lugares.
	const crop = fit === 'cover' && mediaType !== POST_MEDIA_TYPES.IMAGE_SQUARE && !showsWholeVertical(post.newsletter_section?.sectionKey)

	return (
		<div className="relative bg-surface-soft">
			{showVideo ? (
				<video
					src={media.video!.url}
					controls
					className={cn('w-full bg-black object-contain', fit === 'cover' ? 'aspect-4/5' : 'max-h-[80vh]')}
				/>
			) : (
				image && (
					<img
						src={image.url}
						alt={post.title}
						className={cn(
							'w-full',
							fit === 'cover' ? 'aspect-4/5' : 'h-auto',
							crop ? 'object-cover' : 'object-contain',
						)}
					/>
				)
			)}

			{regenerating && (
				<div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-black/60 px-6 text-center text-white backdrop-blur-sm">
					<span className="size-7 animate-spin rounded-full border-[3px] border-white/30 border-t-white" />
					<span className="text-[12.5px] font-semibold">{regeneratingLabel(mediaType)}</span>
				</div>
			)}
		</div>
	)
}

export default PostMedia
