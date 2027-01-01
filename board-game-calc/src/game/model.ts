export type Player = { name: string; color: string };
export type Resource = { name: string; initial: number; emoji?: string };
export function resourceLabel({ name, emoji }: Resource) {
  return emoji ? emoji + ' ' + name : name;
}
// Prices follow kinds in order. The first kind is the plot, null omits a building.
export type Land = {
  name: string;
  prices: (number | null)[];
  special?: 'island' | 'welfare' | 'space';
  fees?: number[];
  // Combined toll for two units of the first building kind (별장).
  pairFee?: number;
  spaceFee?: number;
};
export type Rules = {
  resources: Resource[];
  kinds: string[];
  rank: number;
  lands?: Land[];
  notes?: string;
};
export type Setup = Rules & { players: Player[]; title: string };
export type Item = {
  id: string;
  kind: string;
  name: string;
  owner: number;
  parent?: string;
  value: number;
  fee: number;
  pairFee?: number;
  spaceFee?: number;
};
export type Action =
  | { type: 'turn' | 'end' }
  | { type: 'rename'; title: string }
  | { type: 'rent'; plotId: string; amount: number }
  | { type: 'price'; index: number; land: Land }
  | { type: 'visit'; index: number }
  | { type: 'contribute'; player: number; amount: number }
  | { type: 'buy'; index: number; kind: number; id: string }
  | { type: 'resource'; resource: Resource }
  | { type: 'kind'; name: string }
  | {
      type: 'adjust';
      player: number;
      changes: number[];
      note: string;
      item?: Item;
    }
  | {
      type: 'send';
      from: number;
      to: number;
      resource: number;
      amount: number;
      note: string;
    }
  | { type: 'edit'; id: string; name: string; fee: number; value: number }
  | { type: 'sell'; id: string; amount: number; buyer?: number };
