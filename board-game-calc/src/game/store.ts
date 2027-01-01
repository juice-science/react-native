import { create } from 'zustand';
import { type Game, type GamePhoto, decode, encode, uid } from './model';
import { type SavedTemplate, type Template, templateData } from './templates';
import { disk } from './storage';
import { photoFiles } from './photo-files';
import type { ImagePickerAsset } from 'expo-image-picker';

const prefix = 'boardnote.v1.';
const rulePrefix = 'boardnote.rules.v1.';
type Library = {
  ready: boolean;
  error: string;
  games: Game[];
  templates: SavedTemplate[];
  saveTemplate: (data: Template, id?: string) => SavedTemplate;
  removeTemplate: (id: string) => void;
  load: () => void;
  save: (game: Game) => void;
  startGame: (game: Game, cover?: ImagePickerAsset) => Promise<void>;
  addPhotos: (id: string, assets: ImagePickerAsset[]) => Promise<void>;
  removePhoto: (id: string, photoId: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
};
function persist(write: () => void) {
  try {
    write();
  } catch {
    throw Error(
      '저장하지 못했습니다. 기기의 저장 공간과 접근 권한을 확인해 주세요.',
    );
  }
}
// Commit photo references only after all copies have succeeded.
async function storePhotos(
  turn: number,
  assets: ImagePickerAsset[],
  commit: (photos: GamePhoto[]) => void,
) {
  const time = Date.now();
  const photos = assets.map(() => ({ id: uid(), turn, time }));
  try {
    for (const [i, photo] of photos.entries()) {
      await photoFiles.put(photo.id, assets[i]);
    }
    commit(photos.reverse());
  } catch {
    await photoFiles.remove(photos.map((p) => p.id)).catch(() => {});
    throw Error(
      '사진을 저장하지 못했습니다. 사진 형식과 기기 저장 공간을 확인해 주세요.',
    );
  }
}
async function deletePhotos(ids: string[]) {
  if (!ids.length) return;
  try {
    await photoFiles.remove(ids);
  } catch {
    throw Error(
      '기록은 삭제했지만 기기에서 일부 사진 파일을 지우지 못했습니다.',
    );
  }
}
export const useLibrary = create<Library>((set, get) => ({
  ready: false,
  error: '',
  games: [],
  templates: [],
  load: () => {
    const games: Game[] = [];
    const templates: SavedTemplate[] = [];
    let error = '';
    try {
      for (const key of disk.keys()) {
        try {
          if (key.startsWith(rulePrefix)) {
            const saved = JSON.parse(disk.get(key) ?? '');
            if (!Number.isFinite(saved.updated)) throw Error();
            templates.push({
              ...templateData(saved),
              id: key.slice(rulePrefix.length),
              updated: saved.updated,
            });
          } else if (key.startsWith(prefix)) {
            const g = decode(disk.get(key) ?? '');
            if (prefix + g.id !== key) throw Error();
            games.push(g);
          }
        } catch {
          error =
            '일부 게임이나 룰을 읽지 못했습니다. 원본 기록은 보존했습니다.';
        }
      }
    } catch {
      error = '기기 저장소에 접근할 수 없습니다.';
    }
    set({
      games: games.sort((a, b) => b.updated - a.updated),
      templates: templates.sort((a, b) => b.updated - a.updated),
      ready: true,
      error,
    });
  },
  saveTemplate: (data, id = uid()) => {
    const saved = { ...templateData(data), id, updated: Date.now() };
    persist(() => disk.put(rulePrefix + id, JSON.stringify(saved)));
    set((s) => ({
      templates: [saved, ...s.templates.filter((t) => t.id !== id)],
    }));
    return saved;
  },
  removeTemplate: (id) => {
    persist(() => disk.remove(rulePrefix + id));
    set((s) => ({ templates: s.templates.filter((t) => t.id !== id) }));
  },
  save: (game) => {
    persist(() => disk.put(prefix + game.id, encode(game)));
    set((state) => ({
      games: [game, ...state.games.filter((g) => g.id !== game.id)],
    }));
  },
  startGame: async (game, cover) => {
    if (!cover) return get().save(game);
    await storePhotos(game.turn, [cover], ([photo]) => {
      get().save({ ...game, photos: [{ ...photo, cover: true }] });
    });
  },
  addPhotos: async (id, assets) => {
    const game = get().games.find((g) => g.id === id);
    if (!game || !assets.length) return;
    await storePhotos(game.turn, assets, (photos) => {
      // The user may have advanced a turn or deleted the game during a copy.
      const latest = get().games.find((g) => g.id === id);
      if (!latest) throw Error();
      get().save({
        ...latest,
        updated: Date.now(),
        photos: [...photos, ...latest.photos],
      });
    });
  },
  removePhoto: async (id, photoId) => {
    const game = get().games.find((g) => g.id === id);
    if (!game?.photos.some((p) => p.id === photoId)) return;
    get().save({
      ...game,
      updated: Date.now(),
      photos: game.photos.filter((p) => p.id !== photoId),
    });
    await deletePhotos([photoId]);
  },
  remove: async (id) => {
    const game = get().games.find((g) => g.id === id);
    persist(() => disk.remove(prefix + id));
    set((state) => ({ games: state.games.filter((g) => g.id !== id) }));
    if (game) await deletePhotos(game.photos.map((p) => p.id));
  },
}));
