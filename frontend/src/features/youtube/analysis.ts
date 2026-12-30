import { median, periods, type Video } from './data';

export const thresholds = [2, 3, 5, 10];
export function readFilters(params: URLSearchParams) {
  return {
    period: periods.find((n) => n === Number(params.get('days'))) ?? 30,
    limit: thresholds.find((n) => n === Number(params.get('limit'))) ?? 3,
  };
}

export const dimensions = [
  '키워드',
  '제목 유형',
  '제목 길이',
  '영상 길이',
  '게시 요일',
  '시간대',
] as const;
export type Dimension = (typeof dimensions)[number];

function labelFor(v: Video, key: Dimension) {
  const sec = v.durationSeconds;
  const min = sec / 60;
  switch (key) {
    case '키워드':
      return v.keyword;
    case '제목 유형':
      return /\d/.test(v.title)
        ? '숫자형'
        : v.title.includes('?')
          ? '질문형'
          : /vs|비교/.test(v.title)
            ? '비교형'
            : '설명형';
    case '제목 길이':
      return v.title.length < 20
        ? '20자 미만'
        : v.title.length < 40
          ? '20~39자'
          : '40자 이상';
    case '영상 길이':
      return v.format === '쇼츠'
        ? sec < 40
          ? '40초 미만'
          : '40초 이상'
        : min < 10
          ? '10분 미만'
          : min < 13
            ? '10~12분'
            : '13분 이상';
    case '게시 요일':
      return (
        '일월화수목금토'[new Date(v.publishedAt.slice(0, 10)).getUTCDay()] +
        '요일'
      );
    case '시간대':
      return v.publishedAt.slice(11, 13) + '시';
  }
}

export const score = (rows: Video[]) => median(rows.map((v) => v.multiple));
export function groups(rows: Video[], key: Dimension, limit: number) {
  const map = new Map<string, Video[]>();
  for (const v of rows) {
    const name = labelFor(v, key);
    if (!map.has(name)) map.set(name, []);
    map.get(name)!.push(v);
  }
  return Array.from(map, ([name, items]) => ({
    name,
    items,
    mid: score(items),
    hits: items.filter((v) => v.multiple >= limit).length,
    views: median(items.map((v) => v.views)),
  })).sort((a, b) => b.mid - a.mid || b.items.length - a.items.length);
}
