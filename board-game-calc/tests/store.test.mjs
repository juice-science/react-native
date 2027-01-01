import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import 'fake-indexeddb/auto';
import { photoFiles } from '../src/game/photo-files.web.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyAction,
  createGame,
  current,
  presets,
  resourceLabel,
  rankName,
  undo,
  decode,
  encode,
} from '../src/game/model.ts';
import { disk } from '../src/game/storage.web.ts';

// Match Metro's web module selection in Node, with an isolated in-memory Web Storage.
registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.includes('/src/game/')) {
      if (specifier === './templates') return next('./templates.ts', context);
      if (specifier === './storage') return next('./storage.web.ts', context);
      if (specifier === './photo-files')
        return next('./photo-files.web.ts', context);
      if (specifier === './model') return next('./model.ts', context);
    }
    return next(specifier, context);
  },
});
const { useLibrary } = await import('../src/game/store.ts');
const { readCode, shareCode } = await import('../src/game/templates.ts');
const setup = {
  players: [
    { name: '1', color: 'red' },
    { name: '2', color: 'blue' },
  ],
  title: '한 판',
  ...presets[1].rules,
};
const image = {
  file: new File(
    [readFileSync(new URL('../assets/images/favicon.png', import.meta.url))],
    'board.png',
    { type: 'image/png' },
  ),
  type: 'image',
  width: 48,
  height: 48,
  uri: 'blob:temporary',
};

test('게임 생성 때 저장한 기본 사진은 진행 사진 삭제 후 다시 첫 사진이 된다', async () => {
  const library = useLibrary.getState();
  const game = createGame(setup);
  const latest = () =>
    useLibrary.getState().games.find((g) => g.id === game.id);
  await library.startGame(game, image);
  const [cover] = latest().photos;
  assert.equal(cover.cover, true);
  assert.equal(latest().history.length, 0);
  library.save(applyAction(latest(), { type: 'turn' }));
  await library.addPhotos(game.id, [image]);
  library.load();
  const [progress, original] = latest().photos;
  assert.equal(progress.turn, 1);
  assert.deepEqual(original, cover);
  assert.equal(undo(latest()).photos[1].cover, true);
  assert.doesNotMatch(
    shareCode({ title: game.title, playerCount: 2, rules: latest() }),
    /photos|cover/,
  );
  await library.removePhoto(game.id, progress.id);
  library.load();
  assert.deepEqual(latest().photos, [cover]);
  URL.revokeObjectURL(await photoFiles.open(cover.id));
  await library.remove(game.id);
  await assert.rejects(photoFiles.open(cover.id));
});

test('기본 사진 저장 실패 시 빈 게임을 남기지 않고 사진 없이도 시작할 수 있다', async () => {
  const library = useLibrary.getState();
  const game = createGame(setup);
  await assert.rejects(
    library.startGame(game, { ...image, width: 0 }),
    /저장하지 못했습니다/,
  );
  library.load();
  assert.equal(useLibrary.getState().games.length, 0);
  await library.startGame(game);
  assert.deepEqual(useLibrary.getState().games, [game]);
  await library.remove(game.id);
});

test('자원 이모지는 이름과 별도로 저장되고 게임 중 추가, 거래, 순위 및 룰 공유에 표시된다', () => {
  const resource = { name: '점수', initial: 1, emoji: '⭐' };
  const game = createGame({ ...setup, resources: [resource], rank: 0 });
  const extra = { name: '광부', initial: 3, emoji: '👩🏽‍🔧' };
  const next = applyAction(game, { type: 'resource', resource: extra });
  const sent = applyAction(next, {
    type: 'send',
    from: 0,
    to: 1,
    resource: 1,
    amount: 2,
    note: '',
  });
  const restored = decode(encode(sent));
  assert.equal(rankName(restored), '⭐ 점수');
  assert.deepEqual(restored.balances, [
    [1, 1],
    [1, 5],
  ]);
  assert.deepEqual(restored.resources, [resource, extra]);
  for (const { label } of restored.history)
    assert.ok(label.includes('👩🏽‍🔧 광부'));
  assert.equal(resourceLabel({ name: '현금', initial: 0 }), '현금');
  const shared = readCode(
    shareCode({ title: game.title, playerCount: 2, rules: restored }),
  );
  assert.deepEqual(shared.rules.resources, restored.resources);
  assert.throws(() =>
    applyAction(game, {
      type: 'resource',
      resource: { ...resource, emoji: '🌷' },
    }),
  );
  assert.throws(
    () => createGame({ ...setup, resources: [{ ...resource, emoji: 42 }] }),
    /이모지/,
  );
});

