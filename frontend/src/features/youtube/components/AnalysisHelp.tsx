import type { ReactNode } from 'react';
import { Help } from '@/components/analytics/Help';
import { useYoutube } from '../api';
import { number, selectVideos, type Period } from '../data';

export function SampleHelp({
  label,
  period,
}: {
  label: string;
  period: Period;
}) {
  const { channel, videos, excluded_count, fetched_at } = useYoutube();
  return (
    <Help label={label}>
      <p>
        ‘{channel.title}’ 채널의 최근 업로드 최대 100개를 가져와요. 이번에는{' '}
        {videos.length}개를 분석하고 {excluded_count}개를 제외했어요.
      </p>
      <p>
        분석 영상 중 최근 {period}일 동안 게시된 영상은{' '}
        {selectVideos(videos, period).length}개예요. {fetched_at.slice(0, 10)}{' '}
        기준으로 롱폼과 쇼츠를 합친 수예요.
      </p>
      <p className="help-foot">
        한국 시간 기준 · 라이브, 형식 미확인, 조회수 누락, 기준값을 계산할 수
        없는 영상은 제외해요.
      </p>
    </Help>
  );
}

export function BaselineHelp({
  label,
  limit = 3,
  children,
}: {
  label: string;
  limit?: number;
  children?: ReactNode;
}) {
  const { medians, channel } = useYoutube();
  return (
    <Help label={label}>
      {children && <p>{children}</p>}
      <p>
        ‘{channel.title}’ 채널 안에서 롱폼은 롱폼끼리, 쇼츠는 쇼츠끼리 비교해요.
        성과 배수는 영상의 누적 조회수를 같은 형식의 중앙값으로 나눈 값이에요.
      </p>
      <table aria-label="형식별 아웃라이어 기준">
        <thead>
          <tr>
            <th>형식</th>
            <th>중앙값</th>
            <th>{limit}배 이상</th>
          </tr>
        </thead>
        <tbody>
          {(['롱폼', '쇼츠'] as const).map((kind) => {
            const { count, median_views: value } = medians[kind];
            return (
              <tr key={kind}>
                <td>
                  {kind} {count}개
                </td>
                <td>{value === null ? '—' : number(value) + '회'}</td>
                <td>
                  {value
                    ? number(Math.ceil(value * limit)) + '회'
                    : '산정 불가'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="help-foot">
        최근 업로드 최대 100개 중 해당 영상도 포함해요. 조회수 순으로 정렬해
        가운데 값(짝수면 가운데 두 값의 평균)을 써요. 기간을 바꿔도 기준은
        같아요.
      </p>
    </Help>
  );
}
