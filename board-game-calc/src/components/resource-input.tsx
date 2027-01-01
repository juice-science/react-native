import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Btn, Field, Row, T, useColors } from './ui';

const choices = [
  '💰',
  '🪙',
  '💵',
  '💎',
  '⭐',
  '🏆',
  '❤️',
  '⚡',
  '🪵',
  '🧱',
  '🪨',
  '🌾',
  '🐑',
  '🍎',
  '💧',
  '🔥',
  '🔴',
  '🟠',
  '🟡',
  '🟢',
  '🔵',
  '🟣',
  '⚫',
  '⚪',
];

export function ResourceInput({
  name,
  emoji,
  onName,
  onEmoji,
  children,
}: {
  name: string;
  emoji?: string;
  onName: (name: string) => void;
  onEmoji: (emoji?: string) => void;
  children?: ReactNode;
}) {
  const c = useColors();
  const [open, show] = useState(false);
  const [custom, type] = useState('');
  function choose(value?: string) {
    onEmoji(value);
    show(false);
  }
  return (
    <View style={{ gap: 8 }}>
      <Row style={{ gap: 6 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={(name || '새 자원') + ' 이모지 선택'}
          accessibilityState={{ expanded: open }}
          onPress={() => {
            type('');
            show(!open);
          }}
          style={{
            width: 40,
            height: 46,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: open ? c.tint : c.field,
            borderWidth: 1,
            borderColor: open ? c.accent : c.line,
          }}
        >
          <T size={21} lines={1} color={emoji ? c.text : c.sub}>
            {emoji || '☺'}
          </T>
        </Pressable>
        <Field
          placeholder={children ? '이름' : '예시 · 보석, 현금'}
          accessibilityLabel="자원 이름"
          value={name}
          maxLength={16}
          style={{ flex: 1, minWidth: 0, paddingHorizontal: 7 }}
          onChangeText={onName}
        />
        {children}
      </Row>
      {open && (
        <View
          style={{
            backgroundColor: c.field,
            padding: 10,
            gap: 10,
            borderRadius: 14,
          }}
        >
          <Row style={{ flexWrap: 'wrap', gap: 4 }}>
            {choices.map((icon) => (
              <Pressable
                key={icon}
                accessibilityRole="button"
                accessibilityLabel={icon}
                accessibilityState={{ selected: emoji === icon }}
                onPress={() => choose(icon)}
                style={{
                  width: 40,
                  height: 40,
                  justifyContent: 'center',
                  alignItems: 'center',
                  borderRadius: 10,
                  backgroundColor: emoji === icon ? c.tint : c.card,
                }}
              >
                <T size={21}>{icon}</T>
              </Pressable>
            ))}
          </Row>
          <Row style={{ gap: 6 }}>
            <Field
              style={{ flex: 1, minWidth: 0 }}
              accessibilityLabel="이모지 직접 입력"
              placeholder="직접 입력"
              value={custom}
              maxLength={24}
              autoCorrect={false}
              onChangeText={(s) => type(s.trim())}
              onSubmitEditing={() => {
                if (custom) choose(custom);
              }}
            />
            <Btn
              small
              label="적용"
              disabled={!custom}
              onPress={() => choose(custom)}
            />
            <Btn small label="없음" tone="plain" onPress={() => choose()} />
          </Row>
        </View>
      )}
    </View>
  );
}
