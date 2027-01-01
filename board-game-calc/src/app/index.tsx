import { useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useLibrary } from '@/game/store';
import {
  applyAction,
  current,
  fmt,
  presets,
  rankName,
  round,
  score,
  type Game,
} from '@/game/model';
import { RenameGame } from '@/components/transactions';
import { BoardArt, Icon, Logo } from '@/components/art';
import { GameCatalog } from '@/components/game-catalog';
import { GameCover } from '@/components/game-photos';
import { GameFolders, type FolderId } from '@/components/game-folders';
import {
  Btn,
  Card,
  ErrorText,
  Hint,
  Row,
  Screen,
  Sheet,
  T,
  Tool,
  useColors,
} from '@/components/ui';

const start = () => router.push('/setup');
const open = (id: string) => router.push({ pathname: '/play', params: { id } });
export default function Home() {
  const { games, templates, ready, remove, error, load, save } = useLibrary();
  const [page, setPage] = useState<FolderId>('active');
  const [selected, select] = useState<Game>();
  const target = games.find((g) => g.id === selected?.id) ?? selected;
  const [mode, setMode] = useState<'menu' | 'rename' | 'delete'>('menu');
  const [problem, report] = useState('');
  const c = useColors();
  const wide = useWindowDimensions().width >= 520;
  const active = games.filter((g) => !g.ended);
  const ended = games.filter((g) => g.ended);
  const list = page === 'active' ? active : ended;
  function close() {
    select(undefined);
    setMode('menu');
    report('');
  }
  return (
    <Screen
      scrollable={!ready}
      header={
        <Row style={{ paddingVertical: 6 }}>
          <Logo />
          <T size={23} bold style={{ flex: 1, letterSpacing: -1 }}>
            보드노트
          </T>
          {(games.length > 0 || page !== 'active') && (
            <Btn
              small
              tone="soft"
              icon="plus"
              label="새 게임"
              onPress={() => start()}
            />
          )}
        </Row>
      }
    >
      {!ready ? (
        <Hint>게임을 불러오는 중…</Hint>
      ) : (
        <GameFolders
          page={page}
          change={setPage}
          counts={{
            active: active.length,
            ended: ended.length,
            catalog: presets.length + templates.length,
          }}
        >
          {error && (
            <Card>
              <ErrorText message={error} />
              <Btn label="다시 읽기" onPress={load} />
            </Card>
          )}
          {page === 'catalog' ? (
            <GameCatalog home />
          ) : list.length === 0 && page === 'active' ? (
            <View
              style={{
                borderRadius: 26,
                overflow: 'hidden',
                backgroundColor: '#6847E6',
                padding: wide ? 32 : 22,
                minHeight: 224,
                justifyContent: 'center',
                gap: 18,
              }}
            >
              <View
                style={{
                  position: 'absolute',
                  height: '100%',
                  width: wide ? '46%' : '48%',
                  right: wide ? 14 : 0,
                  bottom: wide ? 0 : -6,
                }}
              >
                <BoardArt />
              </View>
              <T
                size={wide ? 31 : 24}
                bold
                color="white"
                style={{ letterSpacing: -1.1 }}
              >
                {'한 판의 기록을\n한눈에'}
              </T>
              <T size={13} color="#F1EAFF">
                {'자산부터 턴까지\n함께 기록해 보세요.'}
              </T>
              <Btn
                label="새 게임 만들기"
                tone="lime"
                icon="plus"
                onPress={() => start()}
                style={{ alignSelf: 'flex-start' }}
              />
            </View>
          ) : list.length === 0 ? (
            <Card
              style={{ alignItems: 'center', paddingVertical: 40, gap: 10 }}
            >
              <View
                style={{
                  padding: 16,
                  borderRadius: 24,
                  backgroundColor: '#FFEDD6',
                }}
              >
                <Icon name="trophy" size={34} color="#AC551B" />
              </View>
              <T size={18} bold>
                아직 종료된 게임이 없어요.
              </T>
              <Hint>게임을 종료하면 이곳에서 결과를 볼 수 있어요.</Hint>
            </Card>
          ) : (
            list.map((game) => (
              <Card key={game.id} style={{ gap: 10 }}>
                <Row>
                  <Pressable
                    onPress={() => open(game.id)}
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <GameCover g={game} />
                    <T bold size={20} style={{ flex: 1 }}>
                      {game.title}
                    </T>
                  </Pressable>
                  <Tool
                    icon="more"
                    label={game.title + ' 관리'}
                    onPress={() => select(game)}
                  />
                </Row>
                <Pressable onPress={() => open(game.id)} style={{ gap: 12 }}>
                  <Hint>
                    {new Date(game.updated).toLocaleString('ko-KR')} ·{' '}
                    {game.players.length}명 · {round(game)}라운드 ·{' '}
                    {rankName(game)} 기준
                    {game.photos.length > 0 &&
                      ' · 사진 ' + game.photos.length + '장'}
                  </Hint>
                  <Row style={{ flexWrap: 'wrap' }}>
                    {game.players.map((p, i) => (
                      <Row key={i} style={{ gap: 6 }}>
                        <View
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: 5,
                            backgroundColor: p.color,
                          }}
                        />
                        <T size={13}>
                          {p.name} {fmt(score(game, i))}
                        </T>
                      </Row>
                    ))}
                  </Row>
                </Pressable>
                <Btn
                  tone={game.ended ? 'soft' : 'main'}
                  label={
                    game.ended
                      ? rankName(game) + ' 결과 보기'
                      : game.players[current(game)].name + ' 차례 · 이어하기'
                  }
                  icon={game.ended ? 'trophy' : 'next'}
                  onPress={() => open(game.id)}
                />
              </Card>
            ))
          )}
          <Row style={{ justifyContent: 'center', flexWrap: 'wrap', gap: 5 }}>
            <Icon name="check" size={16} color={c.green} />
            <Hint>모든 변경 사항은 이 기기에 자동 저장됩니다.</Hint>
          </Row>
        </GameFolders>
      )}
      {target && (
        <Sheet
          title={mode === 'rename' ? '게임 이름 변경' : target.title}
          close={close}
        >
          {mode === 'rename' && (
            <RenameGame
              g={target}
              commit={(action) => {
                try {
                  save(applyAction(target, action));
                  close();
                } catch (e) {
                  report((e as Error).message);
                }
              }}
            />
          )}
          {mode === 'delete' && (
            <>
              <T>
                이 게임의 자산, 거래 기록과 저장한 사진을 모두 삭제할까요?
                삭제한 기록은 복구할 수 없습니다.
              </T>
              <Btn
                label="영구 삭제"
                tone="danger"
                onPress={async () => {
                  try {
                    await remove(target.id);
                    close();
                  } catch (e) {
                    report((e as Error).message);
                  }
                }}
              />
              <Btn label="취소" tone="plain" onPress={close} />
            </>
          )}
          {mode === 'menu' && (
            <>
              {!target.ended && (
                <Btn
                  label="게임 이름 변경"
                  tone="soft"
                  icon="edit"
                  onPress={() => setMode('rename')}
                />
              )}
              <Btn
                label="이 설정으로 새 게임"
                icon="copy"
                onPress={() => {
                  close();
                  router.push({
                    pathname: '/setup',
                    params: { copy: target.id },
                  });
                }}
              />
              <Btn
                label="게임 삭제"
                tone="danger"
                icon="bin"
                onPress={() => setMode('delete')}
              />
            </>
          )}
          <ErrorText message={problem} />
        </Sheet>
      )}
    </Screen>
  );
}
