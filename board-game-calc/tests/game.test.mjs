import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAction,
  createGame,
  score,
  round,
  current,
  currentLocation,
  plotFee,
  encode,
  decode,
  presets,
  undo,
} from '../src/game/model.ts';

function game(index) {
  return createGame({
    title: '테스트',
    players: [
      { name: '가', color: 'red' },
      { name: '나', color: 'blue' },
    ],
    ...presets[index].rules,
  });
}
function adjust(g, changes, item) {
  return applyAction(g, { type: 'adjust', player: 0, changes, item, note: '' });
}
const visit = (g, index) => applyAction(g, { type: 'visit', index });
const buy = (g, index, kind, id = 'p' + g.history.length) =>
  applyAction(g, { type: 'buy', index, kind, id });

test('게임 이름만 변경하고 저장, 복원, 실행 취소한다', () => {
  const g = buy(visit(game(1), 0), 0, 0);
  const rename = (game, title) => applyAction(game, { type: 'rename', title });
  for (const title of ['  ', ' 테스트 ', '가'.repeat(41)])
    assert.throws(() => rename(g, title));
  const next = decode(encode(rename(g, '  연말 모임  ')));
  assert.equal(next.title, '연말 모임');
  assert.equal(next.id, g.id);
  assert.deepEqual(next.items, g.items);
  assert.deepEqual(next.balances, g.balances);
  assert.deepEqual(next.positions, g.positions);
  assert.equal(undo(next).title, g.title);
  assert.throws(
    () => rename(applyAction(next, { type: 'end' }), '다른 이름'),
    /종료/,
  );
});

test('구매하지 않아도 마지막 위치는 플레이어마다 저장되고 되돌릴 수 있다', () => {
  const g = game(1);
  assert.throws(() => visit(g, 999));
  assert.throws(() => buy(g, 0, 0), /위치/);
  const moved = visit(visit(g, 1), 0);
  assert.deepEqual(undo(moved).positions, [1, null]);
  const next = visit(applyAction(moved, { type: 'turn' }), 2);
  const restored = decode(encode(applyAction(next, { type: 'turn' })));
  assert.deepEqual(restored.positions, [0, 2]);
  assert.equal(current(restored), 0);
  assert.deepEqual(restored.balances, g.balances);
  assert.deepEqual(restored.items, []);
  assert.deepEqual(g.positions, [null, null]);
});

test('현재 땅의 가격으로만 정산하고 건물은 내 토지에 연결한다', () => {
  const g = visit(game(1), 0);
  assert.throws(() => buy(g, 1, 0), /위치/);
  assert.throws(() => buy(g, 0, 1), /본인/);
  const owned = buy(g, 0, 0, 'plot');
  assert.throws(() => buy(owned, 0, 0), /소유자/);
  assert.throws(() => buy(owned, 0, 1, 'plot'), /이미/);
  const built = buy(buy(owned, 0, 1), 0, 1);
  assert.deepEqual(built.balances, [[1300000], [2000000]]);
  assert.deepEqual(
    built.items.map((i) => i.parent),
    [undefined, 'plot', 'plot'],
  );
  assert.equal(built.items[2].name, '서울 별장 2');
  assert.equal(score(built, 0), 2000000);
  assert.deepEqual(decode(encode(built)), built);
  const reverted = undo(undo(built));
  assert.deepEqual(reverted.balances, owned.balances);
  assert.deepEqual(reverted.items, owned.items);
  assert.deepEqual(undo(reverted).positions, [0, null]);
  const other = visit(applyAction(built, { type: 'turn' }), 0);
  assert.throws(() => buy(other, 0, 1), /본인/);
  assert.throws(() => buy(other, 0, 0), /소유자/);
  const transferred = applyAction(other, {
    type: 'sell',
    id: 'plot',
    amount: 0,
    buyer: 1,
  });
  assert.equal(buy(transferred, 0, 2).items.at(-1).owner, 1);
  const sold = applyAction(transferred, {
    type: 'sell',
    id: 'plot',
    amount: 0,
  });
  assert.equal(buy(sold, 0, 0).items.length, 1);
});

