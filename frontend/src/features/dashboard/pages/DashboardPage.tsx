import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, TrendingUp, Sparkles, ScanLine } from 'lucide-react';
import { Kpis, Mix, Trend } from '@/components/analytics/Charts';
import { VideoTable, PlanLink } from '@/components/analytics/VideoTable';
import { PeriodPicker } from '@/components/analytics/Controls';
import { selectVideos, type Period } from '@/features/youtube/demo';

export default function DashboardPage() {
  const [period, setPeriod] = useState<Period>(30);
  const items = selectVideos(period);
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
            <h2>이건민의 풍성한 이야기</h2>
            <Link to="/youtube/channel">
              @이건민의풍성한이야기 <ArrowRight />
            </Link>
          </div>
        </div>
        <PeriodPicker period={period} onChange={setPeriod} />
      </div>
      <Kpis period={period} items={items} />
      <div className="chart-grid">
        <Trend key={period} period={period} />
        <Mix items={items} />
      </div>
      <section className="panel">
        <div className="panel-head between">
          <h3>
            <TrendingUp />
            아웃라이어 영상 <b>TOP {top.length}</b>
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
          </h3>
          <p>
            상위 {top.length}개 영상 중{' '}
            {top.filter((v) => v.format === '롱폼').length}개가 롱폼이에요. 가장
            높은 배수를 기록한 ‘{top[0].topic}’ 주제로 다음 영상을 기획해
            보세요.
          </p>
          <PlanLink />
        </section>
        <section className="panel quick">
          <h3>
            <ScanLine />
            Hair Vision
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
