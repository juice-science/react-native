import { File, Paths } from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';

// Resolve from the current documents directory, which can move between launches.
function file(id: string) {
  if (!/^[a-z0-9-]+$/i.test(id)) throw Error('잘못된 사진 번호입니다.');
  return new File(Paths.document, 'boardnote-photo-' + id);
}

export const photoFiles = {
  async put(id: string, asset: ImagePickerAsset) {
    await new File(asset.uri).copy(file(id));
  },
  async open(id: string) {
    return file(id).uri;
  },
  async remove(ids: string[]) {
    for (const id of ids) {
      const photo = file(id);
      if (photo.exists) photo.delete();
    }
  },
};
