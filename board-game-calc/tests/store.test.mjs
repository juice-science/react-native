import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyAction,
  createGame,
  current,
  presets,
} from '../src/game/model.ts';
import { disk } from '../src/game/storage.web.ts';

// Match Metro's web module selection in Node, with an isolated in-memory Web Storage.
registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.includes('/src/game/')) {
      if (specifier === './templates') return next('./templates.ts', context);
      if (specifier === './storage') return next('./storage.web.ts', context);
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
