/** Deja un nombre de archivo sólo con letras sin acento, números, «_» y «-» (lo demás pasa a «_») */
export const sanitizeFileName = (fileName: string): string => {
    return fileName.replace(/[^a-z0-9_-]/gi, '_')
}
