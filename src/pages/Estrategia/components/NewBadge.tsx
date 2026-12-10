import { cn } from '@/lib/utils'

/**
 * «NUEVA» sobre una lámina que el banco publicó hace menos de 14 días (`is_new`). La misma de la app: pastilla magenta,
 * mayúsculas espaciadas. Abajo a la izquierda: arriba a la izquierda va el logo de ella y arriba a la derecha el contador.
 */
const NewBadge = ({ className }: { className?: string }) => (
    <span className={cn('pointer-events-none absolute bottom-2.5 left-2.5 z-[2] rounded-full bg-[#E5077D] px-2 py-0.5 text-[9.5px] font-extrabold tracking-widest text-white shadow-[0_4px_10px_-4px_rgba(0,0,0,.45)]', className)}>NUEVA</span>
)

export default NewBadge