test('기존 판에 가격을 추가하고 수정해도 지난 구매와 다른 자원은 유지된다', () => {
  const g = createGame({
    ...game(0).setup,
    kinds: ['토지', '별장', '빌딩', '호텔'],
    resources: [
      { name: '돈', initial: 10 },
      { name: '점수', initial: 3 },
    ],
  });
  const change = (game, prices) =>
    applyAction(game, {
      type: 'price',
      index: 0,
      land: { name: '수원', prices },
    });
  assert.throws(() => change(g, [1, null]));
  assert.throws(() => change(g, [null, 0, 0, 0]));
  assert.throws(() => change(g, [-1, 2, 3, 4]));
  const owned = buy(visit(change(g, [6, 5, null, 0]), 0), 0, 0);
  assert.throws(() => buy(owned, 0, 1), /부족/);
  assert.throws(() => buy(owned, 0, 2), /구매할 수 없는/);
  assert.deepEqual(owned.balances[0], [4, 3]);
  assert.equal(owned.items.length, 1);
  const updated = change(owned, [8, 4, null, 0]);
  const built = buy(buy(updated, 0, 1), 0, 3);
  assert.deepEqual(built.balances[0], [0, 3]);
  assert.deepEqual(
    built.items.map((i) => i.value),
    [6, 4, 0],
  );
  assert.deepEqual(decode(encode(built)), built);
  assert.deepEqual(undo(updated).lands, owned.lands);
  assert.deepEqual(decode(encode(g)).positions, [null, null]);
});
const land = {
  id: '1',
  kind: '토지',
  name: '서울',
  owner: 0,
  value: 500000,
  fee: 50000,
};
const hotel = {
  id: '2',
  kind: '호텔',
  name: '호텔 1',
  owner: 0,
  value: 250000,
  fee: 0,
  parent: land.id,
};
test('도착한 땅과 연결된 건물만 합산해 현재 플레이어가 소유자에게 지불한다', () => {
  let g = adjust(game(1), [-500000], land);
  g = adjust(g, [-250000], { ...hotel, fee: 30000 });
  g = adjust(g, [0], { ...land, id: '3', name: '부산' });
  g = visit(applyAction(g, { type: 'turn' }), 0);
  const { plot } = currentLocation(g);
  const amount = plotFee(g, plot);
  assert.equal(amount, 80000);
  const paid = applyAction(g, { type: 'rent', plotId: plot.id, amount });
  assert.deepEqual(paid.balances, [[1330000], [1920000]]);
  assert.match(
    paid.history.at(-1).label,
    /나 → 가 · 서울 이용료 · 현금 80,000/,
  );
  assert.deepEqual(decode(encode(paid)), paid);
  assert.deepEqual(undo(paid).balances, g.balances);
  assert.deepEqual(paid.positions, g.positions);
  assert.equal(paid.turn, g.turn);
});

test('미설정 이용료도 직접 입력하고 잘못된 위치나 금액은 거부한다', () => {
  const own = buy(visit(game(1), 0), 0, 0, 'a');
  const pay = (g, amount) =>
    applyAction(g, { type: 'rent', plotId: 'a', amount });
  assert.throws(() => pay(own, 1));
  const next = applyAction(own, { type: 'turn' });
  assert.throws(() => pay(next, 1));
  assert.throws(() => pay(visit(next, 1), 1));
  const g = visit(next, 0);
  assert.equal(plotFee(g, currentLocation(g).plot), 0);
  for (const amount of [0, -1, 1.5, 2000001])
    assert.throws(() => pay(g, amount));
  assert.deepEqual(g.balances, [[1500000], [2000000]]);
  assert.deepEqual(pay(g, 10000).balances, [[1510000], [1990000]]);
  const sold = applyAction(g, { type: 'sell', id: 'a', amount: 0 });
  assert.throws(() => pay(sold, 10000));
  const mine = applyAction(g, { type: 'sell', id: 'a', amount: 0, buyer: 1 });
  assert.throws(() => pay(mine, 10000));
  assert.throws(() => pay(applyAction(g, { type: 'end' }), 10000), /종료/);
});

