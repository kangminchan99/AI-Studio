import { median, periods, type Video } from './demo';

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
  '썸네일',
  '영상 길이',
  '게시 요일',
  '시간대',
] as const;
export type Dimension = (typeof dimensions)[number];

// 샘플 영상의 순서에 맞춘 키워드와 게시 시간 예시
const keywords = [
  '가성비',
  '사용법',
  '비용',
  '시간대',
  '사진 비교',
  '사용법',
  '상담',
  '상담',
  '제품 선택',
  '사진 비교',
  '운동',
  '종류 비교',
  '디자인',
  '종류 비교',
  '사진 비교',
  '수면',
  '상담',
  '사진 비교',
  '환절기',
  '가족력',
];
function hour(v: Video) {
  return [18, 12, 18, 6, 12, 6, 18][v.id % 7];
}
function labelFor(v: Video, key: Dimension) {
  const [min, sec] = v.duration.split(':').map(Number);
  switch (key) {
    case '키워드':
      return keywords[v.id % keywords.length];
    case '제목 유형':
      return /\d/.test(v.title)
        ? '숫자형'
        : v.title.includes('?')
          ? '질문형'
          : /vs|비교/.test(v.title)
            ? '비교형'
            : '설명형';
    case '썸네일':
      return /\d/.test(v.line1 + v.line2)
        ? '숫자 강조'
        : /\?|까$/.test(v.line2)
          ? '질문 문구'
          : '핵심어 강조';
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
      return '일월화수목금토'[new Date(2026, 11, 30 - v.age).getDay()] + '요일';
    case '시간대':
      return hour(v) + '시';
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
