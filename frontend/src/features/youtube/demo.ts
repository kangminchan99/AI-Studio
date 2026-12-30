// 고정된 시연 기준일과 예시 통계. 외부 서비스와 통신하지 않는다.
export const formats = ['전체', '롱폼', '쇼츠'] as const;
export type Format = (typeof formats)[number];
export const periods = [7, 30, 90] as const;
export type Period = (typeof periods)[number];
export const topics = [
  '생활 습관',
  '탈모약',
  '모발이식',
  '두피 관리',
  '자가 점검',
];
const samples = [
  [
    '500원으로 시작하는 탈모 관리, 다이소 꿀템 5가지',
    '500원으로',
    '탈모 관리',
    '생활 습관',
  ],
  ['미녹시딜 바를 때 놓치기 쉬운 3가지', '바르는 순서', '확인하세요', '탈모약'],
  [
    '모발이식 3,000모, 비용은 어떻게 달라질까?',
    '3,000모',
    '실제 비용은?',
    '모발이식',
  ],
  [
    '아침 vs 저녁, 머리는 언제 감는 게 좋을까?',
    '아침 vs 저녁',
    '머리 감기',
    '두피 관리',
  ],
  [
    '정수리 사진을 비교할 때 꼭 맞춰야 할 조건',
    '정수리 사진',
    '이렇게 찍자',
    '자가 점검',
  ],
  [
    '매일 쓰는 헤어드라이어, 두피에 가까워도 될까?',
    '드라이어',
    '적정 거리는?',
    '생활 습관',
  ],
  ['탈모약 상담 전 가장 많이 묻는 질문', '탈모약', '궁금증 5가지', '탈모약'],
  ['비절개 모발이식 상담에서 확인할 항목', '이식 전', '체크리스트', '모발이식'],
  ['내 두피에 맞는 샴푸 고르기', '샴푸 고르기', '선택 기준', '두피 관리'],
  [
    '가르마가 넓어 보일 때 비교할 부분',
    '내 가르마',
    '달라졌을까?',
    '자가 점검',
  ],
  ['운동 후 땀과 두피 관리에 관한 질문들', '운동 후', '두피 관리', '생활 습관'],
  [
    '탈모약 종류에 따라 무엇이 달라질까?',
    '종류별 차이',
    '한눈에 보기',
    '탈모약',
  ],
  ['헤어라인 디자인을 정하는 과정', '자연스러운', '헤어라인', '모발이식'],
  [
    '두피 각질과 비듬, 어떤 차이가 있을까?',
    '각질과 비듬',
    '어떻게 다를까',
    '두피 관리',
  ],
  [
    '사진마다 머리숱이 달라 보이는 이유',
    '조명에 따른',
    '머리숱 차이',
    '자가 점검',
  ],
  ['잠과 머리카락에 대한 오해와 진실', '수면 시간', '관련 있을까', '생활 습관'],
  ['탈모약 복용 기록, 진료 전에 챙길 것', '복용 기록', '이것만 확인', '탈모약'],
  [
    '모발이식 후 경과 사진, 언제 찍어야 할까?',
    '경과 사진',
    '촬영 시기',
    '모발이식',
  ],
  [
    '계절이 바뀔 때 두피가 민감해지는 이유',
    '환절기',
    '민감한 두피',
    '두피 관리',
  ],
  [
    '탈모 가족력이 있다면 무엇부터 확인할까?',
    '가족력',
    '어디까지?',
    '자가 점검',
  ],
] as const;
export const number = (n: number) => n.toLocaleString('ko-KR');
export function dateAt(daysAgo: number, full = false) {
  const d = new Date(2026, 11, 30 - daysAgo);
  return d
    .toLocaleDateString('sv-SE')
    .slice(full ? 0 : 5)
    .replaceAll('-', full ? '.' : '/');
}
const ages = [
  3, 9, 13, 6, 21, 1, 4, 24, 11, 0, 2, 7, 15, 16, 18, 19, 20, 25, 27, 29,
];
const scores = [
  12.4, 8.6, 6.2, 5.4, 4.7, 3.8, 3.2, 2.9, 2.7, 2.1, 1.8, 1.6, 1.4, 1.2, 1.1, 1,
  0.9, 0.8, 0.7, 0.5,
];
export const videos = Array.from({ length: 3 }, (_, month) =>
  samples.map(([title, line1, line2, topic], i) => {
    const id = month * 20 + i;
    const format = (
      i % 3 === 0 || i === 2 || i === 7 ? '롱폼' : '쇼츠'
    ) as Exclude<Format, '전체'>;
    const baseline = format === '롱폼' ? 32000 : 18500;
    const multiple = month
      ? +(scores[(i + month * 3) % 20] * (month === 1 ? 0.48 : 0.33)).toFixed(1)
      : scores[i];
    const views = Math.round(baseline * multiple);
    return {
      id,
      title: month
        ? ['', '댓글 Q&A | ', '다시 보는 상담실 | '][month] + title
        : title,
      line1,
      line2,
      topic,
      format,
      baseline,
      multiple,
      views,
      age: ages[i] + month * 30,
      likes: Math.round(views * (0.018 + (id % 7) * 0.003)),
      comments: Math.round(views * (0.0008 + (id % 6) * 0.0004)),
      duration:
        format === '롱폼'
          ? `${8 + (i % 8)}:${14 + (i % 30)}`
          : `0:${29 + (i % 24)}`,
    };
  }),
).flat();
export type Video = (typeof videos)[number];
export function selectVideos(period: Period, format: Format = '전체') {
  return videos.filter(
    (v) => v.age < period && (format === '전체' || v.format === format),
  );
}
export function median(items: number[]) {
  const arr = [...items].sort((a, b) => a - b);
  const mid = Math.floor(arr.length / 2);
  return arr.length ? (arr[mid] + arr[arr.length - 1 - mid]) / 2 : 0;
}
export const series = [
  30, 42, 38, 54, 49, 72, 57, 48, 58, 63, 86, 69, 56, 61, 48, 53, 69, 75, 102,
  78, 68, 83, 70, 64, 72, 82, 115, 94, 86, 98,
];
export const shorts = [
  14, 19, 17, 24, 20, 29, 24, 21, 26, 37, 32, 28, 24, 30, 23, 26, 39, 33, 45,
  33, 29, 35, 28, 33, 30, 37, 52, 38, 42, 46,
];
export function traffic(period: Period) {
  return Array.from({ length: period }, (_, idx) => {
    const age = period - 1 - idx;
    const i = 29 - (age % 30);
    const factor = 1000 * (1 - 0.12 * Math.floor(age / 30));
    return {
      date: dateAt(age),
      long: Math.round(series[i] * factor),
      short: Math.round(shorts[i] * factor),
    };
  });
}
