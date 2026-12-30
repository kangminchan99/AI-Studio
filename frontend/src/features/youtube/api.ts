import { createContext, useContext, useEffect, useState } from 'react';
import { calendarDay, type Video, type Topic } from './data';

type ApiVideo = Pick<
  Video,
  | 'id'
  | 'title'
  | 'format'
  | 'views'
  | 'likes'
  | 'comments'
  | 'baseline'
  | 'multiple'
> & {
  published_at: string;
  thumbnail_url: string | null;
  duration_seconds: number;
  tags: string[];
};
type Report = {
  fetched_at: string;
  channel: { title: string; handle: string; subscribers: number | null };
  medians: Record<
    Video['format'],
    { count: number; median_views: number | null }
  >;
  excluded_count: number;
  items: ApiVideo[];
};
export type YoutubeData = Omit<Report, 'items'> & { videos: Video[] };

const rules: [Topic, RegExp][] = [
  ['모발이식', /모발이식|모발 이식|헤어라인|비절개|절개법|생착|이식모/],
  [
    '탈모약',
    /탈모약|탈모 약|미녹시딜|피나스테리드|두타스테리드|프로페시아|아보다트|복용|바르는 약/,
  ],
  ['두피 관리', /샴푸|두피|비듬|머리 감|머리감|각질|지루성/],
  [
    '자가 점검',
    /자가진단|자가 진단|초기 증상|자가 점검|정수리|가르마|M자|가족력|탈모 확인|탈모 검사|진단/i,
  ],
  [
    '생활 습관',
    /습관|운동|음식|식단|영양|비타민|수면|샤워|다이소|올리브영|관리법|드라이|스트레스|커피|식습관|다이어트/,
  ],
];
function classify(
  title: string,
  tags: string[],
): Pick<Video, 'topic' | 'keyword'> {
  for (const text of [title, ...tags]) {
    for (const [topic, pattern] of rules) {
      const match = text.match(pattern);
      if (match) return { topic, keyword: match[0] };
    }
  }
  return { topic: '기타', keyword: tags[0]?.slice(0, 20) || '미분류' };
}

export function decodeReport(report: Report): YoutubeData {
  const { items, ...summary } = report;
  if (
    !Array.isArray(items) ||
    !report.channel?.title ||
    !report.medians ||
    !Number.isFinite(calendarDay(report.fetched_at))
  )
    throw new Error(
      '분석 응답을 확인할 수 없어요. FastAPI 서버 버전을 확인해 주세요.',
    );
  const today = calendarDay(report.fetched_at);
  const videos = items.map(
    (v): Video => ({
      id: v.id,
      title: v.title,
      format: v.format,
      publishedAt: v.published_at,
      age: today - calendarDay(v.published_at),
      thumbnail: v.thumbnail_url,
      durationSeconds: v.duration_seconds,
      views: v.views,
      likes: v.likes,
      comments: v.comments,
      baseline: v.baseline,
      multiple: v.multiple,
      ...classify(v.title, v.tags ?? []),
    }),
  );
  return { ...summary, videos };
}

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: YoutubeData };
export const YoutubeContext = createContext<YoutubeData | null>(null);
export function useYoutube() {
  const data = useContext(YoutubeContext);
  if (!data) throw new Error('YouTube 데이터가 로드되지 않았습니다.');
  return data;
}

async function requestReport(signal: AbortSignal) {
  const base = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';
  const response = await fetch(
    base.replace(/\/$/, '') + '/youtube/analysis/outliers',
    { signal, cache: 'no-store' },
  );
  if (!response.ok) {
    if (response.status === 403 || response.status === 429)
      throw new Error(
        'YouTube 요청이 제한됐어요. API 키의 사용 권한과 남은 할당량을 확인해 주세요.',
      );
    if (response.status === 404)
      throw new Error(
        '채널 또는 분석 경로를 찾을 수 없어요. FastAPI 서버와 채널 설정을 확인해 주세요.',
      );
    throw new Error(
      `분석 데이터를 가져오지 못했어요. 서버 응답 ${response.status}${response.status === 502 ? ' · YouTube 연결을 확인해 주세요.' : ''}`,
    );
  }
  return decodeReport(await response.json());
}

export function useYoutubeRequest(enabled: boolean) {
  const [state, setState] = useState<State>({ status: 'loading' });
  useEffect(() => {
    if (!enabled || state.status !== 'loading') return;
    const controller = new AbortController();
    // StrictMode replays effects in development. Cancel the first scheduled request before it starts.
    const timer = window.setTimeout(() => {
      requestReport(controller.signal)
        .then((data) => {
          if (!controller.signal.aborted) setState({ status: 'ready', data });
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          setState({
            status: 'error',
            message:
              error instanceof TypeError
                ? 'FastAPI에 연결하지 못했어요. 백엔드 서버가 실행 중인지 확인해 주세요.'
                : error instanceof Error
                  ? error.message
                  : '분석에 실패했어요.',
          });
        });
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, state.status]);
  return { state, retry: () => setState({ status: 'loading' }) };
}
