import { Help } from '@/components/analytics/Help';
import {
  SampleHelp,
  BaselineHelp,
} from '@/features/youtube/components/AnalysisHelp';
import { useYoutube } from '@/features/youtube/api';
import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, TrendingUp, Sparkles, ScanLine } from 'lucide-react';
import { Kpis, Mix, Trend } from '@/components/analytics/Charts';
import { VideoTable, PlanLink } from '@/components/analytics/VideoTable';
import { PeriodPicker } from '@/components/analytics/Controls';
import { selectVideos, type Period } from '@/features/youtube/data';

export default function DashboardPage() {
  const [period, setPeriod] = useState<Period>(30);
  const { channel, videos, excluded_count, fetched_at } = useYoutube();
  const items = selectVideos(videos, period);
  const top = items
    .filter((v) => v.multiple >= 3)
    .sort((a, b) => b.multiple - a.multiple)
    .slice(0, 5);
  return (
    <div className="stack">
      <div className="channel-head between">
        <div className="inline-row">
          <div className="play-mark">
            <span />
          </div>
          <div>
            <h2>
              {channel.title}
              <SampleHelp label="채널 분석 범위" period={period} />
            </h2>
            <Link to="/youtube/channel">
              {channel.handle} <ArrowRight />
            </Link>
          </div>
        </div>
        <PeriodPicker period={period} onChange={setPeriod} />
      </div>
      <Kpis period={period} items={items} subscribers={channel.subscribers} />
      <p className="source-note">
        업로드 목록 최대 100개 중 분석 {videos.length}개 · 제외 {excluded_count}
        개 · {fetched_at.slice(0, 16).replace('T', ' ')} 기준 (한국 시간)
      </p>
      <div className="chart-grid">
        <Trend
          key={period}
          period={period}
          items={items}
          fetchedAt={fetched_at}
        />
        <Mix items={items} />
      </div>
      <section className="panel">
        <div className="panel-head between">
          <h3>
            <TrendingUp />
            아웃라이어 영상 {top.length > 0 && <b>TOP {top.length}</b>}
            <BaselineHelp label="아웃라이어 영상">
              최근 {period}일에 올라온 영상 중 3배 이상인 영상을 성과 배수가
              높은 순서로 최대 5개 보여줘요.
            </BaselineHelp>
          </h3>
          <Link className="text-link" to={`/youtube/outlier?days=${period}`}>
            전체 보기
            <ArrowRight />
          </Link>
        </div>
        <VideoTable top items={top} />
      </section>
      <div className="quick-grid">
        <section className="panel quick">
          <h3>
            <Sparkles />
            콘텐츠 인사이트
            <Help label="콘텐츠 인사이트">
              위 순위에 오른 영상의 형식과 1위 영상의 제목으로 다음 기획의 참고
              사례를 제시해요. 조회수가 높아진 원인은 별도로 검증해야 해요.
            </Help>
          </h3>
          <p>
            {top.length ? (
              <>
                상위 {top.length}개 영상 중{' '}
                {top.filter((v) => v.format === '롱폼').length}개가 롱폼이에요.
                가장 높은 배수를 기록한 ‘{top[0].title}’ 영상을 참고해 보세요.
              </>
            ) : (
              '선택한 기간에 3배 이상을 기록한 영상이 없어요. 기간이나 성과 기준을 바꿔 보세요.'
            )}
          </p>
          <PlanLink />
        </section>
        <section className="panel quick">
          <h3>
            <ScanLine />
            Hair Vision
            <Help label="Hair Vision">
              정수리 사진의 촬영 구도를 확인하는 화면이에요. 분류 결과는
              사용법을 보여주는 예시예요.
            </Help>
          </h3>
          <p>
            정수리 사진을 불러와 촬영 구도를 확인하고 분류 결과 예시를
            살펴보세요.
          </p>
          <Link className="text-link" to="/hair-loss">
            사진 화면 열기
            <ArrowRight />
          </Link>
        </section>
      </div>
    </div>
  );
}
