import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
const paths = {
  photo:
    'M3 4h18v16H3zM3 16l6-6 6 6 2-2 4 4M17 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M6 18L18 6',
  back: 'M20 12H4m7-7-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  next: 'M4 12h16m-7-7 7 7-7 7',
  undo: 'M4 10h11a5 5 0 0 1 0 10H9M9 5l-5 5 5 5',
  check: 'M4 12l5 5L20 6',
  send: 'M3 8h17l-4-4M21 16H4l4 4',
  edit: 'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
  copy: 'M8 9h12v12H8zM4 16H3V3h12v2',
  gem: 'M3 9l5-6h8l5 6-9 12zM3 9h18M12 21L8 9l4-6 4 6-4 12',
  home: 'M3 10l9-7 9 7v11h-7v-7h-4v7H3z',
  box: 'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 4.5l9 5',
  clock: 'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9M12 7v5l3 2',
  people:
    'M15 20v-2a6 5 0 0 0-12 0v2M12.5 7A3.5 3.5 0 1 1 5.5 7a3.5 3.5 0 1 1 7 0M16 4a3.5 3.5 0 0 1 0 7m1 3q5 1 4 6',
  trophy:
    'M6 3h12v5a6 7 0 0 1-12 0zM6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 15v5M8 21h8',
  bin: 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  more: 'M5 12h.1M12 12h.1M19 12h.1',
  list: 'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
};
export type SymbolName = keyof typeof paths;
export function Icon({
  name,
  color,
  size = 20,
}: {
  name: SymbolName;
  color: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        fill="none"
        stroke={color}
        strokeWidth={name === 'more' ? 4 : 2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
export function Logo() {
  return (
    <Svg width={36} height={36} viewBox="0 0 36 36">
      <Rect x={1} y={1} width={34} height={34} rx={11} fill="#714FFF" />
      {[
        [11, 11],
        [25, 11],
        [18, 18],
        [11, 25],
        [25, 25],
      ].map(([x, y]) => (
        <Circle
          key={x + '-' + y}
          cx={x}
          cy={y}
          r={3}
          fill={x === 25 && y === 11 ? '#CDFF81' : 'white'}
        />
      ))}
    </Svg>
  );
}
export function BoardArt() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 236 190">
      <Ellipse cx="121" cy="154" rx="98" ry="19" fill="#4430A8" opacity=".5" />
      <G transform="translate(10,14)">
        <Path d="M7 102L125 57 218 99V111L101 161 7 115Z" fill="#332285" />
        <Path
          d="M7 102L125 50 218 99 101 149Z"
          fill="#B8ABFF"
          stroke="#DED5FF"
          strokeWidth="3"
        />
        {Array.from({ length: 4 }, (_, i) =>
          Array.from({ length: 4 }, (_, j) => (
            <Path
              key={i + '-' + j}
              transform={
                'translate(' +
                (10 + i * 29 + j * 23) +
                ',' +
                (102 - i * 12.7 + j * 11.4) +
                ')'
              }
              d="M0 0l28-12 22 11L22 11Z"
              fill={(i + j) % 2 ? '#9581FF' : '#ECE8FF'}
            />
          )),
        )}
        <Ellipse cx="146" cy="95" rx="30" ry="11" fill="#573CCC" opacity=".4" />
        <Path
          d="M128 48Q130 63 117 78C96 104 185 104 165 78Q151 62 154 48Z"
          fill="#A2DE44"
        />
        <Path
          d="M128 48Q129 63 118 78C110 93 140 94 149 84Q140 70 142 48Z"
          fill="#D5FF85"
        />
        <Circle cx="141" cy="35" r="23" fill="#A2DE44" />
        <Circle cx="137" cy="31" r="20" fill="#D5FF85" />
        <Ellipse cx="130" cy="23" rx="7" ry="4" fill="white" opacity=".85" />
        <Ellipse
          cx="75"
          cy="114"
          rx="36"
          ry="13"
          fill="#4E35C8"
          opacity=".45"
        />
        <G transform="rotate(-12 69 80)">
          <Path d="M32 55L73 41 110 60 70 77Z" fill="white" />
          <Path d="M32 55L70 77 70 119 32 97Z" fill="#F3EFFF" />
          <Path d="M70 77L110 60 110 102 70 119Z" fill="#CCBFFF" />
          <Ellipse cx="70" cy="59" rx="7" ry="4" fill="#6544E2" />
          {[
            [43, 74],
            [51, 87],
            [59, 101],
            [81, 85],
            [99, 78],
            [81, 105],
            [99, 98],
          ].map(([x, y]) => (
            <Ellipse key={y} cx={x} cy={y} rx="4.3" ry="5.2" fill="#6344DE" />
          ))}
        </G>
        {[0, 1, 2].map((n) => (
          <G key={n} transform={'translate(154,' + (132 - 8 * n) + ')'}>
            <Rect width={43} height={10} fill="#FF9A39" />
            <Ellipse cy={9} cx={21.5} rx={21.5} ry={8} fill="#FF9A39" />
            <Ellipse
              cx={21.5}
              cy={1}
              rx={21.5}
              ry={8}
              fill="#FFDC69"
              stroke="#FFEC9F"
              strokeWidth={2}
            />
          </G>
        ))}
      </G>
      <Path
        d="M43 16q1 14 14 15-13 1-14 15-1-14-14-15 13-1 14-15M210 39q1 10 10 11-9 1-10 11-1-10-10-11 9-1 10-11"
        fill="#FFF591"
      />
      <Circle cx="97" cy="29" r="4" fill="#FFA67C" />
      <Circle cx="22" cy="83" r="3" fill="#C9FF78" />
    </Svg>
  );
}
