import { useState } from 'react';
import { View } from 'react-native';
import { itemLabel } from './land-label';
import { ResourceInput } from './resource-input';
import { Amount, Btn, Chips, Field, Hint, Row, T, Tool, useColors } from './ui';
import {
  type Action,
  resourceLabel,
  type Game,
  type Item,
  fmt,
  current,
  isPlot,
  uid,
} from '@/game/model';

type Props = { g: Game; commit: (a: Action) => void };
export function RenameGame({ g, commit }: Props) {
  const [title, setTitle] = useState(g.title);
  const trimmed = title.trim();
  return (
    <>
      <Field
        accessibilityLabel="게임 이름"
        placeholder="새 게임 이름"
        selectTextOnFocus
        value={title}
        onChangeText={setTitle}
      />
      <Btn
        label="이름 저장"
        disabled={!trimmed || trimmed === g.title}
        onPress={() => commit({ type: 'rename', title: trimmed })}
      />
    </>
  );
}

function QuickAmounts({
  value,
  set,
}: {
  value: number;
  set: (n: number) => void;
}) {
  return (
    <Row style={{ flexWrap: 'wrap', gap: 6 }}>
      {[1, 5, 10, 100].map((n) => (
        <Btn
          small
          tone="soft"
          key={n}
          label={'+' + n + '만'}
          onPress={() => set(value + n * 10000)}
        />
      ))}
    </Row>
  );
}

function ChangeField({
  name,
  balance,
  delta,
  set,
  large,
}: {
  name: string;
  balance: number;
  delta: number;
  set: (n: number) => void;
  large: boolean;
}) {
  const c = useColors();
  // Preserve the selected direction when the amount is still blank.
  const negative = delta < 0 || Object.is(delta, -0);
  const sign = negative ? -1 : 1;
  return (
    <View style={{ gap: 5 }}>
      <Row>
        <T bold style={{ flex: 1 }}>
          {name}
        </T>
        <T size={13} color={balance + delta < 0 ? c.red : c.sub}>
          {fmt(balance)} → {fmt(balance + delta)}
        </T>
      </Row>
      <Row style={{ gap: 5 }}>
        <Btn
          small
          tone={negative ? 'danger' : 'soft'}
          label={negative ? '차감' : '추가'}
          onPress={() => set(-delta)}
        />
        <Tool
          label={name + ' 1 감소'}
          icon="minus"
          onPress={() => set(delta - 1)}
        />
        <Amount
          label={name + ' 변경 수량'}
          value={Math.abs(delta)}
          change={(n) => set(sign * n)}
          style={{
            flex: 1,
            paddingHorizontal: 6,
            color: negative ? c.red : c.accent,
          }}
        />
        <Tool
          label={name + ' 1 증가'}
          icon="plus"
          onPress={() => set(delta + 1)}
        />
      </Row>
      {large && (
        <QuickAmounts value={Math.abs(delta)} set={(n) => set(n * sign)} />
      )}
    </View>
  );
}

