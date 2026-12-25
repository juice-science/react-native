import { create } from 'zustand';
import { type Game, decode, encode, uid } from './model';
import { type SavedTemplate, type Template, templateData } from './templates';
import { disk } from './storage';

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
  remove: (id: string) => void;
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
export const useLibrary = create<Library>((set) => ({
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
  remove: (id) => {
    persist(() => disk.remove(prefix + id));
    set((state) => ({ games: state.games.filter((g) => g.id !== id) }));
  },
}));
