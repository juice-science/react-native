import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAction,
  buildingSites,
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

// Existing games replay their own price tables, even after a preset update.
function legacyGame() {
  return createGame({
    ...game(1).setup,
    lands: [
      { name: '서울', prices: [500000, 100000, 200000, 300000] },
      { name: '부산', prices: [300000, 80000, 160000, 240000] },
      { name: '제주', prices: [200000, 50000, 100000, 150000] },
      { name: '타이베이', prices: [50000, 20000, 40000, 60000] },
    ],
  });
}

test('특수 칸은 지정된 세 위치에 있으며 구매할 수 없고 무인도는 위치만 바꾼다', () => {
  const g = game(1);
  assert.equal(g.lands.length, 32);
  for (const [before, name, after] of [
    ['이스탄불', '무인도', '아테네'],
    ['오타와', '사회복지기금 접수처', '부에노스아이레스'],
    ['마드리드', '우주여행', '도쿄'],
  ]) {
    const i = g.lands.findIndex((l) => l.name === name);
    assert.equal(g.lands[i - 1].name, before);
    assert.equal(g.lands[i + 1].name, after);
    const here = visit(g, i);
    assert.deepEqual(here.balances, g.balances);
    assert.equal(here.turn, g.turn);
    assert.equal(currentLocation(here).plot, undefined);
    assert.equal(here.positions[0], i);
    assert.throws(() => buy(here, i, 0), /구매할 수 없는/);
    assert.throws(
      () =>
        applyAction(here, {
          type: 'price',
          index: i,
          land: { name, prices: [1, null, null, null] },
        }),
      /특수 칸/,
    );
  }
});

test('기금은 여러 플레이어가 납부하고 도착한 플레이어가 전액을 한 번만 수령한다', () => {
  const g = game(1);
  const office = g.lands.findIndex((l) => l.special === 'welfare');
  const pay = (game, player, amount) =>
    applyAction(game, { type: 'contribute', player, amount });
  assert.throws(() => pay(g, 1, 2000001), /부족/);
  assert.throws(() => pay(g, 0, 0));
  assert.throws(() => pay(game(0), 0, 1000));
  const funded = pay(pay(g, 0, 150000), 1, 50000);
  assert.equal(funded.fund, 200000);
  assert.deepEqual(funded.balances, [[1850000], [1950000]]);
  const next = applyAction(funded, { type: 'turn' });
  const received = visit(next, office);
  assert.equal(received.fund, 0);
  assert.deepEqual(received.balances, [[1850000], [2150000]]);
  assert.deepEqual(decode(encode(received)), received);
  assert.equal(undo(received).fund, 200000);
  assert.deepEqual(undo(received).balances, next.balances);
  assert.deepEqual(undo(received).positions, next.positions);
  assert.throws(() => visit(received, office));
  const empty = visit(applyAction(received, { type: 'turn' }), office);
  assert.deepEqual(empty.balances, received.balances);
});

test('우주여행 도착 시 컬럼비아호 소유자에게만 20만 원을 지급하고 재실행해도 중복되지 않는다', () => {
  const g = game(1);
  const shuttle = g.lands.findIndex((l) => l.name === '컬럼비아호');
  const space = g.lands.findIndex((l) => l.special === 'space');
  const owner = buy(visit(g, shuttle), shuttle, 0, 'ship');
  const self = visit(owner, space);
  assert.deepEqual(self.balances, owner.balances);
  const next = applyAction(self, { type: 'turn' });
  const paid = visit(next, space);
  assert.deepEqual(paid.balances, [[1750000], [1800000]]);
  assert.deepEqual(paid.positions, [space, space]);
  assert.throws(() => visit(paid, space));
  assert.deepEqual(decode(encode(paid)), paid);
  assert.deepEqual(undo(paid).balances, next.balances);
  const poor = applyAction(next, {
    type: 'adjust',
    player: 1,
    changes: [-1900000],
    note: '',
  });
  assert.throws(() => visit(poor, space), /부족/);
  assert.deepEqual(poor.balances, [[1550000], [100000]]);
  assert.equal(poor.positions[1], null);
  const sold = applyAction(next, { type: 'sell', id: 'ship', amount: 0 });
  assert.deepEqual(visit(sold, space).balances, sold.balances);
  const transferred = applyAction(next, {
    type: 'sell',
    id: 'ship',
    amount: 0,
    buyer: 1,
  });
  const returning = visit(applyAction(transferred, { type: 'turn' }), 0);
  assert.deepEqual(visit(returning, space).balances, [[1350000], [2200000]]);
});