test('사진 여러 장의 원본과 턴을 복원하고 실행 취소, 룰 공유 및 다른 게임과 분리한다', async () => {
  const library = useLibrary.getState();
  const a = applyAction(createGame(setup), { type: 'turn' });
  const b = createGame(setup);
  library.save(a);
  library.save(b);
  const earlier = {
    ...image,
    file: new File(
      [readFileSync(new URL('../assets/flags/kr.png', import.meta.url))],
      'earlier.png',
      { type: 'image/png' },
    ),
  };
  const pending = library.addPhotos(a.id, [earlier, image]);
  library.save(applyAction(a, { type: 'turn' }));
  await pending;
  await library.addPhotos(b.id, [image]);
  const { useLibrary: fresh } = await import('../src/game/store.ts?photos');
  fresh.getState().load();
  const saved = fresh.getState().games.find((g) => g.id === a.id);
  const other = fresh.getState().games.find((g) => g.id === b.id);
  assert.equal(saved.turn, 2);
  assert.deepEqual(
    saved.photos.map((p) => p.turn),
    [1, 1],
  );
  assert.deepEqual(undo(saved).photos, saved.photos);
  const [first, second] = saved.photos;
  assert.notEqual(first.id, second.id);
  assert.doesNotMatch(encode(saved), /blob:|board.png|base64/);
  assert.doesNotMatch(
    shareCode({ title: '테스트', playerCount: 2, rules: saved }),
    /photos/,
  );
  const src = await photoFiles.open(first.id);
  try {
    const bytes = await (await fetch(src)).arrayBuffer();
    assert.deepEqual(bytes, await image.file.arrayBuffer());
  } finally {
    URL.revokeObjectURL(src);
  }
  await fresh.getState().removePhoto(a.id, first.id);
  fresh.getState().load();
  assert.deepEqual(fresh.getState().games.find((g) => g.id === a.id).photos, [
    second,
  ]);
  await assert.rejects(photoFiles.open(first.id));
  const previous = await photoFiles.open(second.id);
  try {
    const bytes = await (await fetch(previous)).arrayBuffer();
    assert.deepEqual(bytes, await earlier.file.arrayBuffer());
  } finally {
    URL.revokeObjectURL(previous);
  }
  await fresh.getState().remove(a.id);
  await assert.rejects(photoFiles.open(second.id));
  URL.revokeObjectURL(await photoFiles.open(other.photos[0].id));
  await fresh.getState().remove(b.id);
  library.load();
});

test('이전 게임을 열고 사진을 저장하다 실패하면 복사한 파일과 참조를 남기지 않는다', async (t) => {
  const old = JSON.parse(encode(createGame(setup)));
  assert.throws(
    () => decode(JSON.stringify({ ...old, photos: [null] })),
    /사진 기록/,
  );
  delete old.photos;
  const g = decode(JSON.stringify(old));
  assert.deepEqual(g.photos, []);
  const library = useLibrary.getState();
  library.save(g);
  const put = t.mock.method(photoFiles, 'put');
  await assert.rejects(
    library.addPhotos(g.id, [image, { ...image, width: 0 }]),
    /저장하지 못했습니다/,
  );
  await assert.rejects(photoFiles.open(put.mock.calls[0].arguments[0]));
  t.mock.method(disk, 'put', () => {
    throw Error('quota');
  });
  await assert.rejects(library.addPhotos(g.id, [image]), /저장하지 못했습니다/);
  await assert.rejects(photoFiles.open(put.mock.calls.at(-1).arguments[0]));
  library.load();
  assert.deepEqual(useLibrary.getState().games, [g]);
  await library.remove(g.id);
});
test('나만의 게임이 첫 항목이고 모든 기본 설정으로 새 판 시작 가능', () => {
  assert.equal(presets[0].title, '나만의 게임');
  for (const p of presets) {
    const game = createGame({
      ...p.rules,
      title: p.title,
      players: setup.players,
    });
    assert.deepEqual(
      game.balances[0],
      p.rules.resources.map((r) => r.initial),
    );
    assert.equal(game.history.length, 0);
    const data = { title: p.title, playerCount: 3, rules: p.rules };
    assert.deepEqual(readCode(shareCode(data)), data);
  }
  const find = (title) => presets.find((p) => p.title === title).rules;
  assert.equal(find('모노폴리').resources[0].initial, 1500);
  assert.ok(find('부루마블').lands.length);
  assert.equal(find('스플렌더').rank, 0);
});

test('공유 코드에는 룰과 인원수만 포함하고 플레이어와 진행 기록은 제외', () => {
  const game = applyAction(
    createGame({
      ...setup,
      notes: '5라운드 후 정산',
      players: [{ name: '비공개', color: 'red' }, setup.players[1]],
    }),
    { type: 'visit', index: 0 },
  );
  const code = shareCode({
    id: 'private-id',
    title: '가족 룰',
    playerCount: 2,
    rules: game,
  });
  assert.doesNotMatch(
    code,
    /비공개|private-id|history|balances|positions|players/,
  );
  assert.deepEqual(readCode(code), {
    title: '가족 룰',
    playerCount: 2,
    rules: { ...presets[1].rules, notes: '5라운드 후 정산' },
  });
});