export function Adjust({
  g,
  commit,
  p,
  acquire,
}: { p: number; acquire: boolean } & Props) {
  const [kind, setKind] = useState(0);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [parent, link] = useState(0);
  const [fee, setFee] = useState(0);
  const [value, setValue] = useState<number>();
  const [changes, setChanges] = useState(
    g.resources.map(() => (acquire ? -0 : 0)),
  );
  const roots = g.items.filter((i) => i.owner === p && !i.parent);
  const currency = resourceLabel(g.resources[0]);
  const cost = Math.max(0, -changes[0]);
  function submit() {
    const item = acquire
      ? {
          owner: p,
          kind: g.kinds[kind],
          name: name.trim(),
          parent: roots[parent - 1]?.id,
          fee,
          value: value ?? cost,
          id: uid(),
        }
      : undefined;
    commit({ type: 'adjust', player: p, changes, item, note: note.trim() });
  }
  return (
    <>
      {acquire && (
        <>
          <Chips options={g.kinds} selected={kind} onChange={setKind} />
          <Field
            value={name}
            onChangeText={setName}
            placeholder={g.kinds[kind] + ' 이름 또는 번호'}
          />
          {roots.length > 0 && (
            <>
              <T bold>연결할 소유물</T>
              <Chips
                options={[
                  '없음',
                  ...roots.map((i) => (
                    <>
                      {i.kind} · {itemLabel(g, i)}
                    </>
                  )),
                ]}
                selected={parent}
                onChange={link}
              />
            </>
          )}
        </>
      )}
      <Hint>
        ‘추가’ 또는 ‘차감’을 누르면 입력 방향이 바뀝니다. +와 −는 보유 수량을 한
        개씩 조정합니다.
      </Hint>
      {g.resources.map((r, i) => (
        <ChangeField
          key={i}
          name={resourceLabel(r)}
          balance={g.balances[p][i]}
          delta={changes[i]}
          large={r.initial >= 10000 || g.balances[p][i] >= 10000}
          set={(n) => setChanges(changes.map((v, j) => (i === j ? n : v)))}
        />
      ))}
      {acquire && (
        <>
          <Hint>
            {currency} 기준으로 가치를 기록합니다. 이용료는 받을 때 직접 정산할
            수 있어요.
          </Hint>
          <Row>
            <T style={{ flex: 1 }}>자산 가치</T>
            <Amount
              label="자산 가치"
              value={value ?? cost}
              change={setValue}
              style={{ flex: 1 }}
            />
          </Row>
          <Row>
            <T style={{ flex: 1 }}>이용료</T>
            <Amount
              label="이용료"
              value={fee}
              change={setFee}
              style={{ flex: 1 }}
            />
          </Row>
        </>
      )}
      <Field placeholder="메모 (선택)" value={note} onChangeText={setNote} />
      <Btn
        label={acquire ? '소유물 등록 및 정산' : '변경 적용'}
        onPress={submit}
      />
    </>
  );
}

export function Send({
  g,
  commit,
  p,
  item,
}: { p: number; item?: Item } & Props) {
  const players = g.players
    .map((v, i) => ({ ...v, i }))
    .filter((v) => v.i !== p);
  const [other, select] = useState(
    Math.max(
      0,
      players.findIndex((v) => v.i === current(g)),
    ),
  );
  const [resource, choose] = useState(0);
  const [amount, setAmount] = useState(item?.fee ?? 0);
  const [note, setNote] = useState(item ? item.name + ' 이용료' : '');
  const from = item ? players[other].i : p;
  const to = item ? p : players[other].i;
  const available = g.balances[from][resource];
  return (
    <>
      <T bold>{item ? '지불할 사람' : '받을 사람'}</T>
      <Chips
        options={players.map((v) => v.name)}
        selected={other}
        onChange={select}
      />
      <Chips
        options={g.resources.map(resourceLabel)}
        selected={resource}
        onChange={(i) => {
          choose(i);
          setAmount(0);
        }}
      />
      <T>
        {g.players[from].name} → {g.players[to].name}
      </T>
      <Hint>
        보낼 수 있는 {resourceLabel(g.resources[resource])} · {fmt(available)}
      </Hint>
      <Amount label="보낼 수량" value={amount} change={setAmount} />
      {available >= 10000 && <QuickAmounts value={amount} set={setAmount} />}
      <Field placeholder="메모 (선택)" value={note} onChangeText={setNote} />
      <Btn
        label="보내기"
        onPress={() =>
          commit({
            type: 'send',
            from,
            to,
            resource,
            amount,
            note: note.trim(),
          })
        }
      />
    </>
  );
}

