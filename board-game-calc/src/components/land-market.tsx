import { useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  current,
  resourceLabel,
  fmt,
  currentLocation,
  plotFee,
  spaceTravel,
  uid,
  type Action,
  type Game,
  type Item,
  type Land,
  type buildingSites,
} from '@/game/model';
import { Icon } from './art';
import { landLabel } from './land-label';
import { Amount, Btn, Card, Chips, Hint, Row, T, useColors } from './ui';

type Buy = (index: number, kind: number) => void;

export function LandMarket({
  g,
  choose,
  buy,
  build,
  contribute,
  payRent,
}: {
  g: Game;
  choose: () => void;
  buy: Buy;
  build?: () => void;
  contribute: () => void;
  payRent: (plot: Item) => void;
}) {
  const c = useColors();
  const p = current(g);
  const { index, land, plot } = currentLocation(g);
  const mine = plot?.owner === p;
  const fee = plot && !mine ? plotFee(g, plot) : 0;
  const last = g.history.at(-1)?.action;
  return (
    <Card>
      <Row>
        <View style={{ flex: 1, gap: 3 }}>
          <Hint>현재 위치</Hint>
          <T bold size={20}>
            {land ? landLabel(land.name) : '땅을 선택하세요'}
          </T>
        </View>
        <Btn
          icon="list"
          small
          label={land ? '위치 변경' : '땅 선택'}
          onPress={choose}
        />
      </Row>
      {land?.special && land.special !== 'island' && last?.type === 'visit' && (
        <T color={c.green} bold size={14}>
          {g.history.at(-1)?.label}
        </T>
      )}
      {land && !land.special && (
        <>
          <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <T bold size={13} color={mine ? c.green : c.sub}>
              {plot
                ? mine
                  ? '내 땅'
                  : g.players[plot.owner].name + ' 소유'
                : '소유자 없음'}
            </T>
            <T bold size={14}>
              {resourceLabel(g.resources[0])} {fmt(g.balances[p][0])}
            </T>
          </Row>
          {plot && !mine && (
            <>
              {last?.type === 'rent' && last.plotId === plot.id && (
                <T color={c.green} bold size={14}>
                  {g.players[plot.owner].name}에게 이용료 {fmt(last.amount)}{' '}
                  지급 완료
                </T>
              )}
              <Btn
                label={fee ? '이용료 내기 · ' + fmt(fee) : '이용료 내기'}
                icon="send"
                onPress={() => payRent(plot)}
              />
            </>
          )}
          <PriceGrid g={g} index={index} land={land} plot={plot} buy={buy} />
          {!plot && land.prices.slice(1).some((v) => v !== null) && (
            <Hint>{g.kinds[0]} 구매 후 건물을 지을 수 있어요.</Hint>
          )}
        </>
      )}
      {build && (
        <Btn
          label="내 땅에 건물 짓기"
          icon="home"
          tone="soft"
          onPress={build}
        />
      )}
      {g.lands?.some((l) => l.special === 'welfare') && (
        <Row
          style={{ borderTopWidth: 1, borderTopColor: c.line, paddingTop: 12 }}
        >
          <View style={{ flex: 1 }}>
            <Hint>사회복지기금</Hint>
            <T bold size={17}>
              {fmt(g.fund)}
            </T>
          </View>
          <Btn label="기금 납부" small tone="soft" onPress={contribute} />
        </Row>
      )}
    </Card>
  );
}

