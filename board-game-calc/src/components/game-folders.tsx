import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  View,
  useColorScheme,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Icon } from './art';
import { Row, T } from './ui';

const folders = [
  {
    id: 'active',
    title: '이어하기',
    icon: 'clock',
    color: '#6949E5',
    light: '#EAE5FF',
    dark: '#322B50',
    ink: '#5435B8',
  },
  {
    id: 'ended',
    title: '종료된 게임',
    icon: 'trophy',
    color: '#AC551B',
    light: '#FFEBD6',
    dark: '#432F26',
    ink: '#984611',
  },
  {
    id: 'catalog',
    title: '보드게임 목록',
    icon: 'box',
    color: '#087668',
    light: '#D9F3EC',
    dark: '#1B3B39',
    ink: '#08695D',
  },
] as const;

export type FolderId = (typeof folders)[number]['id'];

export function GameFolders({
  page,
  change,
  counts,
  children,
}: {
  page: FolderId;
  change: (page: FolderId) => void;
  counts: Record<FolderId, number>;
  children: ReactNode;
}) {
  const dark = useColorScheme() === 'dark';
  const { width } = useWindowDimensions();
  const current = folders.find((folder) => folder.id === page)!;
  return (
    <View style={{ flex: 1, marginHorizontal: 12, marginBottom: 12 }}>
      <View
        accessibilityRole="tablist"
        style={{ flexDirection: 'row', gap: 3 }}
      >
        {folders.map((folder) => {
          const selected = page === folder.id;
          const ink = selected ? '#FFFFFF' : dark ? folder.light : folder.ink;
          const fill = selected
            ? folder.color
            : dark
              ? folder.dark
              : folder.light;
          return (
            <Pressable
              key={folder.id}
              accessibilityRole="tab"
              accessibilityLabel={folder.title}
              accessibilityValue={{ text: counts[folder.id] + '개' }}
              accessibilityState={{ selected }}
              onPress={() => change(folder.id)}
              style={({ pressed }) => ({
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: selected ? 0 : 7,
                minHeight: selected ? 68 : 61,
                paddingVertical: 8,
                paddingRight: 6,
                gap: 3,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <View
                pointerEvents="none"
                style={{ position: 'absolute', inset: 0 }}
              >
                <Svg
                  width="100%"
                  height="100%"
                  viewBox="0 0 120 68"
                  preserveAspectRatio="none"
                >
                  <Path
                    fill={fill}
                    d="M0 68V16Q0 0 16 0H93Q104 0 107 13L120 68Z"
                  />
                </Svg>
              </View>
              <Row style={{ gap: 5 }}>
                <Icon name={folder.icon} size={17} color={ink} />
                <T bold size={13} color={ink}>
                  {counts[folder.id]}
                </T>
              </Row>
              <T
                bold
                size={width < 380 ? 13 : 15}
                color={ink}
                style={{ textAlign: 'center', letterSpacing: -0.5 }}
              >
                {folder.title}
              </T>
            </Pressable>
          );
        })}
      </View>
      <View
        style={{
          backgroundColor: current.color,
          height: 8,
          borderTopRightRadius: 8,
        }}
      />
      <ScrollView
        key={page}
        keyboardShouldPersistTaps="handled"
        style={{
          backgroundColor: dark ? current.dark : current.light,
          borderBottomLeftRadius: 22,
          borderBottomRightRadius: 22,
        }}
        contentContainerStyle={{
          padding: width < 380 ? 10 : 14,
          paddingBottom: 24,
          gap: 14,
        }}
      >
        {children}
      </ScrollView>
    </View>
  );
}
