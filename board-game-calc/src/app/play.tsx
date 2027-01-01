import { Fragment, useState } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import { View, Pressable } from 'react-native';
import {
  applyAction,
  buildingSites,
  current,
  fmt,
  rankName,
  resourceLabel,
  round,
  score,
  undo,
  type Game,
  type Item,
  type Action,
} from '@/game/model';
import { useLibrary } from '@/game/store';
import {
  Adjust,
  Send,
  Edit,
  AddType,
  RenameGame,
} from '@/components/transactions';
import {
  LandMarket,
  BuildingPicker,
  FundPayment,
  LandPicker,
  ConfirmPurchase,
  ConfirmRent,
} from '@/components/land-market';
import { LandPrices } from '@/components/land-prices';
import { GamePhotos, LatestPhoto } from '@/components/game-photos';
import { historyLabel, itemLabel, landLabel } from '@/components/land-label';
import { Icon } from '@/components/art';
import {
  Btn,
  Card,
  ErrorText,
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

type Panel =
  | { type: 'buy'; index: number; kind: number }
  | { type: 'visit' | 'prices' | 'rename' | 'build' | 'fund' }
  | { type: 'rent'; plot: Item }
  | { type: 'adjust' | 'acquire' | 'send'; p: number }
  | { type: 'edit' | 'fee'; item: Item }
  | { type: 'add' | 'kind' | 'menu' | 'end' | 'undo' };
export default function PlayRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const game = useLibrary((s) => s.games.find((g) => g.id === id));
  const ready = useLibrary((s) => s.ready);
  if (!game)
    return (
      <Message
        text={ready ? '게임을 찾을 수 없어요.' : '게임을 불러오는 중…'}
      />
    );
  return <Table key={game.id} g={game} />;
}
function Table({ g }: { g: Game }) {
  const save = useLibrary((s) => s.save);
  const [panel, setPanel] = useState<Panel>();
  const [error, report] = useState('');
  const [tab, select] = useState(0);
  const [limit, more] = useState(30);
  const c = useColors();
  function show(next?: Panel) {
    report('');
    setPanel(next);
  }
  function commit(a: Action | 'undo') {
    try {
      save(a === 'undo' ? undo(g) : applyAction(g, a));
      if (
        a !== 'undo' &&
        (a.type === 'end' || (a.type === 'turn' && g.lands?.length))
      )
        select(0);
      show();
    } catch (e) {
      report((e as Error).message);
    }
  }
  const active = current(g);
  const sites = !g.ended && tab === 0 ? buildingSites(g) : [];
  const buy = (index: number, kind: number) =>
    show({ type: 'buy', index, kind });
  const next = (active + 1) % g.players.length;
  const latest = g.history.at(-1);
  const order = g.players.map((_, i) => i);
  if (g.ended) order.sort((a, b) => score(g, b) - score(g, a));
  else order.push(...order.splice(0, active));
  const panelTitle =
    panel &&
    ('p' in panel ? (
      g.players[panel.p].name +
      ' · ' +
      { adjust: '수량 변경', acquire: '소유물 획득', send: '보내기' }[
        panel.type
      ]
    ) : 'item' in panel ? (
      <>
        {itemLabel(g, panel.item)}
        {panel.type === 'fee' ? ' · 이용료 받기' : ''}
      </>
    ) : (
      {
        add: '자산 추가',
        kind: '소유물 종류 추가',
        menu: '게임 관리',
        rename: '게임 이름 변경',
        rent: '이용료 정산',
        end: '게임 종료',
        undo: '실행 취소',
        buy: '구매 확인',
        build: '내 땅에 건물 짓기',
        fund: '사회복지기금 납부',
        visit: '땅 선택',
        prices: '땅별 가격표',
      }[panel.type]
    ));
  return (
    <Screen
      key={g.lands?.length ? g.turn : undefined}
      header={
        <Header
          title={g.title}
          right={
            <Tool
              label="게임 관리"
              icon="more"
              onPress={() => show({ type: 'menu' })}
            />
          }
        />
      }
      footer={
        <>
          {!panel && <ErrorText message={error} />}
          <Row>
            <Btn
              label={g.ended ? '종료 취소' : '실행 취소'}
              icon="undo"
              tone="soft"
              disabled={!latest}
              onPress={() => show({ type: 'undo' })}
            />
            {g.ended ? (
              <Btn
                label="홈으로"
                icon="home"
                style={{ flex: 1 }}
                onPress={() => router.dismissTo('/')}
              />
            ) : (
              <Btn
                label="다음 턴"
                icon="next"
                style={{ flex: 1 }}
                onPress={() => commit({ type: 'turn' })}
              />
            )}
          </Row>
        </>
      }
    >
      <View
        style={{
          backgroundColor: '#6545DE',
          borderRadius: 22,
          padding: 20,
          gap: 10,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            position: 'absolute',
            right: -44,
            top: -94,
            width: 220,
            height: 220,
            borderWidth: 35,
            borderRadius: 110,
            borderColor: '#FFFFFF0D',
          }}
        />
        <Row>
          <T size={14} color="#E9E2FF" bold style={{ flex: 1 }}>
            {round(g)}라운드 · {g.turn + 1}턴
          </T>
          <Icon name="check" size={16} color="#CEFF8A" />
          <T color="#CEFF8A" size={13}>
            저장 완료
          </T>
        </Row>
        <Row>
          <View style={{ flex: 1, gap: 10 }}>
            <Row>
              {g.ended && <Icon name="trophy" color="#FFDC69" size={26} />}
              <T size={24} color="white" bold style={{ flex: 1 }}>
                {g.ended ? '게임 결과' : g.players[active].name + ' 차례'}
              </T>
            </Row>
            <T size={14} color="#F2EEFF">
              {g.ended
                ? rankName(g) + ' 기준 순위'
                : '다음 차례 · ' + g.players[next].name}
            </T>
          </View>
          {g.photos[0] && (
            <LatestPhoto key={g.photos[0].id} g={g} photo={g.photos[0]} />
          )}
        </Row>
      </View>
      <Row style={{ gap: 4 }}>
        {[
          g.ended ? '순위' : '플레이어',
          '소유물 ' + g.items.length,
          '기록',
          g.photos.length ? '사진 ' + g.photos.length : '사진',
        ].map((label, i) => (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: i === tab }}
            key={i}
            onPress={() => select(i)}
            style={{
              flex: 1,
              borderColor: i === tab ? c.accent : c.line,
              borderBottomWidth: 2,
              paddingVertical: 10,
              alignItems: 'center',
            }}
          >
            <T bold color={i === tab ? c.accent : c.sub}>
              {label}
            </T>
          </Pressable>
        ))}
      </Row>
      {tab === 0 && !g.ended && !!g.lands?.length && (
        <LandMarket
          g={g}
          choose={() => show({ type: 'visit' })}
          buy={buy}
          build={sites.length ? () => show({ type: 'build' }) : undefined}
          payRent={(plot) => show({ type: 'rent', plot })}
          contribute={() => show({ type: 'fund' })}
        />
      )}
      {tab === 0 &&
        order.map((p) => {
          const player = g.players[p];
          const playing = p === active && !g.ended;
          const owned = g.items.filter((i) => i.owner === p);
          const position = g.lands?.[g.positions[p] ?? -1];
          const rank = g.ended
            ? order.findIndex((i) => score(g, i) === score(g, p)) + 1
            : p + 1;
          return (
            <Card key={p} style={{ borderColor: playing ? c.accent : c.line }}>
              <Row>
                <View
                  style={{
                    width: 34,
                    height: 34,
                    backgroundColor: player.color,
                    borderRadius: 17,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <T bold color="white">
                    {rank}
                  </T>
                </View>
                <View style={{ flex: 1 }}>
                  <T bold size={17}>
                    {player.name}
                  </T>
                  {playing && (
                    <T size={12} bold color={c.accent}>
                      진행 중
                    </T>
                  )}
                  {position && <Hint>위치 · {landLabel(position.name)}</Hint>}
                </View>
                <View style={{ alignItems: 'flex-end', maxWidth: '55%' }}>
                  <Hint>{rankName(g)}</Hint>
                  <T size={21} bold>
                    {fmt(score(g, p))}
                  </T>
                </View>
              </Row>
              <Row style={{ flexWrap: 'wrap', gap: 7 }}>
                {g.resources.map((r, i) => (
                  <View
                    key={i}
                    style={{
                      backgroundColor: c.field,
                      paddingHorizontal: 10,
                      paddingVertical: 7,
                      borderRadius: 10,
                      maxWidth: '100%',
                    }}
                  >
                    <T size={14} color={c.sub}>
                      {resourceLabel(r)}{' '}
                      <T bold size={14}>
                        {fmt(g.balances[p][i])}
                      </T>
                    </T>
                  </View>
                ))}
              </Row>
              <Pressable onPress={() => select(1)}>
                <Row>
                  <Icon name="box" color={c.sub} size={17} />
                  <T size={14} color={c.sub} style={{ flex: 1 }} lines={2}>
                    소유물 {owned.length}개{' '}
                    {owned.map((item, i) => (
                      <Fragment key={item.id}>
                        {i ? ', ' : ' · '}
                        {itemLabel(g, item)}
                      </Fragment>
                    ))}
                  </T>
                  <Icon name="right" color={c.sub} size={16} />
                </Row>
              </Pressable>
              {!g.ended && (
                <Row style={{ gap: 6 }}>
                  <Btn
                    small
                    label="수량 변경"
                    tone="soft"
                    style={{ flex: 1, paddingHorizontal: 4 }}
                    onPress={() => show({ type: 'adjust', p })}
                  />
                  <Btn
                    small
                    label="보내기"
                    tone="plain"
                    style={{ flex: 1, paddingHorizontal: 4 }}
                    onPress={() => show({ type: 'send', p })}
                  />
                  <Btn
                    small
                    label="획득"
                    icon="plus"
                    tone="plain"
                    style={{ flex: 1, paddingHorizontal: 4 }}
                    onPress={() =>
                      show(
                        g.kinds.length
                          ? { type: 'acquire', p }
                          : { type: 'kind' },
                      )
                    }
                  />
                </Row>
              )}
            </Card>
          );
        })}
      {tab === 1 && (
        <>
          {!g.items.length && (
            <Card>
              <T bold>등록한 소유물이 없어요.</T>
              <Hint>
                {g.lands?.length
                  ? '플레이어 탭에서 땅을 선택하고 가격을 눌러 구매하세요.'
                  : '플레이어의 ‘획득’에서 카드나 토지를 등록하세요. 건물은 토지에 연결할 수 있습니다.'}
              </Hint>
            </Card>
          )}
          {g.players.map((p, i) => {
            const items = g.items.filter((it) => it.owner === i);
            if (!items.length) return null;
            return (
              <Card key={i}>
                <Row>
                  <View
                    style={{
                      width: 12,
                      height: 12,
                      backgroundColor: p.color,
                      borderRadius: 6,
                    }}
                  />
                  <T bold size={17} style={{ flex: 1 }}>
                    {p.name} · {items.length}개
                  </T>
                </Row>
                {items
                  .filter((it) => !it.parent)
                  .flatMap((root) => [
                    root,
                    ...items.filter((it) => it.parent === root.id),
                  ])
                  .map((item) => (
                    <View
                      key={item.id}
                      style={{
                        marginLeft: item.parent ? 20 : 0,
                        borderTopWidth: 1,
                        borderColor: c.line,
                        paddingTop: 12,
                        gap: 8,
                      }}
                    >
                      <Row>
                        <View style={{ flex: 1 }}>
                          <T bold>
                            {item.parent ? '↳ ' : ''}
                            {item.kind} · {itemLabel(g, item)}
                          </T>
                          <Hint>
                            {resourceLabel(g.resources[0])} 기준 · 가치{' '}
                            {fmt(item.value)} · 이용료 {fmt(item.fee)}
                          </Hint>
                        </View>
                        {!g.ended && (
                          <Tool
                            icon="edit"
                            label={item.name + ' 수정 또는 매각'}
                            onPress={() => show({ type: 'edit', item })}
                          />
                        )}
                      </Row>
                      {!g.ended && item.fee > 0 && (
                        <Btn
                          small
                          tone="soft"
                          label="이용료 받기"
                          onPress={() => show({ type: 'fee', item })}
                        />
                      )}
                    </View>
                  ))}
              </Card>
            );
          })}
        </>
      )}
      {tab === 3 && <GamePhotos g={g} />}
      {tab < 2 && !g.ended && (
        <Btn
          tone="soft"
          icon="plus"
          label="자원 또는 소유물 종류 추가"
          onPress={() => show({ type: 'add' })}
        />
      )}
      {tab === 2 && (
        <Card>
          {!latest && <Hint>아직 변경 기록이 없어요.</Hint>}
          {g.history
            .slice(-limit)
            .reverse()
            .map(({ action, label, time }, i) => (
              <Row
                key={g.history.length - i}
                style={{ alignItems: 'flex-start', paddingVertical: 4 }}
              >
                <Icon
                  name={
                    action.type === 'turn'
                      ? 'clock'
                      : action.type === 'send' || action.type === 'rent'
                        ? 'send'
                        : 'list'
                  }
                  size={18}
                  color={c.accent}
                />
                <View style={{ flex: 1, gap: 3 }}>
                  <T>{historyLabel(g, action, label)}</T>
                  <Hint>{new Date(time).toLocaleString('ko-KR')}</Hint>
                </View>
              </Row>
            ))}
          {g.history.length > limit && (
            <Btn
              label="이전 기록 더 보기"
              tone="soft"
              onPress={() => more(limit + 30)}
            />
          )}
        </Card>
      )}
      {panel && (
        <Sheet close={() => show()} title={panelTitle ?? ''}>
          {panel.type === 'rename' && <RenameGame g={g} commit={commit} />}
          {panel.type === 'rent' && (
            <ConfirmRent
              g={g}
              plot={panel.plot}
              commit={commit}
              close={() => show()}
            />
          )}
          {panel.type === 'visit' && (
            <LandPicker g={g} commit={commit} close={() => show()} />
          )}
          {panel.type === 'fund' && <FundPayment g={g} commit={commit} />}
          {panel.type === 'build' && (
            <BuildingPicker g={g} sites={sites} buy={buy} />
          )}
          {panel.type === 'buy' && (
            <ConfirmPurchase
              g={g}
              index={panel.index}
              kind={panel.kind}
              commit={commit}
              close={() => show()}
            />
          )}
          {panel.type === 'prices' && (
            <LandPrices
              rules={g}
              save={(index, land) => commit({ type: 'price', index, land })}
            />
          )}
          {panel.type === 'menu' && (
            <>
              {!g.ended && (
                <Btn
                  label="게임 이름 변경"
                  icon="edit"
                  tone="soft"
                  onPress={() => show({ type: 'rename' })}
                />
              )}
              {!!g.notes && (
                <Card>
                  <T bold>규칙 메모</T>
                  <T>{g.notes}</T>
                </Card>
              )}
              <Btn
                label="이 설정으로 새 게임"
                icon="copy"
                tone="soft"
                onPress={() => {
                  show();
                  router.replace({
                    pathname: '/setup',
                    params: { copy: g.id },
                  });
                }}
              />
              {!g.ended && (
                <>
                  {g.kinds.length > 0 && (
                    <Btn
                      label="땅과 가격 설정"
                      icon="edit"
                      tone="soft"
                      onPress={() => show({ type: 'prices' })}
                    />
                  )}
                  <Btn
                    label="자산 추가"
                    icon="plus"
                    tone="soft"
                    onPress={() => show({ type: 'add' })}
                  />
                  <Btn
                    label="게임 종료"
                    tone="danger"
                    icon="trophy"
                    onPress={() => show({ type: 'end' })}
                  />
                </>
              )}
            </>
          )}
          {panel.type === 'end' && (
            <>
              <T>{rankName(g)} 기준으로 순위를 계산하고 게임을 종료할까요?</T>
              <Btn
                label="종료하고 결과 보기"
                onPress={() => commit({ type: 'end' })}
              />
            </>
          )}
          {panel.type === 'undo' && (
            <>
              <Hint>가장 최근 기록을 취소하고 이전 상태로 돌아갑니다.</Hint>
              <T bold>
                {latest && historyLabel(g, latest.action, latest.label)}
              </T>
              <Btn label="이 기록 취소" onPress={() => commit('undo')} />
            </>
          )}
          {(panel.type === 'adjust' || panel.type === 'acquire') && (
            <Adjust
              g={g}
              p={panel.p}
              acquire={panel.type === 'acquire'}
              commit={commit}
            />
          )}
          {panel.type === 'fee' && (
            <Send
              g={g}
              item={panel.item}
              p={panel.item.owner}
              commit={commit}
            />
          )}
          {panel.type === 'send' && <Send g={g} p={panel.p} commit={commit} />}
          {panel.type === 'edit' && (
            <Edit g={g} item={panel.item} commit={commit} />
          )}
          {(panel.type === 'add' || panel.type === 'kind') && (
            <AddType kindOnly={panel.type === 'kind'} commit={commit} />
          )}
          <ErrorText message={error} />
        </Sheet>
      )}
    </Screen>
  );
}
