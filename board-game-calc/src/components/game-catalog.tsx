import { useState } from 'react';
import { Platform, Pressable, Share, View } from 'react-native';
import { router } from 'expo-router';
import { presets, rankName, resourceLabel } from '@/game/model';
import { useLibrary } from '@/game/store';
import {
  codeLimit,
  readCode,
  shareCode,
  type SavedTemplate,
  type Template,
} from '@/game/templates';
import { Icon, type SymbolName } from './art';
import {
  Btn,
  Card,
  ErrorText,
  Field,
  Hint,
  Row,
  Sheet,
  T,
  Tool,
  useColors,
} from './ui';

function Choice({
  title,
  hint,
  icon,
  onPress,
  manage,
}: {
  title: string;
  hint: string;
  icon: SymbolName;
  onPress: () => void;
  manage?: () => void;
}) {
  const c = useColors();
  const [bg, fg] = (
    {
      home: ['#FFE9D8', '#B55822'],
      gem: ['#D6F6EC', '#148368'],
      box: ['#DDEEFF', '#236AB5'],
      trophy: ['#FFF2CB', '#A9650A'],
    } as Partial<Record<SymbolName, string[]>>
  )[icon] ?? [c.tint, c.accent];
  return (
    <Card
      style={{
        padding: 14,
        borderRadius: 18,
        borderColor: icon === 'edit' ? c.accent : c.line,
      }}
    >
      <Row>
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.7 : 1 })}
        >
          <Row style={{ gap: 14 }}>
            <View
              style={{
                backgroundColor: bg,
                width: 46,
                height: 46,
                borderRadius: 15,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name={icon} color={fg} size={24} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <T bold size={16}>
                {title}
              </T>
              <Hint>{hint}</Hint>
            </View>
            {!manage && <Icon name="right" color={c.sub} />}
          </Row>
        </Pressable>
        {manage && (
          <Tool label={title + ' 룰 관리'} icon="more" onPress={manage} />
        )}
      </Row>
    </Card>
  );
}

function summary(t: Template) {
  return (
    t.playerCount +
    '명 · 자원 ' +
    t.rules.resources.length +
    '종 · ' +
    rankName(t.rules) +
    ' 기준'
  );
}

export function GameCatalog({ home = false }: { home?: boolean }) {
  const templates = useLibrary((s) => s.templates);
  const [panel, show] = useState<'import' | SavedTemplate>();
  function open(params: { preset: number } | { template: string }) {
    const path = { pathname: '/setup' as const, params };
    if (home) router.push(path);
    else router.replace(path);
  }
  return (
    <>
      <View style={{ gap: 10 }}>
        <Row>
          <T size={19} bold style={{ flex: 1 }}>
            {home ? '기본 게임' : '보드게임 목록'}
          </T>
          <Btn
            small
            label="룰 가져오기"
            icon="copy"
            tone="soft"
            onPress={() => show('import')}
          />
        </Row>
        {presets.map((p, i) => (
          <Choice
            key={p.title}
            title={p.title}
            hint={p.hint}
            icon={p.icon}
            onPress={() => open({ preset: i })}
          />
        ))}
        <Hint>
          게임별 설정은 기록용 예시입니다. 실제 게임판에 맞춰 바꿀 수 있어요.
        </Hint>
      </View>
      {templates.length > 0 && (
        <View style={{ gap: 10 }}>
          <T size={19} bold>
            내가 저장한 룰 · {templates.length}
          </T>
          {templates.map((t) => (
            <Choice
              key={t.id}
              title={t.title}
              hint={summary(t)}
              icon="list"
              onPress={() => open({ template: t.id })}
              manage={() => show(t)}
            />
          ))}
        </View>
      )}
      {panel === 'import' && (
        <ImportRules
          close={() => show(undefined)}
          open={(id) => {
            show(undefined);
            open({ template: id });
          }}
        />
      )}
      {panel && panel !== 'import' && (
        <ManageRules template={panel} close={() => show(undefined)} />
      )}
    </>
  );
}

