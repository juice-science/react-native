import { useState } from 'react';
import { View } from 'react-native';
import { type Land, type Rules } from '@/game/model';
import { Amount, Btn, Chips, ErrorText, Field, Hint, Row, T } from './ui';

export function LandPrices({
  rules: { lands = [], kinds, resources },
  save,
  remove,
}: {
  rules: Rules;
  save: (index: number, land: Land) => void;
  remove?: (index: number) => void;
}) {
  const [index, select] = useState<number>();
  const [name, setName] = useState('');
  const [prices, setPrices] = useState<Land['prices']>([]);
  const [error, report] = useState('');
  function edit(i: number) {
    select(i);
    setName(lands[i]?.name ?? '');
    setPrices(lands[i]?.prices ?? kinds.map((_, k) => (k === 0 ? 0 : null)));
    report('');
  }
  if (index === undefined)
    return (
      <>
        <Hint>
          땅을 선택해 구매 항목과 가격을 설정하세요. 결제 자원은{' '}
          {resources[0].name}입니다.
        </Hint>
        <Btn
          label="땅 추가"
          icon="plus"
          tone="soft"
          onPress={() => edit(lands.length)}
        />
        <Chips
          options={lands.map((l) => l.name)}
          selected={-1}
          onChange={edit}
        />
      </>
    );
  function change(k: number, value: number | null) {
    setPrices(prices.map((v, j) => (j === k ? value : v)));
  }
  return (
    <>
      <Row>
        <Btn
          small
          tone="plain"
          icon="back"
          label="목록"
          onPress={() => select(undefined)}
        />
        <T bold style={{ flex: 1 }}>
          {lands[index] ? '가격 수정' : '새 땅'} · {resources[0].name}
        </T>
      </Row>
      {remove || !lands[index] ? (
        <Field
          accessibilityLabel="땅 이름"
          placeholder="땅 이름"
          maxLength={20}
          value={name}
          onChangeText={setName}
        />
      ) : (
        <T bold size={18}>
          {name}
        </T>
      )}
      <Hint>
        첫 항목은 토지입니다. 이 땅에서 구매할 건물만 포함하세요. 가격이 0이면
        무료입니다.
      </Hint>
      {kinds.map((kind, k) => (
        <Row key={k} style={{ gap: 6 }}>
          <T style={{ flex: 1 }}>{kind || '새 종류'}</T>
          {prices[k] !== null && (
            <Amount
              label={kind + ' 가격'}
              value={prices[k]}
              style={{ width: '43%' }}
              change={(v) => change(k, v)}
            />
          )}
          {k === 0 ? (
            <View style={{ width: 64 }} />
          ) : (
            <Btn
              small
              style={{ width: 64 }}
              label={prices[k] === null ? '추가' : '제외'}
              tone={prices[k] === null ? 'soft' : 'plain'}
              onPress={() => change(k, prices[k] === null ? 0 : null)}
            />
          )}
        </Row>
      ))}
      <ErrorText message={error} />
      <Btn
        label="가격표 저장"
        onPress={() => {
          const trimmed = name.trim();
          if (!trimmed) return report('땅 이름을 입력해 주세요.');
          if (
            lands.some(
              (l, i) =>
                i !== index && l.name.toLowerCase() === trimmed.toLowerCase(),
            )
          )
            return report('이미 등록된 땅입니다.');
          save(index, { name: trimmed, prices });
        }}
      />
      {remove && lands[index] && (
        <Btn label="이 땅 삭제" tone="danger" onPress={() => remove(index)} />
      )}
    </>
  );
}