test('토지와 건물 비용, 통행료, 양도, 매각 및 복구', () => {
  let g = adjust(game(1), [-500000], land);
  g = adjust(g, [-250000], hotel);
  assert.equal(g.balances[0][0], 1250000);
  assert.equal(score(g, 0), 2000000);
  g = applyAction(g, {
    type: 'send',
    from: 1,
    to: 0,
    resource: 0,
    amount: land.fee,
    note: '이용료',
  });
  assert.deepEqual(g.balances, [[1300000], [1950000]]);
  assert.throws(() => adjust(g, [0], { ...land, id: '3' }));
  assert.throws(() =>
    applyAction(g, { type: 'sell', id: '2', amount: 0, buyer: 1 }),
  );
  g = applyAction(g, { type: 'sell', id: '1', amount: 700000, buyer: 1 });
  assert.deepEqual(
    g.items.map((i) => i.owner),
    [1, 1],
  );
  assert.deepEqual(g.balances, [[2000000], [1250000]]);
  const sold = applyAction(g, { type: 'sell', id: '1', amount: 400000 });
  assert.equal(sold.items.length, 0);
  assert.equal(sold.balances[1][0], 1650000);
  assert.deepEqual(undo(sold).items, g.items);
  assert.deepEqual(decode(encode(g)), g);
});
test('카드 한 장에 여러 보석 차감과 점수 증가를 동시에 기록', () => {
  const g = adjust(game(2), [0, 3, 2, 0, 0, 0, 0]);
  const card = { id: '1', kind: '카드', name: 'A', owner: 0, value: 0, fee: 0 };
  assert.throws(() => adjust(g, [3, -2, -3, 0, 0, 0, 0], card), /부족/);
  assert.deepEqual(g.balances[0], [0, 3, 2, 0, 0, 0, 0]);
  assert.equal(g.items.length, 0);
  const next = adjust(g, [3, -2, -2, 0, 0, 0, 0], card);
  assert.equal(score(next, 0), 3);
  assert.deepEqual(decode(encode(next)).balances[0], [3, 1, 0, 0, 0, 0, 0]);
  assert.deepEqual(undo(next).balances, g.balances);
});
test('턴과 라운드 및 종료 상태 저장 후 복구', () => {
  const g = applyAction(game(0), { type: 'turn' });
  assert.equal(current(decode(encode(g))), 1);
  const next = applyAction(g, { type: 'turn' });
  assert.equal(round(next), 2);
  const done = decode(encode(applyAction(next, { type: 'end' })));
  assert.equal(done.ended, true);
  assert.throws(() => applyAction(done, { type: 'turn' }));
  assert.equal(undo(done).ended, false);
  assert.equal(current(undo(next)), 1);
});
test('사용자 지정 자원과 소유물 추가 및 부적절한 거래 방지', () => {
  let g = applyAction(game(0), {
    type: 'resource',
    resource: { name: '곡물', initial: 2 },
  });
  g = applyAction(g, { type: 'kind', name: '마을' });
  assert.throws(() => applyAction(g, { type: 'kind', name: '곡물' }));
  assert.throws(() => adjust(g, [0, 0.5]));
  assert.throws(() =>
    applyAction(g, {
      type: 'send',
      from: 1,
      to: 1,
      amount: 2,
      resource: 1,
      note: '',
    }),
  );
  assert.throws(() =>
    applyAction(g, {
      type: 'send',
      from: 1,
      to: 0,
      amount: 3,
      resource: 1,
      note: '',
    }),
  );
  assert.throws(() =>
    adjust(g, [0, -1], { ...land, kind: '마을', parent: '미등록' }),
  );
  assert.deepEqual(decode(encode(g)), g);
  assert.deepEqual(undo(undo(g)).balances, [[0], [0]]);
});
