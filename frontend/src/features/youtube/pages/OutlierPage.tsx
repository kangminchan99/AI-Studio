import { useState } from 'react';
import { useSearchParams, Link } from 'react-router';
import { Sparkles, SlidersHorizontal } from 'lucide-react';
import {
  formats,
  periods,
  selectVideos,
  type Format,
  type Period,
} from '../demo';
import { PageTitle, PeriodPicker, Tabs } from '@/components/analytics/Controls';
import { VideoTable, Cover } from '@/components/analytics/VideoTable';

export default function OutlierPage() {
  const [params, setParams] = useSearchParams();
  const period = periods.find((n) => String(n) === params.get('days')) ?? 30;
  const [format, setFormat] = useState<Format>('전체');
  const [limit, setLimit] = useState(3);
  const group = selectVideos(period, format);
  const found = group
    .filter((v) => v.multiple >= limit)
    .sort((a, b) => b.multiple - a.multiple);
  const best = found[0];
  return (
    <div className="stack">
      <PageTitle
        title="아웃라이어 분석"
        subtitle="같은 형식의 비교 영상보다 조회수가 높은 영상을 찾아보세요."
      >
        <PeriodPicker
          period={period}
          onChange={(p: Period) => setParams({ days: String(p) })}
        />
      </PageTitle>
      <section className="panel pad">
        <div className="between wrap">
          <Tabs
            label="영상 형식"
            list={formats}
            value={format}
            change={setFormat}
          />
          <label className="control">
            <SlidersHorizontal />
            <select
              aria-label="최소 성과 배수"
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
            >
              {[2, 3, 5, 10].map((n) => (
                <option key={n} value={n}>
                  기준 {n}배 이상
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="sub formula">
          성과 배수 = 영상 조회수 ÷ 비교 영상 조회수 중앙값 · 예시 기준은 롱폼
          32,000회, 쇼츠 18,500회입니다.
        </p>
      </section>
      {best && (
        <section className="panel featured">
          <Cover video={best} />
          <div>
            <strong>최고 성과 {best.multiple.toFixed(1)}×</strong>
            <h3>{best.title}</h3>
            <p>
              {group.length}개 중 {found.length}개 영상이 기준을 넘었어요.
            </p>
          </div>
          <Link to={`/youtube/planner?video=${best.id}`} className="primary">
            <Sparkles />이 영상으로 기획
          </Link>
        </section>
      )}
      <section className="panel">
        <div className="panel-head between">
          <h3>
            성과 배수 순위 <b>{found.length}개</b>
          </h3>
        </div>
        <VideoTable key={[period, format, limit].join('-')} items={found} />
      </section>
    </div>
  );
}
