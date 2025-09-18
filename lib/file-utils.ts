// File format utilities for PixFix
export interface FileFormatInfo {
    mimeType: string;
    extension: string;
    isSupported: boolean;
    maxSize?: number; // in bytes
    description: string;
}

export const SUPPORTED_FORMATS: Record<string, FileFormatInfo> = {
    // Raster formats
    'image/jpeg': {
        mimeType: 'image/jpeg',
        extension: 'jpg',
        isSupported: true,
        maxSize: 10 * 1024 * 1024, // 10MB
        description: 'JPEG Image'
    },
    'image/jpg': {
        mimeType: 'image/jpeg',
        extension: 'jpg',
        isSupported: true,
        maxSize: 10 * 1024 * 1024,
        description: 'JPEG Image'
    },
    'image/png': {
        mimeType: 'image/png',
        extension: 'png',
        isSupported: true,
        maxSize: 10 * 1024 * 1024,
        description: 'PNG Image'
    },
    'image/webp': {
        mimeType: 'image/webp',
        extension: 'webp',
        isSupported: true,
        maxSize: 10 * 1024 * 1024,
        description: 'WebP Image'
    },
    'image/gif': {
        mimeType: 'image/gif',
        extension: 'gif',
        isSupported: true,
        maxSize: 5 * 1024 * 1024, // 5MB for GIFs
        description: 'GIF Image'
    },
    'image/bmp': {
        mimeType: 'image/bmp',
        extension: 'bmp',
        isSupported: true,
        maxSize: 10 * 1024 * 1024,
        description: 'Bitmap Image'
    },
    'image/tiff': {
        mimeType: 'image/tiff',
        extension: 'tiff',
        isSupported: true,
        maxSize: 10 * 1024 * 1024,
        description: 'TIFF Image'
    },
    'image/avif': {
        mimeType: 'image/avif',
        extension: 'avif',
        isSupported: true,
        maxSize: 10 * 1024 * 1024,
        description: 'AVIF Image'
    },
    'image/heic': {
        mimeType: 'image/heic',
        extension: 'heic',
        isSupported: true,
        maxSize: 10 * 1024 * 1024,
        description: 'HEIC Image'
    },
    'image/heif': {
        mimeType: 'image/heif',
        extension: 'heif',
        isSupported: true,
        maxSize: 10 * 1024 * 1024,
        description: 'HEIF Image'
    },
    // Vector formats (will be converted to raster)
    'image/svg+xml': {
        mimeType: 'image/svg+xml',
        extension: 'svg',
        isSupported: true,
        maxSize: 2 * 1024 * 1024, // 2MB for SVG
        description: 'SVG Vector Image'
    }
};

export const UNSUPPORTED_FORMATS: Record<string, FileFormatInfo> = {
    'image/psd': {
        mimeType: 'image/psd',
        extension: 'psd',
        isSupported: false,
        description: 'Photoshop Document (Not Supported)'
    },
    'image/raw': {
        mimeType: 'image/raw',
        extension: 'raw',
        isSupported: false,
        description: 'RAW Image (Not Supported)'
    }
};

export function getFileFormatInfo(mimeType: string): FileFormatInfo | null {
    return SUPPORTED_FORMATS[mimeType] || UNSUPPORTED_FORMATS[mimeType] || null;
}

export function isFileFormatSupported(mimeType: string): boolean {
    const formatInfo = getFileFormatInfo(mimeType);
    return formatInfo?.isSupported || false;
}

export function validateFileSize(file: File): { isValid: boolean; error?: string } {
    const formatInfo = getFileFormatInfo(file.type);

    if (!formatInfo) {
        return { isValid: false, error: 'Unsupported file format' };
    }

    if (!formatInfo.isSupported) {
        return { isValid: false, error: `${formatInfo.description}. Please use a supported format.` };
    }

    if (formatInfo.maxSize && file.size > formatInfo.maxSize) {
        const maxSizeMB = Math.round(formatInfo.maxSize / (1024 * 1024));
        return { isValid: false, error: `File too large. Maximum size: ${maxSizeMB}MB` };
    }

    return { isValid: true };
}

export function getFileExtension(filename: string): string {
    return filename.split('.').pop()?.toLowerCase() || '';
}

export function getMimeTypeFromExtension(extension: string): string | null {
    const ext = extension.toLowerCase();
    for (const [mimeType, info] of Object.entries(SUPPORTED_FORMATS)) {
        if (info.extension === ext) {
            return mimeType;
        }
    }
    return null;
}

export function convertToSupportedFormat(file: File): Promise<File> {
    return new Promise((resolve, reject) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();

        img.onload = () => {
            // Set canvas dimensions
            canvas.width = img.width;
            canvas.height = img.height;

            // Draw image on canvas
            ctx?.drawImage(img, 0, 0);

            // Convert to PNG (most compatible format)
            canvas.toBlob((blob) => {
                if (blob) {
                    const convertedFile = new File([blob],
                        file.name.replace(/\.[^/.]+$/, '.png'),
                        { type: 'image/png' }
                    );
                    resolve(convertedFile);
                } else {
                    reject(new Error('Failed to convert image'));
                }
            }, 'image/png', 0.95);
        };

        img.onerror = () => {
            reject(new Error('Failed to load image'));
        };

        // Load the image
        const reader = new FileReader();
        reader.onload = (e) => {
            img.src = e.target?.result as string;
        };
        reader.readAsDataURL(file);
    });
}

export function getAcceptedFileTypes(): string {
    return Object.keys(SUPPORTED_FORMATS).join(',');
}

export function formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function getSupportedFormatsList(): string[] {
    return Object.values(SUPPORTED_FORMATS).map(format => format.extension.toUpperCase());
}