test('부루마블 증서 29개에 구매가와 통행료가 있고 특수 증서 6개는 건물 구매 불가', () => {
  const g = game(1);
  assert.equal(g.lands.filter((l) => !l.special).length, 29);
  const fixed = [
    '제주도',
    '✈ 콩코드 여객기',
    '부산',
    '🚢 퀸 엘리자베스 호',
    '컬럼비아호',
    '서울',
  ];
  for (const [index, site] of g.lands.entries()) {
    if (site.special) continue;
    const owned = buy(visit(g, index), index, 0);
    assert.equal(owned.items[0].fee, site.fees[0]);
    assert.ok(site.fees[0] > 0);
    if (fixed.includes(site.name)) {
      assert.deepEqual(site.prices.slice(1), [null, null, null]);
      assert.throws(() => buy(owned, index, 1), /구매할 수 없는/);
    } else {
      assert.ok(site.pairFee > site.fees[1]);
      for (const k of [1, 2, 3]) {
        const built = buy(owned, index, k);
        assert.ok(site.fees[k] > 0);
        assert.equal(built.items.at(-1).fee, site.fees[k]);
        assert.equal(
          plotFee(built, built.items[0]),
          site.fees[0] + site.fees[k],
        );
      }
    }
  }
  const seoul = g.lands.find((l) => l.name === '서울');
  assert.equal(seoul.prices[0], 1000000);
  assert.equal(seoul.fees[0], 2000000);
  const shuttle = g.lands.findIndex((l) => l.name === '컬럼비아호');
  const ship = buy(visit(g, shuttle), shuttle, 0).items[0];
  assert.equal(ship.fee, 400000);
  assert.equal(ship.spaceFee, 200000);
});

test('두 채 통행료는 별장 한 채 요금 두 개를 대체하며 매각, 수정, 저장 후에도 정산된다', () => {
  const g = game(1);
  const i = g.lands.findIndex((l) => l.name === '타이베이');
  const one = buy(buy(visit(g, i), i, 0), i, 1);
  const two = buy(one, i, 1);
  assert.equal(plotFee(one, one.items[0]), 12000);
  assert.equal(plotFee(two, two.items[0]), 32000);
  const built = buy(two, i, 2);
  const arrived = visit(applyAction(built, { type: 'turn' }), i);
  const fee = plotFee(arrived, currentLocation(arrived).plot);
  assert.equal(fee, 122000);
  const paid = applyAction(arrived, {
    type: 'rent',
    plotId: built.items[0].id,
    amount: fee,
  });
  assert.deepEqual(paid.balances, [[1822000], [1878000]]);
  assert.deepEqual(decode(encode(paid)), paid);
  const sold = applyAction(two, {
    type: 'sell',
    id: two.items[1].id,
    amount: 0,
  });
  assert.equal(plotFee(sold, sold.items[0]), 12000);
  const edited = applyAction(two, { ...two.items[1], type: 'edit', fee: 7000 });
  assert.equal(plotFee(edited, edited.items[0]), 19000);
  assert.equal(plotFee(undo(edited), two.items[0]), 32000);
});

