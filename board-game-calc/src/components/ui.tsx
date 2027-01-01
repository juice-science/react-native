import { useState, type ReactNode } from 'react';
import {
  Modal,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useColorScheme,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Icon, type SymbolName } from './art';
import { fmt } from '@/game/model';

export function useColors() {
  return useColorScheme() === 'dark'
    ? {
        bg: '#171721',
        card: '#222331',
        text: '#F5F4FF',
        sub: '#B6B6CC',
        line: '#38394A',
        accent: '#B9A6FF',
        tint: '#383057',
        red: '#FF918A',
        field: '#191A26',
        green: '#68D6B2',
      }
    : {
        bg: '#F6F6FB',
        card: '#FFFFFF',
        text: '#22223A',
        sub: '#696B82',
        line: '#E5E5EF',
        accent: '#6546E1',
        tint: '#EFEBFF',
        red: '#C33C46',
        field: '#F8F8FC',
        green: '#148065',
      };
}
type Container = { children?: ReactNode; style?: ViewStyle };
export function Row({ children, style }: Container) {
  return (
    <View
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}
    >
      {children}
    </View>
  );
}
export function Card({ children, style }: Container) {
  const c = useColors();
  return (
    <View
      style={[
        {
          padding: 18,
          borderRadius: 20,
          backgroundColor: c.card,
          borderWidth: 1,
          borderColor: c.line,
          gap: 14,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function T({
  children,
  size = 15,
  bold = false,
  color,
  style,
  lines,
}: {
  children: ReactNode;
  size?: number;
  bold?: boolean;
  color?: string;
  style?: TextStyle;
  lines?: number;
}) {
  const c = useColors();
  return (
    <Text
      numberOfLines={lines}
      style={[
        {
          color: color ?? c.text,
          fontWeight: bold ? '700' : '500',
          fontSize: size,
          lineHeight: Math.ceil(size * 1.4),
          letterSpacing: -0.35,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Hint({ children }: { children: ReactNode }) {
  const c = useColors();
  return (
    <T color={c.sub} size={13}>
      {children}
    </T>
  );
}
export function ErrorText({ message }: { message: string }) {
  const c = useColors();
  return message ? (
    <T color={c.red} size={14}>
      {message}
    </T>
  ) : null;
}
export function Btn({
  label,
  onPress,
  icon,
  tone = 'main',
  small,
  style,
  disabled,
}: {
  label: string;
  onPress: () => void;
  icon?: SymbolName;
  tone?: 'main' | 'soft' | 'plain' | 'danger' | 'white' | 'lime';
  small?: boolean;
  style?: ViewStyle;
  disabled?: boolean;
}) {
  const c = useColors();
  const bg = {
    main: '#6949EA',
    soft: c.tint,
    plain: c.field,
    danger: c.red + '1A',
    white: 'white',
    lime: '#D0FF82',
  }[tone];
  const fg = {
    main: 'white',
    soft: c.accent,
    plain: c.text,
    danger: c.red,
    white: '#5031C1',
    lime: '#273613',
  }[tone];
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          borderRadius: small ? 12 : 15,
          paddingHorizontal: small ? 11 : 16,
          minHeight: small ? 40 : 52,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 6,
          opacity: disabled ? 0.45 : pressed ? 0.72 : 1,
        },
        style,
      ]}
    >
      {icon && <Icon name={icon} color={fg} size={small ? 17 : 21} />}
      <T bold size={small ? 14 : 16} color={fg} style={{ flexShrink: 1 }}>
        {label}
      </T>
    </Pressable>
  );
}
export function Tool({
  icon,
  label,
  onPress,
  color,
}: {
  icon: SymbolName;
  label: string;
  onPress: () => void;
  color?: string;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        height: 40,
        width: 40,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 13,
        backgroundColor: pressed ? c.line : c.card,
      })}
    >
      <Icon name={icon} color={color ?? c.text} />
    </Pressable>
  );
}
export function Chips({
  options,
  selected,
  onChange,
}: {
  options: ReactNode[];
  selected: number;
  onChange: (n: number) => void;
}) {
  const c = useColors();
  return (
    <Row style={{ flexWrap: 'wrap', gap: 7 }}>
      {options.map((name, i) => (
        <Pressable
          key={i}
          accessibilityRole="button"
          accessibilityState={{ selected: i === selected }}
          onPress={() => onChange(i)}
          style={{
            maxWidth: '100%',
            paddingHorizontal: 13,
            paddingVertical: 10,
            borderRadius: 13,
            backgroundColor: i === selected ? c.tint : c.field,
            borderWidth: 1,
            borderColor: i === selected ? c.accent : c.line,
          }}
        >
          <T size={14} bold color={i === selected ? c.accent : c.sub}>
            {name}
          </T>
        </Pressable>
      ))}
    </Row>
  );
}
export function Field({ style, ...props }: TextInputProps) {
  const c = useColors();
  return (
    <TextInput
      maxLength={40}
      placeholderTextColor={c.sub}
      selectionColor={c.accent}
      {...props}
      style={[
        {
          color: c.text,
          fontSize: 16,
          backgroundColor: c.field,
          paddingHorizontal: 13,
          paddingVertical: 10,
          borderRadius: 12,
          borderColor: c.line,
          borderWidth: 1,
          minHeight: 46,
        },
        style,
      ]}
    />
  );
}
export function Amount({
  value,
  change,
  label,
  style,
}: {
  value: number;
  change: (n: number) => void;
  label: string;
  style?: TextStyle;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <Field
      accessibilityLabel={label}
      keyboardType="number-pad"
      inputMode="numeric"
      placeholder="0"
      value={value === 0 ? '' : focused ? String(value) : fmt(value)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      maxLength={21}
      onChangeText={(s) => {
        const digits = s.replace(/,/g, '').trim();
        if (!/^\d*$/.test(digits)) return;
        const n = Number(digits);
        if (Number.isSafeInteger(n)) change(n);
      }}
      style={[{ textAlign: 'right', fontVariant: ['tabular-nums'] }, style]}
    />
  );
}
export function Header({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <Row>
      <Tool label="홈으로" icon="back" onPress={() => router.dismissTo('/')} />
      <T bold size={20} lines={1} style={{ flex: 1 }}>
        {title}
      </T>
      {right}
    </Row>
  );
}
export function Screen({
  children,
  header,
  footer,
  scrollable = true,
}: Container & {
  header?: ReactNode;
  footer?: ReactNode;
  scrollable?: boolean;
}) {
  const c = useColors();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' }}
      >
        {header && (
          <View style={{ paddingHorizontal: 18, paddingVertical: 12 }}>
            {header}
          </View>
        )}
        {scrollable ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: 18,
              paddingBottom: 32,
              gap: 16,
              paddingTop: 6,
            }}
          >
            {children}
          </ScrollView>
        ) : (
          children
        )}
        {footer && (
          <View
            style={{
              padding: 14,
              borderTopWidth: 1,
              borderColor: c.line,
              backgroundColor: c.card,
              gap: 10,
            }}
          >
            {footer}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function Sheet({
  title,
  close,
  children,
}: {
  title: ReactNode;
  close: () => void;
  children: ReactNode;
}) {
  const c = useColors();
  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{
          flex: 1,
          justifyContent: 'flex-end',
          alignItems: 'center',
          backgroundColor: '#0E0E2966',
        }}
      >
        <Pressable
          accessibilityLabel="닫기"
          style={{ position: 'absolute', inset: 0 }}
          onPress={close}
        />
        <SafeAreaView
          edges={['bottom']}
          style={{
            backgroundColor: c.card,
            maxHeight: '93%',
            width: '100%',
            maxWidth: 620,
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
          }}
        >
          <Row
            style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 8 }}
          >
            <T bold size={20} style={{ flex: 1 }}>
              {title}
            </T>
            <Tool icon="close" label="닫기" onPress={close} />
          </Row>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              padding: 20,
              paddingTop: 8,
              gap: 14,
              paddingBottom: 30,
            }}
          >
            {children}
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
export function Message({ text }: { text: string }) {
  return (
    <Screen header={<Header title="보드노트" />}>
      <T>{text}</T>
    </Screen>
  );
}
