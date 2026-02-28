"use client";

import { useState, useEffect } from 'react';
import { isIdbUrl, getImage } from '@/lib/image-store';

/**
 * Hook that resolves an image URL. If the URL is an idb:// reference,
 * it loads the actual data URL from IndexedDB. Otherwise returns the URL as-is.
 */
export function useResolvedImageUrl(imageUrl: string | undefined): string | undefined {
    const [resolvedUrl, setResolvedUrl] = useState<string | undefined>(
        // For non-idb URLs, set immediately to avoid flicker
        imageUrl && !isIdbUrl(imageUrl) ? imageUrl : undefined
    );

    useEffect(() => {
        if (!imageUrl) {
            setResolvedUrl(undefined);
            return;
        }

        if (!isIdbUrl(imageUrl)) {
            setResolvedUrl(imageUrl);
            return;
        }

        // Skip IndexedDB access during SSR
        if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
            return;
        }

        let cancelled = false;
        getImage(imageUrl)
            .then((dataUrl) => {
                if (!cancelled) {
                    setResolvedUrl(dataUrl ?? undefined);
                }
            })
            .catch((err) => {
                console.error('Failed to resolve image from IndexedDB:', imageUrl, err);
            });

        return () => { cancelled = true; };
    }, [imageUrl]);

    return resolvedUrl;
}
