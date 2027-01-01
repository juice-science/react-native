import { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import {
  launchImageLibraryAsync,
  type ImagePickerAsset,
} from 'expo-image-picker';
import type { Game, GamePhoto } from '@/game/model';
import { photoFiles } from '@/game/photo-files';
import { useLibrary } from '@/game/store';
import {
  Btn,
  Card,
  ErrorText,
  Hint,
  Row,
  Sheet,
  T,
  Tool,
  useColors,
} from './ui';

function release(uri?: string) {
  if (uri?.startsWith('blob:')) URL.revokeObjectURL(uri);
}

export function CoverPicker({
  asset,
  change,
  disabled,
}: {
  asset?: ImagePickerAsset;
  change: (asset?: ImagePickerAsset) => void;
  disabled: boolean;
}) {
  const [error, report] = useState('');
  useEffect(() => () => release(asset?.uri), [asset]);
  async function pick() {
    report('');
    try {
      const result = await launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.9,
      });
      if (!result.canceled) change(result.assets[0]);
    } catch {
      report(
        '기본 사진을 열지 못했습니다. 사진 형식과 접근 권한을 확인해 주세요.',
      );
    }
  }
  return (
    <>
      <Row>
        {asset && (
          <Image
            source={{ uri: asset.uri }}
            contentFit="cover"
            cachePolicy="none"
            accessibilityLabel="기본 사진 미리보기"
            style={{ width: 68, height: 56, borderRadius: 12 }}
          />
        )}
        <Btn
          small
          icon="photo"
          tone="soft"
          disabled={disabled}
          style={{ flex: 1 }}
          label={asset ? '기본 사진 변경' : '기본 사진 추가'}
          onPress={pick}
        />
        {asset && !disabled && (
          <Tool
            label="기본 사진 제거"
            icon="close"
            onPress={() => {
              report('');
              change();
            }}
          />
        )}
      </Row>
      {asset && (
        <Hint>
          홈에 표시되며 게임 상단에는 진행 사진을 추가하기 전까지 보여요.
        </Hint>
      )}
      <ErrorText message={error} />
    </>
  );
}

export function GameCover({ g }: { g: Game }) {
  const cover = g.photos.find((p) => p.cover);
  return cover ? (
    <View style={{ width: 68 }}>
      <Photo key={cover.id} id={cover.id} />
    </View>
  ) : null;
}

