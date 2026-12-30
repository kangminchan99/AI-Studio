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
] as const;
export type Topic = (typeof topics)[number];

export type Video = {
  id: string;
  title: string;
  format: Exclude<Format, '전체'>;
  publishedAt: string;
  age: number;
  durationSeconds: number;
  thumbnail: string | null;
  topic: Topic | '기타';
  keyword: string;
  views: number;
  likes: number | null;
  comments: number | null;
  baseline: number;
  multiple: number;
};

export const number = (n: number) => n.toLocaleString('ko-KR');
export const videoDate = (v: Video) =>
  v.publishedAt.slice(0, 10).replaceAll('-', '.');
export function durationText(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const parts = [minutes % 60, seconds % 60].map((n) =>
    String(n).padStart(2, '0'),
  );
  return minutes >= 60
    ? [Math.floor(minutes / 60), ...parts].join(':')
    : minutes + ':' + parts[1];
}

export function selectVideos(
  videos: Video[],
  period: Period,
  format: Format = '전체',
) {
  return videos.filter(
    (v) =>
      v.age >= 0 &&
      v.age < period &&
      (format === '전체' || v.format === format),
  );
}
export function median(values: number[]) {
  const arr = [...values].sort((a, b) => a - b);
  const mid = Math.floor(arr.length / 2);
  return arr.length ? (arr[mid] + arr[arr.length - 1 - mid]) / 2 : 0;
}
export function commentCounts(items: Video[]) {
  return items.flatMap((v) => (v.comments === null ? [] : [v.comments]));
}

// FastAPI returns Korea-local ISO dates. Use calendar days, independent of the browser's time zone.
export function calendarDay(iso: string) {
  return Date.parse(iso.slice(0, 10) + 'T00:00:00Z') / 86400000;
}
export function traffic(items: Video[], period: Period, fetchedAt: string) {
  return Array.from({ length: period }, (_, index) => {
    const age = period - 1 - index;
    const date = new Date((calendarDay(fetchedAt) - age) * 86400000)
      .toISOString()
      .slice(5, 10)
      .replace('-', '/');
    const daily = items.filter((v) => v.age === age);
    return {
      date,
      long: daily.filter((v) => v.format === '롱폼'),
      short: daily.filter((v) => v.format === '쇼츠'),
    };
  });
}
