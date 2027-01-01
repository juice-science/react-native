import { useState } from 'react';
import { View } from 'react-native';
import { type Land, type Rules, resourceLabel } from '@/game/model';
import { LandFlag, landLabel } from './land-label';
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
  const [fees, setFees] = useState<number[]>([]);
  const [pairFee, setPairFee] = useState<number>();
  const [spaceFee, setSpaceFee] = useState<number>();
  const [error, report] = useState('');
  const plots = lands.flatMap((land, index) =>
    land.special ? [] : [{ land, index }],
  );
  function edit(i: number) {
    select(i);
    setName(lands[i]?.name ?? '');
    setPrices(lands[i]?.prices ?? kinds.map((_, k) => (k === 0 ? 0 : null)));
    setFees(lands[i]?.fees ?? kinds.map(() => 0));
    setPairFee(lands[i]?.pairFee);
    setSpaceFee(lands[i]?.spaceFee);
    report('');
  }
  if (index === undefined)
    return (
      <>
        <Hint>
          땅을 선택해 구매가와 통행료를 설정하세요. 결제 자원은{' '}
          {resourceLabel(resources[0])}입니다.
        </Hint>
        <Btn
          label="땅 추가"
          icon="plus"
          tone="soft"
          onPress={() => edit(lands.length)}
        />
        <Chips
          options={plots.map(({ land }) => landLabel(land.name))}
          selected={-1}
          onChange={(i) => edit(plots[i].index)}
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
          {lands[index] ? '가격 수정' : '새 땅'} · {resourceLabel(resources[0])}
        </T>
      </Row>
      {remove || !lands[index] ? (
        <Row>
          <LandFlag name={name} />
          <Field
            style={{ flex: 1 }}
            accessibilityLabel="땅 이름"
            placeholder="땅 이름"
            maxLength={20}
            value={name}
            onChangeText={setName}
          />
        </Row>
      ) : (
        <T bold size={18}>
          {landLabel(name)}
        </T>
      )}
      <Hint>
        첫 항목은 토지입니다. 구매가가 0이면 무료입니다. 통행료는 새로 구매할
        소유물에 적용됩니다.
      </Hint>
      {kinds.map((kind, k) => (
        <View key={k} style={{ gap: 6 }}>
          <Row>
            <T bold style={{ flex: 1 }}>
              {kind || '새 종류'}
            </T>
            {k !== 0 && (
              <Btn
                small
                style={{ width: 64 }}
                label={prices[k] === null ? '추가' : '제외'}
                tone={prices[k] === null ? 'soft' : 'plain'}
                onPress={() => change(k, prices[k] === null ? 0 : null)}
              />
            )}
          </Row>
          {prices[k] !== null && (
            <>
              <Row>
                <View style={{ flex: 1, gap: 4 }}>
                  <Hint>구매가</Hint>
                  <Amount
                    label={kind + ' 가격'}
                    value={prices[k]}
                    change={(v) => change(k, v)}
                  />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Hint>통행료</Hint>
                  <Amount
                    label={kind + ' 통행료'}
                    value={fees[k]}
                    change={(v) =>
                      setFees(fees.map((f, j) => (j === k ? v : f)))
                    }
                  />
                </View>
              </Row>
              {k === 1 && pairFee !== undefined && (
                <Row>
                  <T style={{ flex: 1 }}>{kind} 2채 합계</T>
                  <Amount
                    label={kind + ' 2채 통행료'}
                    value={pairFee}
                    change={setPairFee}
                    style={{ flex: 1 }}
                  />
                </Row>
              )}
              {k === 0 && spaceFee !== undefined && (
                <Row>
                  <T style={{ flex: 1 }}>우주여행 요금</T>
                  <Amount
                    label="우주여행 요금"
                    value={spaceFee}
                    change={setSpaceFee}
                    style={{ flex: 1 }}
                  />
                </Row>
              )}
            </>
          )}
        </View>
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
          save(index, {
            name: trimmed,
            prices,
            fees: fees.map((f, k) => (prices[k] === null ? 0 : f)),
            ...(prices[1] != null && pairFee !== undefined && { pairFee }),
            ...(spaceFee !== undefined && { spaceFee }),
          });
        }}
      />
      {remove && lands[index] && (
        <Btn label="이 땅 삭제" tone="danger" onPress={() => remove(index)} />
      )}
    </>
  );
}