type Entry = { action: Action; time: number; label: string };
export type GamePhoto = {
  id: string;
  turn: number;
  time: number;
  cover?: true;
};
export type Game = Setup & {
  id: string;
  updated: number;
  setup: Setup;
  turn: number;
  balances: number[][];
  fund: number;
  positions: (number | null)[];
  items: Item[];
  ended: boolean;
  history: Entry[];
  photos: GamePhoto[];
};
export const colors = [
  '#7055E9',
  '#ED7657',
  '#159B85',
  '#3F87DB',
  '#E39D21',
  '#D75197',
  '#709548',
  '#A16A4A',
];
// 부루마불 주요 카드 · amounts in thousands, ordered 토지 / 별장 / 빌딩 / 호텔.
type Rates = [number, number, number, number];
function city(name: string, prices: Rates, fees: Rates, pair: number): Land {
  return {
    name,
    prices: prices.map((v) => v * 1000),
    fees: fees.map((v) => v * 1000),
    pairFee: pair * 1000,
  };
}
function fixedSite(name: string, price: number, fee: number): Land {
  return {
    name,
    prices: [price * 1000, null, null, null],
    fees: [fee * 1000, 0, 0, 0],
  };
}
function specialSite(
  name: string,
  special: NonNullable<Land['special']>,
): Land {
  return { name, special, prices: [null, null, null, null] };
}
export const presets: {
  title: string;
  hint: string;
  icon: 'edit' | 'home' | 'gem' | 'box' | 'trophy';
  rules: Rules;
}[] = [
  {
    title: '나만의 게임',
    hint: '빈 설정에서 시작해 직접 룰 만들기',
    icon: 'edit',
    rules: { resources: [{ name: '점수', initial: 0 }], kinds: [], rank: 0 },
  },
  {
    title: '부루마블',
    hint: '현금 2,000,000 · 토지와 건물 · 총자산',
    icon: 'home',
    rules: {
      resources: [{ name: '현금', initial: 2000000 }],
      kinds: ['토지', '별장', '빌딩', '호텔'],
      lands: [
        city('타이베이', [50, 50, 150, 250], [2, 10, 90, 250], 30),
        city('베이징', [80, 50, 150, 250], [4, 20, 180, 450], 60),
        city('마닐라', [80, 50, 150, 250], [4, 20, 180, 450], 60),
        fixedSite('제주도', 200, 300),
        city('싱가포르', [100, 50, 150, 250], [6, 30, 270, 550], 90),
        city('카이로', [100, 50, 150, 250], [6, 30, 270, 550], 90),
        city('이스탄불', [120, 50, 150, 250], [8, 40, 300, 600], 100),
        specialSite('무인도', 'island'),
        city('아테네', [140, 100, 300, 500], [10, 50, 450, 750], 150),
        city('코펜하겐', [160, 100, 300, 500], [12, 60, 500, 900], 180),
        city('스톡홀름', [160, 100, 300, 500], [12, 60, 500, 900], 180),
        fixedSite('✈ 콩코드 여객기', 200, 300),
        city('베른', [180, 100, 300, 500], [14, 70, 550, 950], 200),
        city('베를린', [180, 100, 300, 500], [14, 70, 550, 950], 200),
        city('오타와', [200, 100, 300, 500], [16, 80, 600, 1000], 220),
        specialSite('사회복지기금 접수처', 'welfare'),
        city(
          '부에노스아이레스',
          [220, 150, 400, 750],
          [18, 90, 700, 1050],
          250,
        ),
        city('상파울루', [240, 150, 450, 750], [20, 100, 750, 1100], 300),
        city('시드니', [240, 150, 450, 750], [20, 100, 750, 1100], 300),
        fixedSite('부산', 500, 600),
        city('하와이', [260, 150, 450, 750], [22, 110, 800, 1150], 330),
        city('리스본', [260, 150, 450, 750], [22, 110, 800, 1150], 330),
        fixedSite('🚢 퀸 엘리자베스 호', 300, 250),
        city('마드리드', [280, 150, 450, 750], [24, 120, 850, 1200], 360),
        specialSite('우주여행', 'space'),
        city('도쿄', [300, 200, 600, 1000], [26, 130, 900, 1270], 390),
        { ...fixedSite('컬럼비아호', 450, 400), spaceFee: 200000 },
        city('파리', [320, 200, 600, 1000], [28, 150, 1000, 1400], 450),
        city('로마', [320, 200, 600, 1000], [28, 150, 1000, 1400], 450),
        city('런던', [350, 200, 600, 1000], [35, 170, 1100, 1500], 500),
        city('뉴욕', [350, 200, 600, 1000], [35, 170, 1100, 1500], 500),
        fixedSite('서울', 1000, 2000),
      ],
      rank: -1,
    },
  },
  {
    title: '스플렌더',
    hint: '보석과 황금 · 카드와 귀족 · 점수',
    icon: 'gem',
    rules: {
      resources: [
        '점수',
        '루비',
        '사파이어',
        '에메랄드',
        '다이아몬드',
        '오닉스',
        '황금',
      ].map((name) => ({ name, initial: 0 })),
      kinds: ['카드', '귀족'],
      rank: 0,
    },
  },
  {
    title: '모노폴리',
    hint: '현금 1,500 · 부동산과 주택 · 총자산',
    icon: 'box',
    rules: {
      resources: [{ name: '현금', initial: 1500 }],
      kinds: ['부동산', '주택', '호텔'],
      lands: [
        { name: '시장 거리', prices: [80, 50, 50] },
        { name: '공원로', prices: [140, 100, 100] },
        { name: '호수 거리', prices: [220, 150, 150] },
        { name: '중앙 광장', prices: [320, 200, 200] },
        { name: '기차역', prices: [200, null, null] },
        { name: '전력 회사', prices: [150, null, null] },
      ],
      rank: -1,
    },
  },
  {
    title: '카탄',
    hint: '자원 5종 · 도로와 정착지 · 승점',
    icon: 'trophy',
    rules: {
      resources: ['승점', '목재', '벽돌', '양모', '곡식', '광석'].map(
        (name) => ({ name, initial: 0 }),
      ),
      kinds: ['도로', '정착지', '도시', '개발 카드'],
      rank: 0,
    },
  },
];
export function uid() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}
export const fmt = (value: number) => value.toLocaleString('en-US');
export const signed = (n: number) => (n > 0 ? '+' : '') + fmt(n);
export const current = (g: Game) => g.turn % g.players.length;
export const round = (g: Game) => Math.floor(g.turn / g.players.length) + 1;
export const score = (g: Game, i: number) =>
  g.rank === -1
    ? g.balances[i][0] +
      g.items.reduce(
        (total, item) => total + (item.owner === i ? item.value : 0),
        0,
      )
    : g.balances[i][g.rank];