function Photo({ id, large = false }: { id: string; large?: boolean }) {
  const [uri, setUri] = useState<string>();
  const [failed, setFailed] = useState(false);
  const { height } = useWindowDimensions();
  const c = useColors();
  useEffect(() => {
    let active = true;
    let opened: string | undefined;
    photoFiles
      .open(id)
      .then((src) => {
        if (!active) return release(src);
        opened = src;
        setUri(src);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
      release(opened);
    };
  }, [id]);
  return (
    <View
      style={{
        ...(large ? { height: height * 0.56 } : { aspectRatio: 4 / 3 }),
        width: '100%',
        backgroundColor: c.tint,
        overflow: 'hidden',
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      {failed ? (
        <Hint>사진을 열 수 없어요.</Hint>
      ) : uri ? (
        <Image
          source={{ uri }}
          contentFit={large ? 'contain' : 'cover'}
          cachePolicy="none"
          style={{ width: '100%', height: '100%' }}
          onError={() => setFailed(true)}
        />
      ) : (
        <Hint>불러오는 중…</Hint>
      )}
    </View>
  );
}

type PhotoProps = { g: Game; photo: GamePhoto };

function photoLabel(g: Game, p: GamePhoto) {
  if (p.cover) return '기본 사진';
  return `${Math.floor(p.turn / g.players.length) + 1}라운드 · ${p.turn + 1}턴`;
}

function PhotoDetails({ g, photo }: PhotoProps) {
  return (
    <>
      <Photo key={photo.id} id={photo.id} large />
      <Hint>
        {!photo.cover &&
          g.players[photo.turn % g.players.length].name + ' 차례 · '}
        {new Date(photo.time).toLocaleString('ko-KR')}
      </Hint>
    </>
  );
}

export function LatestPhoto({ g, photo }: PhotoProps) {
  const [open, show] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          photo.cover ? '기본 사진 크게 보기' : '최근 게임 사진 크게 보기'
        }
        onPress={() => show(true)}
        style={({ pressed }) => ({
          width: 86,
          maxWidth: '34%',
          borderRadius: 16,
          borderWidth: 2,
          borderColor: '#FFFFFF88',
          opacity: pressed ? 0.75 : 1,
        })}
      >
        <Photo id={photo.id} />
      </Pressable>
      {open && (
        <Sheet title={photoLabel(g, photo)} close={() => show(false)}>
          <PhotoDetails g={g} photo={photo} />
        </Sheet>
      )}
    </>
  );
}

export function GamePhotos({ g }: { g: Game }) {
  const add = useLibrary((s) => s.addPhotos);
  const remove = useLibrary((s) => s.removePhoto);
  const [selected, select] = useState<GamePhoto>();
  const [confirm, ask] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, report] = useState('');
  const [limit, more] = useState(8);
  const c = useColors();

  async function pick() {
    report('');
    try {
      const result = await launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        orderedSelection: true,
        quality: 0.9,
      });
      if (result.canceled) return;
      setBusy(true);
      try {
        await add(g.id, result.assets);
      } catch (e) {
        report((e as Error).message);
      } finally {
        result.assets.forEach((asset) => release(asset.uri));
      }
    } catch {
      report(
        '사진을 불러오지 못했습니다. 사진 형식과 접근 권한을 확인해 주세요.',
      );
    } finally {
      setBusy(false);
    }
  }
  function close() {
    select(undefined);
    ask(false);
  }
  async function discard() {
    if (!selected) return;
    close();
    report('');
    try {
      await remove(g.id, selected.id);
    } catch (e) {
      report((e as Error).message);
    }
  }
  return (
    <>
      <Card>
        <Row>
          <T bold size={18} style={{ flex: 1 }}>
            게임 사진
          </T>
          <Btn
            icon="photo"
            small
            disabled={busy}
            onPress={pick}
            label={busy ? '저장 중…' : '사진 추가'}
          />
        </Row>
        <Hint>
          보드와 말의 위치를 사진으로 남겨 보세요. 선택한 사진은 현재 턴과 함께
          이 기기에 저장됩니다.
        </Hint>
        <ErrorText message={error} />
      </Card>
      <Row
        style={{
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          rowGap: 16,
        }}
      >
        {g.photos.slice(0, limit).map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            accessibilityLabel={photoLabel(g, p) + ' 사진 크게 보기'}
            onPress={() => select(p)}
            style={{ width: '48%', gap: 5 }}
          >
            <Photo id={p.id} />
            <T bold size={14}>
              {photoLabel(g, p)}
            </T>
            <T size={12} color={c.sub}>
              {new Date(p.time).toLocaleString('ko-KR')}
            </T>
          </Pressable>
        ))}
      </Row>
      {g.photos.length > limit && (
        <Btn
          label="이전 사진 더 보기"
          tone="soft"
          onPress={() => more(limit + 8)}
        />
      )}
      {selected && (
        <Sheet title={photoLabel(g, selected)} close={close}>
          <PhotoDetails g={g} photo={selected} />
          {confirm ? (
            <>
              <T>이 게임에서 사진을 삭제할까요? 원본 사진은 유지됩니다.</T>
              <Row>
                <Btn
                  label="취소"
                  tone="plain"
                  style={{ flex: 1 }}
                  onPress={() => ask(false)}
                />
                <Btn
                  label="삭제하기"
                  tone="danger"
                  style={{ flex: 1 }}
                  onPress={discard}
                />
              </Row>
            </>
          ) : (
            <Btn
              label="사진 삭제"
              icon="bin"
              tone="danger"
              onPress={() => ask(true)}
            />
          )}
        </Sheet>
      )}
    </>
  );
}
