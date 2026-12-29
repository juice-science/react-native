import { Image, type ImageSourcePropType } from 'react-native';
import { isPlot, type Action, type Game, type Item } from '@/game/model';

// Local FlagCDN images also work on platforms without regional flag emoji.
const flags = new Map<string, ImageSourcePropType>();
function register(source: ImageSourcePropType, ...names: string[]) {
  for (const name of names) flags.set(name, source);
}
register(
  require('../../assets/flags/kr.png'),
  '대한민국',
  '한국',
  '서울',
  '부산',
  '제주',
  '제주도',
  'seoul',
  'busan',
  'jeju',
  'south korea',
);
register(
  require('../../assets/flags/tw.png'),
  '대만',
  '타이완',
  '타이베이',
  '타이페이',
  'taiwan',
  'taipei',
);
register(
  require('../../assets/flags/th.png'),
  '태국',
  '타이',
  '방콕',
  'thailand',
  'bangkok',
);
register(
  require('../../assets/flags/sg.png'),
  '싱가포르',
  '싱가폴',
  'singapore',
);
register(
  require('../../assets/flags/jp.png'),
  '일본',
  '도쿄',
  '동경',
  '오사카',
  'japan',
  'tokyo',
  'osaka',
);
register(
  require('../../assets/flags/au.png'),
  '호주',
  '오스트레일리아',
  '시드니',
  'australia',
  'sydney',
);
register(
  require('../../assets/flags/it.png'),
  '이탈리아',
  '로마',
  'italy',
  'rome',
);
register(
  require('../../assets/flags/fr.png'),
  '프랑스',
  '파리',
  'france',
  'paris',
);
register(
  require('../../assets/flags/gb.png'),
  '영국',
  '런던',
  '퀸 엘리자베스 호',
  'united kingdom',
  'uk',
  'london',
);
register(
  require('../../assets/flags/us.png'),
  '미국',
  '뉴욕',
  '하와이',
  'hawaii',
  '컬럼비아호',
  '미합중국',
  'united states',
  'usa',
  'new york',
);

register(
  require('../../assets/flags/cn.png'),
  '중국',
  '베이징',
  '북경',
  'beijing',
);
register(require('../../assets/flags/ph.png'), '필리핀', '마닐라', 'manila');
register(require('../../assets/flags/eg.png'), '이집트', '카이로', 'cairo');
register(
  require('../../assets/flags/tr.png'),
  '튀르키예',
  '터키',
  '이스탄불',
  'istanbul',
);
register(require('../../assets/flags/gr.png'), '그리스', '아테네', 'athens');
register(
  require('../../assets/flags/dk.png'),
  '덴마크',
  '코펜하겐',
  'copenhagen',
);
register(
  require('../../assets/flags/se.png'),
  '스웨덴',
  '스톡홀름',
  'stockholm',
);
register(
  require('../../assets/flags/ch.png'),
  '스위스',
  '베른',
  '취리히',
  'bern',
);
register(require('../../assets/flags/de.png'), '독일', '베를린', 'berlin');
register(
  require('../../assets/flags/ca.png'),
  '캐나다',
  '오타와',
  '몬트리올',
  'ottawa',
);
register(
  require('../../assets/flags/ar.png'),
  '아르헨티나',
  '부에노스아이레스',
  '부에노스 아이레스',
  'buenos aires',
);
register(
  require('../../assets/flags/br.png'),
  '브라질',
  '상파울루',
  '상파울로',
  'são paulo',
  'sao paulo',
);
register(require('../../assets/flags/pt.png'), '포르투갈', '리스본', 'lisbon');
register(require('../../assets/flags/es.png'), '스페인', '마드리드', 'madrid');

export function LandFlag({ name }: { name: string }) {
  if (name.trim() === '콩코드 여객기')
    return (
      <>
      </>
    );
  const source = flags.get(name.trim().toLowerCase());
  if (!source) return null;
  return (
    <Image
      accessible={false}
      source={source}
      resizeMode="contain"
      style={{ width: 21, height: 14 }}
    />
  );
}

export function landLabel(name: string) {
  if (name.trim() !== '콩코드 여객기' && !flags.has(name.trim().toLowerCase()))
    return name;
  return (
    <>
      <LandFlag name={name} /> {name}
    </>
  );
}

export function itemLabel(g: Game, item: Item) {
  if (!item.parent) return isPlot(g, item) ? landLabel(item.name) : item.name;
  const plot = g.items.find((i) => i.id === item.parent);
  if (!plot || !item.name.startsWith(plot.name + ' ')) return item.name;
  return (
    <>
      {landLabel(plot.name)}
      {item.name.slice(plot.name.length)}
    </>
  );
}

export function historyLabel(g: Game, action: Action, label: string) {
  let name: string | undefined;
  if (
    action.type === 'buy' ||
    action.type === 'visit' ||
    action.type === 'price'
  ) {
    name = g.lands?.[action.index]?.name;
  } else if (action.type === 'rent') {
    name = g.lands?.find((land) =>
      label.includes(' · ' + land.name + ' 이용료 · '),
    )?.name;
  }
  if (!name) return label;
  const start = label.lastIndexOf(name);
  if (start < 0) return label;
  return (
    <>
      {label.slice(0, start)}
      {landLabel(name)}
      {label.slice(start + name.length)}
    </>
  );
}
