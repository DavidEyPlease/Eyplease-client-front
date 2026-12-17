import { useEffect, useRef } from 'react'
import useSearchInput from '@/hooks/useSearchInput'
import TextInput from '../common/Inputs/TextInput'
import { IconClear } from '../Svg/IconClear'
import { IconSearch } from '../Svg/IconSearch'

interface Props {
    placeholder?: string
    value?: string;
    onSubmitSearch: (_value: string) => void
    /** Busca mientras escribe (tras una pausa corta), sin esperar el Enter */
    live?: boolean
}

const SearchInput = ({ value, placeholder, onSubmitSearch, live = false }: Props) => {
    const { text, onSubmit, onChange, onClearSearch } = useSearchInput({
        value: value || '',
        onValueChange: onSubmitSearch,
    })

    /* En vivo: manda lo escrito cuando deja de teclear 350 ms (no en cada letra). El primer render no busca. */
    const sent = useRef(value || '')
    useEffect(() => {
        if (!live || text === sent.current) return
        const timer = setTimeout(() => {
            sent.current = text
            onSubmitSearch(text.trim())
        }, 350)
        return () => clearTimeout(timer)
    }, [live, text, onSubmitSearch])

    const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            onSubmit(e)
        }
    }

    return (
        <div className="relative">
            <TextInput
                label=''
                value={text}
                placeholder={placeholder}
                className='rounded-full pr-9 text-sm font-medium'
                startContent={<IconSearch />}
                onChange={onChange}
                onKeyDown={onKeyDown}
            />
            {text && <button className='absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-primary dark:text-white' onClick={onClearSearch}><IconClear /></button>}
        </div>
    )
}

export default SearchInput