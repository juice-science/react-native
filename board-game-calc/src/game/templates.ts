import { type Rules, validateRules } from './model';

export type Template = { title: string; playerCount: number; rules: Rules };
export type SavedTemplate = Template & { id: string; updated: number };

const marker = 'BOARDNOTE-1:';
export const codeLimit = 64000;

// Only export reusable settings, even when the source is a whole saved game.
export function templateData({
  title,
  playerCount,
  rules,
}: Template): Template {
  const { resources, kinds, lands, rank, notes } = rules;
  if (!title.trim() || title.length > 40)
    throw Error('룰 이름을 1~40자로 입력해 주세요.');
  if (!Number.isInteger(playerCount) || playerCount < 2 || playerCount > 100)
    throw Error('룰에 저장할 인원은 2~100명으로 설정해 주세요.');
  if (notes !== undefined && (typeof notes !== 'string' || notes.length > 2000))
    throw Error('규칙 메모는 2,000자까지 저장할 수 있어요.');
  const nameOf = (s: string, limit: number) => {
    if (typeof s !== 'string' || s.length > limit)
      throw Error('항목 이름을 확인해 주세요.');
    return s.trim();
  };
  const clean: Rules = {
    resources: resources.map(({ name, initial, emoji }) => ({
      name: nameOf(name, 16),
      initial,
      ...(emoji !== undefined && { emoji }),
    })),
    kinds: kinds.map((name) => nameOf(name, 16)),
    rank,
    ...(notes?.trim() ? { notes: notes.trim() } : {}),
  };
  if (lands !== undefined) {
    if (!Array.isArray(lands)) throw Error('가격표를 확인해 주세요.');
    clean.lands = lands.map(
      ({ name, prices, fees, pairFee, spaceFee, special }) => {
        if (!Array.isArray(prices)) throw Error('가격표를 확인해 주세요.');
        if (fees !== undefined && !Array.isArray(fees))
          throw Error('통행료를 확인해 주세요.');
        return {
          name: nameOf(name, 20),
          prices: [...prices],
          ...(special !== undefined && { special }),
          ...(fees && { fees: [...fees] }),
          ...(pairFee !== undefined && { pairFee }),
          ...(spaceFee !== undefined && { spaceFee }),
        };
      },
    );
  }
  validateRules(clean);
  return { title: title.trim(), playerCount, rules: clean };
}

export function shareCode(template: Template) {
  const code = marker + JSON.stringify(templateData(template));
  if (code.length > codeLimit) throw Error('공유할 설정이 너무 큽니다.');
  return code;
}

export function readCode(raw: string): Template {
  const code = raw.trim();
  if (code.length <= codeLimit && code.startsWith(marker)) {
    try {
      return templateData(JSON.parse(code.slice(marker.length)));
    } catch {
      // Invalid JSON and invalid rules both need a new copy of the code.
    }
  }
  throw Error(
    '공유 코드를 읽을 수 없어요. BOARDNOTE-1:부터 끝까지 붙여넣어 주세요.',
  );
}