test('다른 형식과 잘못된 자원, 가격표, 순위가 있는 공유 코드 거부', () => {
  for (const raw of [
    '{}',
    'BOARDNOTE-2:{}',
    'BOARDNOTE-1:{',
    'BOARDNOTE-1:null',
  ])
    assert.throws(() => readCode(raw), /공유 코드/);
  for (const invalid of [
    { rank: '0' },
    { rank: 20 },
    { resources: [] },
    { notes: 3 },
    { resources: [{ name: '현금', initial: -1 }] },
    { kinds: ['현금'] },
    { lands: [{ name: '가', prices: [10] }] },
  ]) {
    const data = {
      title: '룰',
      playerCount: 2,
      rules: { ...presets[1].rules, ...invalid },
    };
    assert.throws(
      () => readCode('BOARDNOTE-1:' + JSON.stringify(data)),
      /공유 코드/,
    );
  }
});

test('룰 추가, 업데이트, 복사, 삭제가 기존 판과 독립적으로 저장된다', async () => {
  const lib = useLibrary.getState();
  const game = createGame(setup);
  lib.save(game);
  const original = lib.saveTemplate({
    title: '우리 룰',
    playerCount: 4,
    rules: presets[1].rules,
  });
  const copy = lib.saveTemplate(readCode(shareCode(original)));
  assert.notEqual(copy.id, original.id);
  const updated = lib.saveTemplate(
    { ...original, rules: presets[2].rules },
    original.id,
  );
  const { useLibrary: fresh } = await import('../src/game/store.ts?rules');
  fresh.getState().load();
  assert.equal(fresh.getState().templates.length, 2);
  assert.deepEqual(
    fresh.getState().templates.find((t) => t.id === updated.id),
    updated,
  );
  assert.deepEqual(
    fresh.getState().templates.find((t) => t.id === copy.id),
    copy,
  );
  lib.removeTemplate(copy.id);
  lib.removeTemplate(updated.id);
  fresh.getState().load();
  assert.deepEqual(fresh.getState().templates, []);
  assert.deepEqual(fresh.getState().games, [game]);
  lib.remove(game.id);
});

test('이어하기에서 플레이어별 위치와 구매 내역 복원', async () => {
  let game = createGame(setup);
  for (const action of [
    { type: 'visit', index: 1 },
    { type: 'buy', index: 1, kind: 0, id: 'busan' },
    { type: 'turn' },
    { type: 'visit', index: 2 },
  ]) {
    game = applyAction(game, action);
    useLibrary.getState().save(game);
  }
  const { useLibrary: fresh } = await import('../src/game/store.ts?positions');
  fresh.getState().load();
  const restored = fresh.getState().games.find((v) => v.id === game.id);
  assert.deepEqual(restored.positions, [1, 2]);
  assert.equal(restored.items[0].name, '베이징');
  assert.equal(restored.items[0].fee, 4000);
  assert.deepEqual(restored.balances, [[1920000], [2000000]]);
  useLibrary.getState().remove(game.id);
});

test('새 저장소 인스턴스로 두 게임을 다시 불러오고 하나만 지우기', async () => {
  const a = createGame(setup);
  const b = createGame({ ...setup, title: '두 번째' });
  const g = applyAction(
    applyAction(a, {
      type: 'adjust',
      player: 0,
      changes: [-100],
      note: '',
      item: {
        kind: '토지',
        name: '서울',
        owner: 0,
        value: 100,
        fee: 20,
        id: 'land',
      },
    }),
    { type: 'turn' },
  );
  useLibrary.getState().save(a);
  useLibrary.getState().save(b);
  useLibrary.getState().save(g);
  const { useLibrary: fresh } = await import('../src/game/store.ts?reload');
  assert.equal(fresh.getState().games.length, 0);
  fresh.getState().load();
  assert.equal(fresh.getState().games.length, 2);
  const restored = fresh.getState().games.find((v) => v.id === a.id);
  assert.equal(current(restored), 1);
  assert.equal(restored.items[0].name, '서울');
  assert.equal(restored.balances[0][0], 1999900);
  fresh.getState().remove(a.id);
  fresh.getState().load();
  assert.deepEqual(fresh.getState().games, [b]);
  fresh.getState().remove(b.id);
});
test('저장 공간이 부족할 때 미저장 거래를 반영하지 않기', (t) => {
  useLibrary.getState().load();
  const g = createGame(setup);
  useLibrary.getState().save(g);
  t.mock.method(disk, 'put', () => {
    throw new Error('quota');
  });
  assert.throws(
    () => useLibrary.getState().save(applyAction(g, { type: 'turn' })),
    /저장하지 못했습니다/,
  );
  assert.deepEqual(useLibrary.getState().games, [g]);
  useLibrary.getState().load();
  assert.deepEqual(useLibrary.getState().games, [g]);
  useLibrary.getState().remove(g.id);
});