export const rankName = (g: Rules) =>
  g.rank === -1 ? '총자산' : resourceLabel(g.resources[g.rank]);
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(message);
}
function unique(names: string[]) {
  check(
    names.every((n) => n.trim()),
    '빈 이름을 채워 주세요.',
  );
  check(
    new Set(names.map((n) => n.trim().toLowerCase())).size === names.length,
    '중복된 이름을 변경해 주세요.',
  );
}
function quantity(value: number) {
  check(
    Number.isSafeInteger(value) && value >= 0,
    '수량은 0 이상의 정수로 입력해 주세요.',
  );
}
function validateLands(lands: Land[], kinds: string[]) {
  unique(lands.map((land) => land.name));
  for (const { prices, fees, pairFee, spaceFee, special } of lands) {
    if (special !== undefined) {
      check(
        ['island', 'welfare', 'space'].includes(special) &&
          prices.length === kinds.length &&
          prices.every((v) => v === null) &&
          fees === undefined &&
          pairFee === undefined &&
          spaceFee === undefined,
        '특수 칸에는 구매가나 통행료를 설정할 수 없어요.',
      );
      continue;
    }
    check(
      prices.length === kinds.length && prices[0] != null,
      '땅마다 토지 가격과 소유물 종류를 확인해 주세요.',
    );
    prices.forEach((price) => {
      if (price !== null) quantity(price);
    });
    if (fees !== undefined) {
      check(
        Array.isArray(fees) && fees.length === prices.length,
        '통행료 항목을 확인해 주세요.',
      );
      fees.forEach(quantity);
    }
    if (pairFee !== undefined) {
      check(prices[1] != null && fees, '두 채 통행료를 적용할 건물이 없어요.');
      quantity(pairFee);
    }
    if (spaceFee !== undefined) quantity(spaceFee);
  }
}
function matchesPlot(g: Game, item: Item, land: Land) {
  return (
    !item.parent &&
    item.kind === g.kinds[0] &&
    item.name.trim().toLowerCase() === land.name.trim().toLowerCase()
  );
}
export function plotAt(g: Game, land: Land) {
  if (land.special) return undefined;
  return g.items.find((item) => matchesPlot(g, item, land));
}
export function spaceTravel(g: Game) {
  // The shuttle's fee identifies the deed even when its display name changes.
  const shuttle = g.lands?.find((land) => land.spaceFee !== undefined);
  const plot = shuttle && plotAt(g, shuttle);
  if (!plot) return undefined;
  const amount =
    plot.owner === current(g) ? 0 : (plot.spaceFee ?? shuttle.spaceFee ?? 0);
  return { owner: plot.owner, amount };
}
export function currentLocation(g: Game) {
  const index = g.positions[current(g)] ?? -1;
  const land = g.lands?.[index];
  const plot = land && plotAt(g, land);
  return { index, land, plot };
}
export function buildingSites(g: Game) {
  const owner = current(g);
  return (g.lands ?? []).flatMap((land, index) => {
    if (!land.prices.some((price, kind) => kind > 0 && price !== null))
      return [];
    const plot = plotAt(g, land);
    return plot?.owner === owner ? [{ index, land, plot }] : [];
  });
}
export function plotFee(g: Game, plot: Item) {
  let total = plot.fee;
  let first: Item | undefined;
  for (const item of g.items) {
    if (item.parent !== plot.id) continue;
    if (item.pairFee !== undefined) {
      if (first) {
        total += item.pairFee - first.fee;
        first = undefined;
        continue;
      }
      first = item;
    }
    total += item.fee;
  }
  return total;
}
export function isPlot(g: Game, item: Item) {
  return g.lands?.some((land) => matchesPlot(g, item, land));
}
function validateResource({ initial, emoji }: Resource) {
  quantity(initial);
  check(
    emoji === undefined ||
      (typeof emoji === 'string' && emoji.length <= 24 && /^\S+$/.test(emoji)),
    '자원 이모지를 확인해 주세요.',
  );
}
export function validateRules({ resources, rank, kinds, lands }: Rules) {
  check(resources.length, '수량으로 관리할 자원을 하나 이상 추가해 주세요.');
  check(
    rank === -1 || (Number.isInteger(rank) && resources[rank]),
    '순위 기준을 선택해 주세요.',
  );
  unique([...resources.map((r) => r.name), ...kinds]);
  resources.forEach(validateResource);
  validateLands(lands ?? [], kinds);
}
export function createGame(
  setup: Setup,
  id = uid(),
  updated = Date.now(),
): Game {
  const { title, players, resources } = setup;
  check(title.trim(), '게임 이름을 입력해 주세요.');
  check(players.length >= 2, '플레이어가 두 명 이상 필요해요.');
  unique(players.map((p) => p.name));
  validateRules(setup);
  return {
    ...setup,
    setup,
    id,
    updated,
    turn: 0,
    balances: players.map(() => resources.map((r) => r.initial)),
    fund: 0,
    positions: players.map(() => null),
    items: [],
    ended: false,
    history: [],
    photos: [],
  };
}
export function applyAction(
  game: Game,
  action: Action,
  time = Date.now(),
): Game {
  const { next, entry } = transact(game, action, time);
  return { ...next, history: [...game.history, entry] };
}

