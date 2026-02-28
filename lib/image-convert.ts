/**
 * Converts an image File to a JPEG data URL.
 * Handles HEIC/HEIF files by converting them to JPEG using heic2any.
 * For other formats, uses FileReader directly.
 */
export async function fileToDataUrl(file: File): Promise<string> {
    const isHeic = file.type === 'image/heic' || file.type === 'image/heif'
        || file.name.toLowerCase().endsWith('.heic')
        || file.name.toLowerCase().endsWith('.heif');

    if (isHeic) {
        // Dynamically import heic2any to avoid SSR issues
        const heic2any = (await import('heic2any')).default;
        const jpegBlob = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.85 });
        const blob = Array.isArray(jpegBlob) ? jpegBlob[0] : jpegBlob;
        return new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
        });
    }

    return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}
