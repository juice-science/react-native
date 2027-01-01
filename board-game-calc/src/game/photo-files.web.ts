import type { ImagePickerAsset } from 'expo-image-picker';

// Use IndexedDB for the image bytes. Only small references go into localStorage.
function transaction<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
) {
  return new Promise<T>((resolve, reject) => {
    const request = indexedDB.open('boardnote.photos', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('photos');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      try {
        const tx = db.transaction('photos', mode);
        tx.onabort = () => reject(tx.error);
        const result = run(tx.objectStore('photos'));
        tx.oncomplete = () => resolve(result.result);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}

export const photoFiles = {
  async put(id: string, asset: ImagePickerAsset) {
    const { file } = asset;
    if (!file || !asset.width || !asset.height || asset.type !== 'image')
      throw Error('열 수 없는 사진입니다.');
    await transaction('readwrite', (store) =>
      store.add(file.slice(0, file.size, file.type), id),
    );
  },
  async open(id: string) {
    const blob = await transaction('readonly', (store) => store.get(id));
    return URL.createObjectURL(blob);
  },
  async remove(ids: string[]) {
    if (ids.length)
      await transaction('readwrite', (store) => {
        const first = store.delete(ids[0]);
        for (const id of ids.slice(1)) store.delete(id);
        return first;
      });
  },
};
