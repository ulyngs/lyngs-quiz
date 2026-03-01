/**
 * IndexedDB-based image storage.
 * Stores image blobs in IndexedDB to avoid hitting the ~5MB localStorage quota.
 * Images are referenced in the Zustand store by key (e.g. "idb://img_1234_abc").
 */

const DB_NAME = 'lyngs-quiz-images';
const OLD_DB_NAME = 'oxfordy-images';
const DB_VERSION = 1;
const STORE_NAME = 'images';

let migrationDone = false;

/** Migrate images from old DB to new DB if needed */
async function migrateFromOldDB(): Promise<void> {
    if (migrationDone) return;
    migrationDone = true;

    // Check if old DB exists
    const databases = await indexedDB.databases?.();
    if (!databases) return; // browsers that don't support databases()

    const oldDbExists = databases.some(db => db.name === OLD_DB_NAME);
    if (!oldDbExists) return;

    try {
        // Open old DB
        const oldDb = await new Promise<IDBDatabase>((resolve, reject) => {
            const req = indexedDB.open(OLD_DB_NAME, DB_VERSION);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });

        if (!oldDb.objectStoreNames.contains(STORE_NAME)) {
            oldDb.close();
            return;
        }

        // Read all images from old DB
        const images = await new Promise<Array<{ key: IDBValidKey, value: string }>>((resolve, reject) => {
            const tx = oldDb.transaction(STORE_NAME, 'readonly');
            const store = tx.objectStore(STORE_NAME);
            const results: Array<{ key: IDBValidKey, value: string }> = [];
            const cursor = store.openCursor();
            cursor.onsuccess = () => {
                const c = cursor.result;
                if (c) {
                    results.push({ key: c.key, value: c.value });
                    c.continue();
                } else {
                    resolve(results);
                }
            };
            cursor.onerror = () => reject(cursor.error);
        });

        oldDb.close();

        if (images.length === 0) return;

        // Write all images to new DB
        const newDb = await openDBDirect();
        await new Promise<void>((resolve, reject) => {
            const tx = newDb.transaction(STORE_NAME, 'readwrite');
            const store = tx.objectStore(STORE_NAME);
            for (const img of images) {
                store.put(img.value, img.key);
            }
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
        newDb.close();

        // Delete old DB
        indexedDB.deleteDatabase(OLD_DB_NAME);
        console.log(`Migrated ${images.length} images from ${OLD_DB_NAME} to ${DB_NAME}`);
    } catch (err) {
        console.warn('Image migration failed:', err);
    }
}

function openDBDirect(): Promise<IDBDatabase> {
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

async function openDB(): Promise<IDBDatabase> {
    await migrateFromOldDB();
    return openDBDirect();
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