function PriceGrid({
  g,
  index,
  land,
  plot,
  buy,
  buildingsOnly = false,
}: {
  g: Game;
  index: number;
  land: Land;
  plot?: Item;
  buy: Buy;
  buildingsOnly?: boolean;
}) {
  const c = useColors();
  return (
    <Row style={{ flexWrap: 'wrap', gap: 8 }}>
      {land.prices.map((price, kind) => {
        if (price === null || (buildingsOnly && kind === 0)) return null;
        const available = kind === 0 ? !plot : plot?.owner === current(g);
        const count =
          kind && plot
            ? g.items.filter(
                (i) => i.parent === plot.id && i.kind === g.kinds[kind],
              ).length
            : 0;
        const color = available ? c.accent : c.sub;
        return (
          <Pressable
            key={kind}
            accessibilityRole="button"
            accessibilityLabel={
              land.name + ' ' + g.kinds[kind] + ' ' + fmt(price)
            }
            disabled={!available}
            onPress={() => buy(index, kind)}
            style={({ pressed }) => ({
              width: '48%',
              padding: 12,
              gap: 4,
              borderRadius: 14,
              backgroundColor: available ? c.tint : c.field,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Row style={{ gap: 4 }}>
              <T size={13} color={color} bold style={{ flex: 1 }}>
                {g.kinds[kind]}
                {count > 0 ? ' · ' + count + '개' : ''}
              </T>
              {available ? (
                <Icon name="right" color={color} size={15} />
              ) : kind === 0 && plot ? (
                <Icon name="check" color={c.green} size={16} />
              ) : null}
            </Row>
            <T size={17} color={available ? c.text : c.sub} bold>
              {fmt(price)}
            </T>
            {land.fees && (
              <T size={12} color={c.sub}>
                통행료 {fmt(land.fees[kind])}
              </T>
            )}
            {kind === 1 && land.pairFee !== undefined && (
              <T size={12} color={c.sub}>
                2채 {fmt(land.pairFee)}
              </T>
            )}
            {kind === 0 && land.spaceFee !== undefined && (
              <T size={12} color={c.sub}>
                우주여행 {fmt(land.spaceFee)}
              </T>
            )}
          </Pressable>
        );
      })}
    </Row>
  );
}

export function BuildingPicker({
  g,
  sites,
  buy,
}: {
  g: Game;
  sites: ReturnType<typeof buildingSites>;
  buy: Buy;
}) {
  const [selected, select] = useState(0);
  const site = sites[selected];
  if (!site) return <Hint>건물을 지을 수 있는 땅이 없어요.</Hint>;
  return (
    <>
      <Hint>현재 위치를 유지한 채 건물을 지을 땅을 선택하세요.</Hint>
      <Chips
        options={sites.map(({ land }) => landLabel(land.name))}
        selected={selected}
        onChange={select}
      />
      <T bold>
        {g.players[current(g)].name} · {resourceLabel(g.resources[0])}{' '}
        {fmt(g.balances[current(g)][0])}
      </T>
      <PriceGrid g={g} {...site} buy={buy} buildingsOnly />
    </>
  );
}

export function ConfirmRent({
  g,
  plot,
  commit,
  close,
}: {
  g: Game;
  plot: Item;
  commit: (a: Action) => void;
  close: () => void;
}) {
  const c = useColors();
  const p = current(g);
  const fee = plotFee(g, plot);
  const [amount, setAmount] = useState(fee);
  const after = g.balances[p][0] - amount;
  return (
    <>
      <T bold size={18}>
        {landLabel(plot.name)} · {g.players[p].name} →{' '}
        {g.players[plot.owner].name}
      </T>
      <Hint>
        {fee > 0
          ? '토지 ' +
            fmt(plot.fee) +
            ' + 건물 ' +
            fmt(fee - plot.fee) +
            ' · 이번에 낼 금액을 조정할 수 있어요.'
          : '설정된 이용료가 없어요. 이번에 낼 금액을 입력하세요.'}
      </Hint>
      {plot.spaceFee !== undefined &&
        !g.lands?.some((l) => l.special === 'space') && (
          <Chips
            options={['도착 ' + fmt(fee), '우주여행 ' + fmt(plot.spaceFee)]}
            selected={amount === fee ? 0 : amount === plot.spaceFee ? 1 : -1}
            onChange={(i) => setAmount(i === 0 ? fee : (plot.spaceFee ?? 0))}
          />
        )}
      <Row>
        <T bold style={{ flex: 1 }}>
          이용료 · {resourceLabel(g.resources[0])}
        </T>
        <Amount
          label="지불할 이용료"
          value={amount}
          change={setAmount}
          style={{ flex: 1 }}
        />
      </Row>
      <Card style={{ backgroundColor: c.field, gap: 8 }}>
        <Row>
          <T style={{ flex: 1 }}>{g.players[p].name}</T>
          <T color={after < 0 ? c.red : c.text}>
            {fmt(g.balances[p][0])} → {fmt(after)}
          </T>
        </Row>
        <Row>
          <T style={{ flex: 1 }}>{g.players[plot.owner].name}</T>
          <T>
            {fmt(g.balances[plot.owner][0])} →{' '}
            {fmt(g.balances[plot.owner][0] + amount)}
          </T>
        </Row>
      </Card>
      <Row>
        <Btn label="취소" tone="plain" style={{ flex: 1 }} onPress={close} />
        <Btn
          label={after < 0 ? '잔액 부족' : '이용료 지불'}
          style={{ flex: 2 }}
          disabled={amount <= 0 || after < 0}
          onPress={() => commit({ type: 'rent', plotId: plot.id, amount })}
        />
      </Row>
    </>
  );
}

export function FundPayment({
  g,
  commit,
}: {
  g: Game;
  commit: (a: Action) => void;
}) {
  const [payer, choose] = useState(current(g));
  const [amount, setAmount] = useState(0);
  const balance = g.balances[payer][0];
  return (
    <>
      <T bold>납부할 플레이어</T>
      <Chips
        options={g.players.map((p) => p.name)}
        selected={payer}
        onChange={choose}
      />
      <T>
        {g.players[payer].name} · 보유 {resourceLabel(g.resources[0])}{' '}
        {fmt(balance)}
      </T>
      <Amount label="기금 납부액" value={amount} change={setAmount} />
      <T bold>
        사회복지기금 {fmt(g.fund)} → {fmt(g.fund + amount)}
      </T>
      <Hint>
        다음에 접수처에 도착하는 플레이어가 모인 기금 전액을 받습니다.
      </Hint>
      <Btn
        label={amount > balance ? '잔액 부족' : '납부하기'}
        disabled={amount <= 0 || amount > balance}
        onPress={() => commit({ type: 'contribute', player: payer, amount })}
      />
    </>
  );
}

export function LandPicker({
  g,
  commit,
  close,
}: {
  g: Game;
  commit: (a: Action) => void;
  close: () => void;
}) {
  const index = g.positions[current(g)];
  const trip = spaceTravel(g);
  return (
    <>
      <Hint>
        {g.players[current(g)].name}의 위치를 선택하면 구매하지 않아도
        기록됩니다.
      </Hint>
      {g.lands?.some((l) => l.special === 'welfare') && (
        <Hint>
          접수처에 도착하면 사회복지기금 전액({fmt(g.fund)})을 받습니다.
        </Hint>
      )}
      {g.lands?.some((l) => l.special === 'space') && (
        <Hint>
          {trip?.amount
            ? '우주여행 도착 시 컬럼비아호 소유자 ' +
              g.players[trip.owner].name +
              '에게 요금 ' +
              fmt(trip.amount) +
              ' 자동 이체'
            : '이번 우주여행은 무료입니다.'}
        </Hint>
      )}
      <Chips
        options={(g.lands ?? []).map((l) => landLabel(l.name))}
        selected={index ?? -1}
        onChange={(i) =>
          i === index ? close() : commit({ type: 'visit', index: i })
        }
      />
    </>
  );
}

export function ConfirmPurchase({
  g,
  index,
  kind,
  commit,
  close,
}: {
  g: Game;
  index: number;
  kind: number;
  commit: (a: Action) => void;
  close: () => void;
}) {
  const c = useColors();
  const p = current(g);
  const land = g.lands?.[index];
  const price = land?.prices[kind];
  if (!land || price == null) return <Hint>구매 항목을 다시 선택하세요.</Hint>;
  const balance = g.balances[p][0];
  const after = balance - price;
  return (
    <>
      <T bold size={18}>
        {landLabel(land.name)} · {g.kinds[kind]} 구매할까요?
      </T>
      <Hint>
        {g.players[p].name} · {resourceLabel(g.resources[0])} 기준
      </Hint>
      <Card style={{ backgroundColor: c.field, gap: 8 }}>
        <Row>
          <T style={{ flex: 1 }}>보유 금액</T>
          <T>{fmt(balance)}</T>
        </Row>
        <Row>
          <T style={{ flex: 1 }}>구매 가격</T>
          <T bold>{fmt(price)}</T>
        </Row>
        {land.fees && (
          <Row>
            <T style={{ flex: 1 }}>통행료</T>
            <T>{fmt(land.fees[kind])}</T>
          </Row>
        )}
        {kind === 1 && land.pairFee !== undefined && (
          <Hint>
            {g.kinds[kind]} 두 채의 통행료 합계는 {fmt(land.pairFee)}입니다.
          </Hint>
        )}
        {kind === 0 && land.spaceFee !== undefined && (
          <Hint>우주여행 요금은 {fmt(land.spaceFee)}입니다.</Hint>
        )}
        <Row style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 10 }}>
          <T bold style={{ flex: 1 }}>
            {after < 0 ? '부족한 금액' : '구매 후 잔액'}
          </T>
          <T bold size={18} color={after < 0 ? c.red : c.accent}>
            {fmt(Math.abs(after))}
          </T>
        </Row>
      </Card>
      <Row>
        <Btn label="취소" tone="plain" style={{ flex: 1 }} onPress={close} />
        <Btn
          label={after < 0 ? '잔액 부족' : '구매하기'}
          disabled={after < 0}
          style={{ flex: 2 }}
          onPress={() => commit({ type: 'buy', index, kind, id: uid() })}
        />
      </Row>
    </>
  );
}