function ImportRules({
  close,
  open,
}: {
  close: () => void;
  open: (id: string) => void;
}) {
  const save = useLibrary((s) => s.saveTemplate);
  const [code, change] = useState('');
  const [preview, setPreview] = useState<Template>();
  const [error, report] = useState('');
  return (
    <Sheet title="룰 가져오기" close={close}>
      {preview ? (
        <>
          <T bold size={18}>
            {preview.title}
          </T>
          <Hint>{summary(preview)}</Hint>
          <T>
            {preview.rules.resources
              .map((r) => resourceLabel(r) + ' ' + r.initial)
              .join(' · ')}
          </T>
          {preview.rules.kinds.length > 0 && (
            <Hint>소유물 · {preview.rules.kinds.join(', ')}</Hint>
          )}
          {!!preview.rules.lands?.length && (
            <Hint>
              가격표 · {preview.rules.lands.filter((l) => !l.special).length}곳
            </Hint>
          )}
          {!!preview.rules.notes && <T>{preview.rules.notes}</T>}
          <Btn
            label="새 룰로 저장하고 열기"
            onPress={() => {
              try {
                open(save(preview).id);
              } catch (e) {
                report((e as Error).message);
              }
            }}
          />
          <Btn
            label="다시 입력"
            tone="plain"
            onPress={() => {
              setPreview(undefined);
              report('');
            }}
          />
        </>
      ) : (
        <>
          <Hint>다른 사람이 보낸 보드노트 공유 코드를 붙여넣으세요.</Hint>
          <Field
            multiline
            maxLength={codeLimit + 1}
            autoCapitalize="none"
            autoCorrect={false}
            style={{ height: 130, textAlignVertical: 'top' }}
            placeholder="BOARDNOTE-1:…"
            accessibilityLabel="공유 코드"
            value={code}
            onChangeText={change}
          />
          <Btn
            label="룰 미리보기"
            disabled={!code.trim()}
            onPress={() => {
              try {
                setPreview(readCode(code));
                report('');
              } catch (e) {
                report((e as Error).message);
              }
            }}
          />
        </>
      )}
      <ErrorText message={error} />
    </Sheet>
  );
}

function ManageRules({
  template,
  close,
}: {
  template: SavedTemplate;
  close: () => void;
}) {
  const remove = useLibrary((s) => s.removeTemplate);
  const [deleting, setDeleting] = useState(false);
  const [error, report] = useState('');
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  async function share() {
    report('');
    setCopied(false);
    try {
      const message = shareCode(template);
      setCode(message);
      if (Platform.OS === 'web') {
        if (!navigator.clipboard) return;
        await navigator.clipboard.writeText(message);
        setCopied(true);
      } else await Share.share({ message });
    } catch (e) {
      report(
        e instanceof Error && e.name === 'Error'
          ? e.message
          : '자동 공유가 어려워요. 아래 코드를 직접 복사하세요.',
      );
    }
  }
  return (
    <Sheet title={template.title} close={close}>
      {deleting ? (
        <>
          <T>이 룰을 목록에서 삭제할까요? 이미 시작한 게임은 유지됩니다.</T>
          <Btn
            label="룰 삭제"
            tone="danger"
            onPress={() => {
              try {
                remove(template.id);
                close();
              } catch (e) {
                report((e as Error).message);
              }
            }}
          />
          <Btn label="취소" tone="plain" onPress={close} />
        </>
      ) : (
        <>
          <Hint>{summary(template)}</Hint>
          <T>
            룰 이름과 메모, 인원수, 자산과 순위 설정을 공유합니다. 플레이어
            이름과 진행 기록은 포함되지 않습니다.
          </T>
          <Btn
            label={Platform.OS === 'web' ? '공유 코드 복사' : '룰 공유하기'}
            icon="send"
            onPress={share}
          />
          {code ? (
            <>
              <Hint>
                {copied
                  ? '코드를 복사했어요. '
                  : '아래 코드를 직접 복사할 수도 있어요. '}
                받는 사람은 새 게임에서 ‘룰 가져오기’를 선택하세요.
              </Hint>
              <Field
                readOnly
                multiline
                selectTextOnFocus
                value={code}
                maxLength={codeLimit}
                accessibilityLabel="룰 공유 코드"
                style={{ height: 110, textAlignVertical: 'top' }}
              />
            </>
          ) : (
            <Btn
              label="룰 삭제"
              tone="danger"
              icon="bin"
              onPress={() => setDeleting(true)}
            />
          )}
        </>
      )}
      <ErrorText message={error} />
    </Sheet>
  );
}