test('통행료가 있는 가격표 수정과 종류 추가는 기존 구매 내역을 바꾸지 않는다', () => {
  const g = buy(visit(game(1), 0), 0, 0);
  const setFees = (fees) =>
    applyAction(g, { type: 'price', index: 0, land: { ...g.lands[0], fees } });
  assert.throws(() => setFees([1, 2]));
  assert.throws(() => setFees([1, -2, 3, 4]));
  const next = applyAction(setFees([5000, 12000, 95000, 255000]), {
    type: 'kind',
    name: '펜션',
  });
  assert.equal(next.items[0].fee, 2000);
  assert.deepEqual(next.lands[0].fees, [5000, 12000, 95000, 255000, 0]);
  const built = buy(next, 0, 2);
  assert.equal(built.items.at(-1).fee, 95000);
  assert.deepEqual(decode(encode(built)), built);
});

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

test('토지는 현재 위치에서만 구매하고 건물은 내 토지에 연결한다', () => {
  const g = visit(legacyGame(), 0);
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

test('다른 땅에서도 내 땅 가격으로 건물을 사며 위치와 이용료 대상은 유지된다', () => {
  let g = buy(visit(legacyGame(), 0), 0, 0, 'seoul');
  g = buy(visit(g, 3), 3, 0, 'taipei');
  g = applyAction(g, { type: 'turn' });
  assert.deepEqual(buildingSites(g), []);
  g = buy(visit(g, 1), 1, 0, 'busan');
  g = visit(applyAction(g, { type: 'turn' }), 1);
  assert.deepEqual(
    buildingSites(g).map((s) => s.index),
    [0, 3],
  );
  assert.throws(() => buy(g, 2, 0), /위치/);
  assert.throws(() => buy(g, 1, 1), /본인/);
  assert.throws(() => buy(g, 2, 2), /본인/);
  const built = buy(g, 3, 2);
  assert.equal(built.items.at(-1).parent, 'taipei');
  assert.equal(built.items.at(-1).value, 40000);
  assert.equal(built.balances[0][0], g.balances[0][0] - 40000);
  assert.deepEqual(built.positions, g.positions);
  assert.equal(currentLocation(built).plot.id, 'busan');
  assert.equal(built.history.length, g.history.length + 1);
  assert.deepEqual(decode(encode(built)), built);
  assert.deepEqual(undo(built).items, g.items);
  assert.deepEqual(undo(built).balances, g.balances);
  const paid = applyAction(built, {
    type: 'rent',
    plotId: 'busan',
    amount: 12000,
  });
  assert.equal(paid.balances[1][0], g.balances[1][0] + 12000);
});

test('건물 설정이 없는 땅과 양도한 땅은 건설 목록에서 제외된다', () => {
  let g = buy(visit(legacyGame(), 1), 1, 0, 'plot');
  g = visit(g, 2);
  const change = (prices) =>
    applyAction(g, { type: 'price', index: 1, land: { name: '부산', prices } });
  const bare = change([300000, null, null, null]);
  assert.deepEqual(buildingSites(bare), []);
  assert.throws(() => buy(bare, 1, 1), /구매할 수 없는/);
  const free = change([300000, 0, null, 2000000]);
  assert.equal(buildingSites(free).length, 1);
  assert.deepEqual(buy(free, 1, 1).balances, g.balances);
  assert.throws(() => buy(free, 1, 3), /부족/);
  const transferred = applyAction(g, {
    type: 'sell',
    id: 'plot',
    amount: 0,
    buyer: 1,
  });
  assert.deepEqual(buildingSites(transferred), []);
  assert.throws(() => buy(transferred, 1, 1), /본인/);
  const next = applyAction(transferred, { type: 'turn' });
  assert.equal(buildingSites(next)[0].plot.id, 'plot');
  assert.equal(buy(next, 1, 1).items.at(-1).owner, 1);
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
  let g = adjust(legacyGame(), [-500000], land);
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
  const own = buy(visit(legacyGame(), 0), 0, 0, 'a');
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
