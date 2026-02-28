/**
 * IndexedDB-based image storage.
 * Stores image blobs in IndexedDB to avoid hitting the ~5MB localStorage quota.
 * Images are referenced in the Zustand store by key (e.g. "idb://img_1234_abc").
 */

const DB_NAME = 'oxfordy-images';
const DB_VERSION = 1;
const STORE_NAME = 'images';

function openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME);
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

/** Generate a unique key for an image */
export function generateImageKey(): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    return `idb://img_${timestamp}_${random}`;
}

/** Check if a URL is an IndexedDB reference */
export function isIdbUrl(url: string | undefined): boolean {
    return !!url && url.startsWith('idb://');
}

/** Save an image data URL to IndexedDB, returns the key */
export async function saveImage(key: string, dataUrl: string): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        // Strip the "idb://" prefix for the actual storage key
        const storageKey = key.replace('idb://', '');
        store.put(dataUrl, storageKey);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

/** Retrieve an image data URL from IndexedDB */
export async function getImage(key: string): Promise<string | null> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const storageKey = key.replace('idb://', '');
        const request = store.get(storageKey);
        request.onsuccess = () => resolve(request.result ?? null);
        request.onerror = () => reject(request.error);
    });
}

/** Delete an image from IndexedDB */
export async function deleteImage(key: string): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const storageKey = key.replace('idb://', '');
        store.delete(storageKey);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}
