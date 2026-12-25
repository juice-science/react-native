import { useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  current,
  fmt,
  currentLocation,
  plotFee,
  uid,
  type Action,
  type Game,
  type Item,
} from '@/game/model';
import { Icon } from './art';
import { Amount, Btn, Card, Chips, Hint, Row, T, useColors } from './ui';

export function LandMarket({
  g,
  choose,
  buy,
  payRent,
}: {
  g: Game;
  choose: () => void;
  buy: (index: number, kind: number) => void;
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
            {land?.name ?? '땅을 선택하세요'}
          </T>
        </View>
        <Btn
          icon="list"
          small
          label={land ? '위치 변경' : '땅 선택'}
          onPress={choose}
        />
      </Row>
      {land && (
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
              {g.resources[0].name} {fmt(g.balances[p][0])}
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
          <Row style={{ flexWrap: 'wrap', gap: 8 }}>
            {land.prices.map((price, kind) => {
              if (price === null) return null;
              const available = kind === 0 ? !plot : mine;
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
                </Pressable>
              );
            })}
          </Row>
          {!plot && land.prices.slice(1).some((v) => v !== null) && (
            <Hint>{g.kinds[0]} 구매 후 건물을 지을 수 있어요.</Hint>
          )}
        </>
      )}
    </Card>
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
        {plot.name} · {g.players[p].name} → {g.players[plot.owner].name}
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
      <Row>
        <T bold style={{ flex: 1 }}>
          이용료 · {g.resources[0].name}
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
  return (
    <>
      <Hint>
        {g.players[current(g)].name}의 위치를 선택하면 구매하지 않아도
        기록됩니다.
      </Hint>
      <Chips
        options={(g.lands ?? []).map((l) => l.name)}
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
        {land.name} · {g.kinds[kind]} 구매할까요?
      </T>
      <Hint>
        {g.players[p].name} · {g.resources[0].name} 기준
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