function transact(game: Game, action: Action, time: number) {
  check(!game.ended, '이미 종료된 게임입니다.');
  const g = {
    ...game,
    updated: time,
    balances: game.balances.map((row) => [...row]),
  };
  const player = (i: number) => g.players[i].name;
  const res = (i: number) => resourceLabel(g.resources[i]);
  function add(p: number, r: number, n: number) {
    const next = g.balances[p][r] + n;
    check(
      next >= 0,
      player(p) + ' · ' + res(r) + ' 부족 (보유 ' + fmt(g.balances[p][r]) + ')',
    );
    quantity(next);
    g.balances[p][r] = next;
  }
  function transfer(from: number, to: number, r: number, n: number) {
    check(from !== to, '다른 플레이어를 선택해 주세요.');
    quantity(n);
    add(from, r, -n);
    add(to, r, n);
  }
  function validateItem(item: Item) {
    check(g.kinds.includes(item.kind), '소유물 종류를 선택해 주세요.');
    check(
      !g.lands?.some((l) => l.special && matchesPlot(g, item, l)),
      '특수 칸은 소유할 수 없어요.',
    );
    unique([
      ...g.items
        .filter(
          (i) =>
            i.id !== item.id &&
            i.kind === item.kind &&
            i.parent === item.parent,
        )
        .map((i) => i.name),
      item.name,
    ]);
    quantity(item.value);
    quantity(item.fee);
    if (item.parent)
      check(
        g.items.some(
          (i) => i.id === item.parent && i.owner === item.owner && !i.parent,
        ),
        '연결할 소유물을 확인해 주세요.',
      );
  }
  let label = '';
  switch (action.type) {
    case 'rename': {
      const title = action.title.trim();
      check(title && title.length <= 40, '게임 이름을 1~40자로 입력해 주세요.');
      check(title !== g.title, '새 게임 이름을 입력해 주세요.');
      label = '게임 이름 변경 · ' + g.title + ' → ' + title;
      g.title = title;
      break;
    }
    case 'rent': {
      const p = current(g);
      const { plot } = currentLocation(g);
      check(
        plot && plot.id === action.plotId && plot.owner !== p,
        '다른 플레이어의 땅에서만 이용료를 낼 수 있어요.',
      );
      check(action.amount > 0, '이용료를 입력해 주세요.');
      transfer(p, plot.owner, 0, action.amount);
      label = [
        player(p) + ' → ' + player(plot.owner),
        plot.name + ' 이용료',
        res(0) + ' ' + fmt(action.amount),
      ].join(' · ');
      break;
    }
    case 'price': {
      const { index, land } = action;
      const lands = [...(g.lands ?? [])];
      check(
        !land.special && !lands[index]?.special,
        '특수 칸의 가격은 변경할 수 없어요.',
      );
      check(
        index === lands.length || lands[index]?.name === land.name,
        '진행 중인 게임에서는 기존 땅 이름을 바꿀 수 없어요.',
      );
      lands[index] = land;
      validateLands(lands, g.kinds);
      g.lands = lands;
      label = land.name + ' · 가격표 저장';
      break;
    }
    case 'contribute': {
      const { player: p, amount } = action;
      check(
        g.lands?.some((land) => land.special === 'welfare'),
        '사회복지기금 접수처가 없어요.',
      );
      check(Number.isInteger(p) && g.players[p], '납부자를 선택해 주세요.');
      quantity(amount);
      check(amount > 0, '납부할 금액을 입력해 주세요.');
      add(p, 0, -amount);
      g.fund += amount;
      quantity(g.fund);
      label =
        player(p) + ' · 사회복지기금 납부 · ' + res(0) + ' ' + fmt(amount);
      break;
    }
    case 'visit': {
      const land = g.lands?.[action.index];
      check(land, '목록에서 땅을 선택해 주세요.');
      const p = current(g);
      if (land.special)
        check(g.positions[p] !== action.index, '이미 도착한 칸이에요.');
      g.positions = [...g.positions];
      g.positions[p] = action.index;
      label = player(p) + ' · ' + land.name + ' 도착';
      if (land.special === 'welfare') {
        add(p, 0, g.fund);
        label += ' · 기금 수령 ' + fmt(g.fund);
        g.fund = 0;
      }
      if (land.special === 'space') {
        const trip = spaceTravel(g);
        if (trip?.amount) {
          transfer(p, trip.owner, 0, trip.amount);
          label +=
            ' · ' + player(trip.owner) + '에게 ' + fmt(trip.amount) + ' 지급';
        } else {
          label += ' · 요금 없음';
        }
      }
      break;
    }
    case 'buy': {
      const { index, kind, id } = action;
      const p = current(g);
      const land = g.lands?.[index];
      check(land, '목록에서 땅을 선택해 주세요.');
      const price = land.prices[kind];
      check(price != null && g.kinds[kind], '구매할 수 없는 항목이에요.');
      check(
        id && !g.items.some((item) => item.id === id),
        '이미 처리한 구매입니다.',
      );
      const plot = plotAt(g, land);
      let name = land.name;
      if (kind === 0) {
        check(g.positions[p] === index, '현재 위치를 확인해 주세요.');
        check(!plot, '이미 소유자가 있는 땅이에요.');
      } else {
        check(plot?.owner === p, '본인 소유의 땅에만 건물을 지을 수 있어요.');
        const base = land.name + ' ' + g.kinds[kind];
        name = base;
        let n = 2;
        const taken = new Set(
          g.items
            .filter((i) => i.parent === plot.id && i.kind === g.kinds[kind])
            .map((i) => i.name.trim().toLowerCase()),
        );
        while (taken.has(name.toLowerCase())) name = base + ' ' + n++;
      }
      const item: Item = {
        id,
        owner: p,
        kind: g.kinds[kind],
        name,
        value: price,
        fee: land.fees?.[kind] ?? 0,
        ...(kind === 1 && land.pairFee !== undefined
          ? { pairFee: land.pairFee }
          : {}),
        ...(kind === 0 && land.spaceFee !== undefined
          ? { spaceFee: land.spaceFee }
          : {}),
        parent: plot?.id,
      };
      validateItem(item);
      add(p, 0, -price);
      g.items = [...g.items, item];
      label = [
        player(p),
        land.name + ' ' + item.kind + ' 구매',
        res(0) + ' ' + signed(-price),
      ].join(' · ');
      break;
    }
    case 'turn':
      g.turn++;
      label = round(g) + '라운드 · ' + player(current(g)) + ' 차례';
      break;
    case 'end':
      g.ended = true;
      label = '게임 종료';
      break;
    case 'resource':
    case 'kind': {
      const names = [...g.kinds, ...g.resources.map((r) => r.name)];
      if (action.type === 'resource') {
        const r = action.resource;
        unique([...names, r.name]);
        validateResource(r);
        g.resources = [...g.resources, r];
        g.balances.forEach((row) => row.push(r.initial));
        label =
          '자원 추가 · ' + resourceLabel(r) + ' (각 ' + fmt(r.initial) + ')';
      } else {
        unique([...names, action.name]);
        g.kinds = [...g.kinds, action.name];
        if (g.lands) {
          g.lands = g.lands.map((land) => ({
            ...land,
            prices: [...land.prices, null],
            ...(land.fees && { fees: [...land.fees, 0] }),
          }));
        }
        label = '소유물 종류 추가 · ' + action.name;
      }
      break;
    }
    case 'adjust': {
      const { player: p, changes, item, note } = action;
      check(
        item || changes.some((n) => n !== 0),
        '변경할 수량을 입력해 주세요.',
      );
      check(
        changes.length === g.resources.length,
        '자원 목록을 다시 확인해 주세요.',
      );
      const details: string[] = [];
      changes.forEach((n, i) => {
        if (n !== 0) {
          add(p, i, n);
          details.push(res(i) + ' ' + signed(n));
        }
      });
      if (item) {
        check(
          item.owner === p && !g.items.some((i) => i.id === item.id),
          '소유자를 확인해 주세요.',
        );
        validateItem(item);
        const parent = g.items.find((i) => i.id === item.parent);
        g.items = [...g.items, item];
        details.unshift(
          (parent ? parent.name + ' › ' : '') +
            item.kind +
            ' ' +
            item.name +
            ' 획득',
        );
      }
      label = [player(p), ...details, note].filter(Boolean).join(' · ');
      break;
    }
    case 'send': {
      const { from, to, resource, amount, note } = action;
      check(amount > 0, '보낼 수량을 입력해 주세요.');
      transfer(from, to, resource, amount);
      label = [
        player(from) + ' → ' + player(to),
        res(resource) + ' ' + fmt(amount),
        note,
      ]
        .filter(Boolean)
        .join(' · ');
      break;
    }
    case 'edit':
    case 'sell': {
      const item = g.items.find((i) => i.id === action.id);
      check(item, '소유물을 찾을 수 없어요.');
      if (action.type === 'edit') {
        check(
          !isPlot(g, item) || item.name === action.name,
          '가격표에 있는 토지 이름은 변경할 수 없어요.',
        );
        const next = {
          ...item,
          name: action.name,
          value: action.value,
          fee: action.fee,
        };
        if (item.fee !== next.fee) delete next.pairFee;
        validateItem(next);
        g.items = g.items.map((i) => (i === item ? next : i));
        label =
          player(item.owner) +
          ' · ' +
          item.name +
          ' 수정 · ' +
          next.name +
          ' (가치 ' +
          fmt(next.value) +
          ', 이용료 ' +
          fmt(next.fee) +
          ')';
      } else {
        const { amount, buyer } = action;
        quantity(amount);
        const related = (i: Item) => i.id === item.id || i.parent === item.id;
        check(
          !item.parent || buyer === undefined,
          '연결된 소유물은 상위 소유물과 함께 양도해 주세요.',
        );
        if (buyer === undefined) {
          add(item.owner, 0, amount);
          g.items = g.items.filter((i) => !related(i));
        } else {
          transfer(buyer, item.owner, 0, amount);
          g.items = g.items.map((i) =>
            related(i) ? { ...i, owner: buyer } : i,
          );
        }
        label =
          player(item.owner) +
          ' · ' +
          item.name +
          (buyer === undefined ? ' 매각' : ' → ' + player(buyer)) +
          ' · ' +
          res(0) +
          ' ' +
          fmt(amount);
      }
      break;
    }
  }
  g.players.forEach((_, i) => quantity(score(g, i)));
  return { next: g, entry: { action, time, label } };
}
// Keep photo references outside the turn history so undo preserves the album.
export function encode(g: Game) {
  return JSON.stringify({
    setup: g.setup,
    id: g.id,
    updated: g.updated,
    photos: g.photos,
    events: g.history.map(({ action, time }) => ({ action, time })),
  });
}
export function decode(json: string): Game {
  const { setup, id, updated, events, photos = [] } = JSON.parse(json);
  let game = createGame(setup, id, updated);
  check(Array.isArray(events), '잘못된 기록입니다.');
  check(
    Array.isArray(photos) &&
      photos.every(
        (p) =>
          typeof p?.id === 'string' &&
          /^[a-z0-9-]+$/i.test(p.id) &&
          (p.cover === undefined || p.cover === true) &&
          Number.isSafeInteger(p.turn) &&
          p.turn >= 0 &&
          Number.isFinite(p.time),
      ),
    '사진 기록을 읽지 못했습니다.',
  );
  for (const { action, time } of events) {
    const { next, entry } = transact(game, action, time);
    game = next;
    game.history.push(entry);
  }
  return { ...game, updated, photos };
}
export function undo(g: Game) {
  check(g.history.length, '취소할 기록이 없어요.');
  return decode(
    encode({ ...g, updated: Date.now(), history: g.history.slice(0, -1) }),
  );
}