export function Edit({ g, commit, item }: { item: Item } & Props) {
  const [name, setName] = useState(item.name);
  const [fee, setFee] = useState(item.fee);
  const [value, setValue] = useState(item.value);
  const [mode, setMode] = useState(0);
  const [amount, setAmount] = useState(item.value);
  const [target, select] = useState(0);
  const others = g.players
    .map((p, i) => ({ ...p, i }))
    .filter((v) => v.i !== item.owner);
  const linked = g.items.filter((i) => i.parent === item.id);
  return (
    <>
      <Chips
        options={item.parent ? ['수정', '매각'] : ['수정', '매각', '양도']}
        selected={mode}
        onChange={setMode}
      />
      {mode === 0 ? (
        <>
          {isPlot(g, item) ? (
            <Hint>가격표에 등록된 토지 이름은 고정됩니다.</Hint>
          ) : (
            <Field
              placeholder="소유물 이름"
              value={name}
              onChangeText={setName}
            />
          )}
          <Hint>가치와 이용료를 수정해도 현재 잔액은 바뀌지 않습니다.</Hint>
          <T>자산 가치 · {resourceLabel(g.resources[0])}</T>
          <Amount label="가치" value={value} change={setValue} />
          <T>이용료 · {resourceLabel(g.resources[0])}</T>
          <Amount label="이용료" value={fee} change={setFee} />
          <Btn
            label="저장"
            onPress={() =>
              commit({
                type: 'edit',
                id: item.id,
                name: name.trim(),
                fee,
                value,
              })
            }
          />
        </>
      ) : (
        <>
          {mode === 2 && (
            <>
              <T>새 소유자</T>
              <Chips
                options={others.map((p) => p.name)}
                selected={target}
                onChange={select}
              />
            </>
          )}
          {linked.length > 0 && (
            <T>
              연결된 소유물 {linked.length}개도 함께{' '}
              {mode === 1 ? '매각' : '양도'}됩니다.
            </T>
          )}
          <T>받을 {resourceLabel(g.resources[0])} 수량</T>
          <Amount label="받을 수량" value={amount} change={setAmount} />
          <Hint>
            {mode === 1
              ? '소유물은 목록에서 사라지고 입력한 수량을 받습니다.'
              : '새 소유자가 입력한 수량을 지불합니다.'}{' '}
            무료라면 0을 입력하세요.
          </Hint>
          <Btn
            label={mode === 1 ? '매각하기' : '양도하기'}
            onPress={() =>
              commit({
                type: 'sell',
                id: item.id,
                amount,
                buyer: mode === 2 ? others[target].i : undefined,
              })
            }
          />
        </>
      )}
    </>
  );
}

export function AddType({
  commit,
  kindOnly,
}: {
  commit: Props['commit'];
  kindOnly: boolean;
}) {
  const [kind, select] = useState(kindOnly ? 1 : 0);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState<string>();
  const [initial, setInitial] = useState(0);
  return (
    <>
      <Chips
        options={['자원', '소유물 종류']}
        selected={kind}
        onChange={select}
      />
      {kind === 0 ? (
        <>
          <ResourceInput
            name={name}
            emoji={emoji}
            onName={setName}
            onEmoji={setEmoji}
          />
          <T>모든 플레이어에게 지급할 수량</T>
          <Amount label="시작 수량" value={initial} change={setInitial} />
        </>
      ) : (
        <>
          <Field
            placeholder="예시 · 토지, 카드"
            maxLength={16}
            value={name}
            onChangeText={setName}
          />
          <Hint>
            종류를 추가한 뒤 플레이어의 ‘획득’에서 이름과 비용을 기록하세요.
          </Hint>
        </>
      )}
      <Btn
        label="추가하기"
        onPress={() =>
          commit(
            kind
              ? { type: 'kind', name: name.trim() }
              : {
                  type: 'resource',
                  resource: {
                    name: name.trim(),
                    initial,
                    ...(emoji && { emoji }),
                  },
                },
          )
        }
      />
    </>
  );
}
