import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { ImagePickerAsset } from 'expo-image-picker';
import { CoverPicker } from '@/components/game-photos';
import { ResourceInput } from '@/components/resource-input';
import {
  colors,
  createGame,
  presets,
  resourceLabel,
  type Resource,
  type Rules,
  type Game,
  type Player,
} from '@/game/model';
import { useLibrary } from '@/game/store';
import {
  Amount,
  Btn,
  Card,
  Chips,
  ErrorText,
  Field,
  Header,
  Hint,
  Message,
  Row,
  Screen,
  Sheet,
  T,
  Tool,
  useColors,
} from '@/components/ui';
import { Icon } from '@/components/art';
import { LandPrices } from '@/components/land-prices';
import { GameCatalog } from '@/components/game-catalog';
import type { SavedTemplate } from '@/game/templates';

export default function SetupRoute() {
  const { copy, preset, template } = useLocalSearchParams<{
    copy?: string;
    preset?: string;
    template?: string;
  }>();
  const ready = useLibrary((s) => s.ready);
  const original = useLibrary((s) => s.games.find((g) => g.id === copy));
  const saved = useLibrary((s) => s.templates.find((t) => t.id === template));
  if (!ready) return <Message text="불러오는 중…" />;
  if (copy && !original) return <Message text="이 설정을 찾을 수 없어요." />;
  if (template && !saved) return <Message text="저장한 룰을 찾을 수 없어요." />;
  if (!original && !saved && !presets[Number(preset)])
    return (
      <Screen header={<Header title="새 게임" />}>
        <GameCatalog />
      </Screen>
    );
  return (
    <SetupForm
      key={copy ?? template ?? preset}
      original={original}
      saved={saved}
      initial={Number(preset) || 0}
    />
  );
}
function SetupForm({
  original,
  saved,
  initial,
}: {
  original?: Game;
  saved?: SavedTemplate;
  initial: number;
}) {
  const startGame = useLibrary((s) => s.startGame);
  const [cover, setCover] = useState<ImagePickerAsset>();
  const [starting, setStarting] = useState(false);
  const saveTemplate = useLibrary((s) => s.saveTemplate);
  const c = useColors();
  const source = original
    ? '이전 게임 복사'
    : (saved?.title ?? presets[initial].title);
  const [title, setTitle] = useState(
    original
      ? original.title + ' 2'
      : (saved?.title ?? (initial ? source : '')),
  );
  const [record, setRecord] = useState(saved);
  const [ruleTitle, setRuleTitle] = useState<string>();
  const [ruleError, report] = useState('');
  const [notice, notify] = useState('');
  const [players, setPlayers] = useState<Player[]>(
    () =>
      original?.players ??
      Array.from({ length: saved?.playerCount ?? 2 }, (_, i) => ({
        name: '플레이어 ' + (i + 1),
        color: colors[i % colors.length],
      })),
  );
  const [colorFor, choose] = useState<number>();
  const [pricing, setPricing] = useState(false);
  const [rules, update] = useState<Rules>(
    original
      ? {
          resources: original.resources,
          kinds: original.kinds,
          lands: original.lands,
          rank: original.rank,
          notes: original.notes,
        }
      : (saved?.rules ?? presets[initial].rules),
  );
  const { resources, kinds, rank, lands = [] } = rules;
  const [error, setError] = useState('');
  function editResource(index: number, data: Partial<Resource>) {
    update({
      ...rules,
      resources: resources.map((r, i) => (i === index ? { ...r, ...data } : r)),
    });
  }
  function editPlayer(index: number, data: Partial<Player>) {
    setPlayers(players.map((p, i) => (i === index ? { ...p, ...data } : p)));
  }
  function addPlayer() {
    let n = players.length + 1;
    while (players.some((p) => p.name.trim() === '플레이어 ' + n)) n++;
    const color =
      colors.find((col) => !players.some((p) => p.color === col)) ??
      colors[players.length % colors.length];
    setPlayers([...players, { name: '플레이어 ' + n, color }]);
  }
  function cleanRules(): Rules {
    return {
      resources: resources.map((r) => ({ ...r, name: r.name.trim() })),
      kinds: kinds.map((k) => k.trim()),
      ...(lands.length ? { lands } : {}),
      ...(rules.notes?.trim() ? { notes: rules.notes.trim() } : {}),
      rank,
    };
  }
  function storeRule(id?: string) {
    try {
      const next = saveTemplate(
        {
          title: ruleTitle ?? '',
          playerCount: players.length,
          rules: cleanRules(),
        },
        id,
      );
      setRecord(next);
      if (!title.trim()) setTitle(next.title);
      setRuleTitle(undefined);
      notify('‘' + next.title + '’ 저장 완료 · 목록의 ⋯에서 공유할 수 있어요.');
    } catch (e) {
      report((e as Error).message);
    }
  }
  async function start() {
    if (starting) return;
    setStarting(true);
    setError('');
    try {
      const game = createGame({
        title: title.trim() || '게임 ' + new Date().toLocaleDateString('ko-KR'),
        players: players.map((p) => ({ ...p, name: p.name.trim() })),
        ...cleanRules(),
      });
      await startGame(game, cover);
      router.replace({ pathname: '/play', params: { id: game.id } });
    } catch (e) {
      setStarting(false);
      setError((e as Error).message);
    }
  }
  return (
    <Screen
      header={
        <Header
          title={record?.title ?? source}
          right={
            <Btn
              small
              tone="soft"
              icon="list"
              label="목록"
              disabled={starting}
              onPress={() => router.replace('/setup')}
            />
          }
        />
      }
      footer={
        <>
          <ErrorText message={error} />
          {!!notice && <Hint>{notice}</Hint>}
          <Row>
            <Btn
              label="룰 저장"
              disabled={starting}
              icon="copy"
              tone="soft"
              onPress={() => {
                report('');
                setRuleTitle(record?.title ?? title.trim().slice(0, 40));
              }}
            />
            <Btn
              label={starting ? '저장 중…' : '게임 시작'}
              disabled={starting}
              onPress={start}
              icon="next"
              style={{ flex: 1 }}
            />
          </Row>
        </>
      }
    >
      <Card>
        <T bold size={17}>
          게임 이름
        </T>
        <Field
          placeholder="예시 · 주말 보드게임"
          value={title}
          onChangeText={setTitle}
        />
        <CoverPicker asset={cover} change={setCover} disabled={starting} />
        {!original && !saved && (
          <Hint>
            {initial === 0
              ? '자산과 순위, 규칙 메모를 직접 정하세요. 룰을 저장하면 다음 판에도 불러와 공유할 수 있어요.'
              : '기록용 예시 설정입니다. 사용 중인 게임에 맞게 변경하세요.'}
          </Hint>
        )}
      </Card>
      <Card>
        <Row>
          <T bold size={17} style={{ flex: 1 }}>
            플레이어 {players.length}명
          </T>
          <Btn small tone="soft" icon="plus" label="추가" onPress={addPlayer} />
        </Row>
        <Hint>색상을 눌러 변경하세요. 위에서부터 차례대로 진행합니다.</Hint>
        {players.map((p, i) => (
          <Row key={i}>
            <Pressable
              accessibilityLabel={p.name + ' 색상'}
              onPress={() => choose(i)}
              style={{
                height: 36,
                width: 36,
                borderRadius: 18,
                backgroundColor: p.color,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <T bold color="white">
                {i + 1}
              </T>
            </Pressable>
            <Field
              style={{ flex: 1 }}
              maxLength={16}
              accessibilityLabel={i + 1 + '번째 이름'}
              selectTextOnFocus
              value={p.name}
              onChangeText={(name) => editPlayer(i, { name })}
            />
            {players.length > 2 && (
              <Tool
                label="플레이어 삭제"
                icon="close"
                onPress={() => setPlayers(players.filter((_, j) => j !== i))}
              />
            )}
          </Row>
        ))}
      </Card>
      <Card>
        <T bold size={17}>
          자산 설정
        </T>
        <Hint>자원 이름 앞의 웃는 얼굴을 눌러 이모지를 고르세요.</Hint>
        <Row style={{ gap: 6 }}>
          <T bold style={{ flex: 1 }}>
            자원 이름
          </T>
          <T bold style={{ width: '36%', minWidth: 104 }}>
            1인당 시작 수량
          </T>
          <View style={{ width: 40 }} />
        </Row>
        {resources.map((r, i) => (
          <ResourceInput
            key={i}
            name={r.name}
            emoji={r.emoji}
            onName={(name) => editResource(i, { name })}
            onEmoji={(emoji) => editResource(i, { emoji })}
          >
            <Amount
              label={resourceLabel(r) + ' 시작 수량'}
              value={r.initial}
              style={{ width: '36%', minWidth: 104, paddingHorizontal: 7 }}
              change={(initial) => editResource(i, { initial })}
            />
            {resources.length === 1 ? (
              <View style={{ width: 40 }} />
            ) : (
              <Tool
                icon="close"
                label="자원 삭제"
                onPress={() =>
                  update({
                    ...rules,
                    resources: resources.filter((_, j) => j !== i),
                    rank: rank === i ? 0 : rank > i ? rank - 1 : rank,
                  })
                }
              />
            )}
          </ResourceInput>
        ))}
        <Btn
          tone="soft"
          small
          label="자원 추가"
          icon="plus"
          onPress={() =>
            update({
              ...rules,
              resources: [...resources, { name: '', initial: 0 }],
            })
          }
        />
        <T bold>소유물 종류</T>
        <Hint>
          토지, 건물, 카드처럼 이름을 붙여 따로 기록할 종류를 추가하세요. 게임
          중에도 추가할 수 있어요.
        </Hint>
        {kinds.map((kind, i) => (
          <Row key={i}>
            <Field
              style={{ flex: 1 }}
              value={kind}
              maxLength={16}
              placeholder="예시 · 카드"
              onChangeText={(name) =>
                update({
                  ...rules,
                  kinds: kinds.map((k, j) => (j === i ? name : k)),
                })
              }
            />
            {i === 0 && lands.length > 0 ? (
              <T size={13} color={c.accent}>
                부동산
              </T>
            ) : (
              <Tool
                icon="close"
                label="종류 삭제"
                onPress={() =>
                  update({
                    ...rules,
                    kinds: kinds.filter((_, j) => j !== i),
                    lands: lands.map((l) => ({
                      ...l,
                      prices: l.prices.filter((_, j) => j !== i),
                      ...(l.fees && { fees: l.fees.filter((_, j) => j !== i) }),
                      ...(i === 1 && { pairFee: undefined }),
                    })),
                  })
                }
              />
            )}
          </Row>
        ))}
        <Btn
          tone="soft"
          small
          label="소유물 종류 추가"
          icon="plus"
          onPress={() =>
            update({
              ...rules,
              kinds: [...kinds, ''],
              lands: lands.map((l) => ({
                ...l,
                prices: [...l.prices, null],
                ...(l.fees && { fees: [...l.fees, 0] }),
              })),
            })
          }
        />
      </Card>
      {kinds.length > 0 &&
        (lands.length > 0 || presets[initial]?.rules.lands) && (
          <Card>
            <T bold size={17}>
              땅별 가격표 · {lands.filter((l) => !l.special).length}곳
            </T>
            <Hint>
              사용 중인 게임판에 맞춰 구매가와 통행료를 수정할 수 있습니다. 첫
              소유물({kinds[0] || '미정'})을 토지로 사용하고{' '}
              {resourceLabel(resources[0]) || '첫 자원'}으로 결제합니다.
            </Hint>
            <Btn
              label="땅과 가격 설정"
              icon="edit"
              tone="soft"
              onPress={() => setPricing(true)}
            />
          </Card>
        )}
      {kinds.length > 0 &&
        lands.length === 0 &&
        !presets[initial]?.rules.lands && (
          <Btn
            small
            tone="soft"
            icon="plus"
            label="땅별 가격표 추가 (선택)"
            onPress={() => setPricing(true)}
          />
        )}
      <Card>
        <T bold size={17}>
          순위 기준
        </T>
        <Chips
          options={[
            ...resources.map((r) => resourceLabel(r) || '새 자원'),
            '총자산',
          ]}
          selected={rank === -1 ? resources.length : rank}
          onChange={(i) =>
            update({ ...rules, rank: i === resources.length ? -1 : i })
          }
        />
        <Hint>
          총자산은 첫 자원({resourceLabel(resources[0]) || '미정'})의 잔액과
          소유물 가치를 합산합니다. 매각과 이용료도 첫 자원으로 정산합니다.
        </Hint>
      </Card>
      <Card>
        <T bold size={17}>
          규칙 메모
        </T>
        <Hint>
          게임 중 관리 메뉴에서 확인할 수 있어요. 메모 내용은 자동 계산에
          적용되지 않습니다.
        </Hint>
        <Field
          multiline
          maxLength={2000}
          style={{ minHeight: 104, textAlignVertical: 'top' }}
          accessibilityLabel="규칙 메모"
          placeholder="예시 · 5라운드 후 점수가 가장 높은 사람이 승리"
          value={rules.notes ?? ''}
          onChangeText={(notes) => update({ ...rules, notes })}
        />
      </Card>
      {ruleTitle !== undefined && (
        <Sheet title="룰 저장" close={() => setRuleTitle(undefined)}>
          <Field
            accessibilityLabel="룰 이름"
            placeholder="룰 이름"
            value={ruleTitle}
            onChangeText={setRuleTitle}
          />
          <Hint>
            인원수와 자산, 순위 기준, 가격표, 규칙 메모를 이 기기에 저장합니다.
            플레이어 이름과 기본 사진, 진행 기록은 제외합니다.
          </Hint>
          <ErrorText message={ruleError} />
          {record && (
            <Btn
              label="기존 룰 업데이트"
              onPress={() => storeRule(record.id)}
            />
          )}
          <Btn
            label={record ? '새 룰로 따로 저장' : '내 룰에 저장'}
            tone={record ? 'soft' : 'main'}
            onPress={() => storeRule()}
          />
        </Sheet>
      )}
      {pricing && (
        <Sheet title="땅별 가격표" close={() => setPricing(false)}>
          <LandPrices
            rules={rules}
            save={(i, land) => {
              const next = [...lands];
              next[i] = land;
              update({ ...rules, lands: next });
              setPricing(false);
            }}
            remove={(i) => {
              update({ ...rules, lands: lands.filter((_, j) => i !== j) });
              setPricing(false);
            }}
          />
        </Sheet>
      )}
      {colorFor !== undefined && (
        <Sheet title="플레이어 색상" close={() => choose(undefined)}>
          <Row style={{ flexWrap: 'wrap' }}>
            {colors.map((color, i) => (
              <Pressable
                key={color}
                accessibilityLabel={'색상 ' + (i + 1)}
                style={{
                  backgroundColor: color,
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                onPress={() => {
                  editPlayer(colorFor, { color });
                  choose(undefined);
                }}
              >
                {players[colorFor].color === color && (
                  <Icon name="check" color="white" />
                )}
              </Pressable>
            ))}
          </Row>
        </Sheet>
      )}
    </Screen>
  );
}
