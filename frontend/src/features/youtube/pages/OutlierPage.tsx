import { Help } from '@/components/analytics/Help';
import { BaselineHelp } from '@/features/youtube/components/AnalysisHelp';
import { useYoutube } from '../api';
import { FormatSummary } from '../components/FormatSummary';
import { Comparison, LimitPicker, PlanBanner } from '../components/Insights';
import { readFilters } from '../analysis';
import { useState } from 'react';
import { useSearchParams, Link } from 'react-router';
import { Sparkles } from 'lucide-react';
import {
  formats,
  number,
  selectVideos,
  type Format,
  type Period,
} from '../data';
import { PageTitle, PeriodPicker, Tabs } from '@/components/analytics/Controls';
import { VideoTable, Cover } from '@/components/analytics/VideoTable';

export default function OutlierPage() {
  const [params] = useSearchParams();
  const initial = readFilters(params);
  const [period, setPeriod] = useState<Period>(initial.period);
  const [format, setFormat] = useState<Format>(
    () => formats.find((f) => f === params.get('format')) ?? '전체',
  );
  const [limit, setLimit] = useState(initial.limit);
  const { videos, medians } = useYoutube();
  const group = selectVideos(videos, period, format);
  const baseline = (kind: '롱폼' | '쇼츠') => {
    const n = medians[kind].median_views;
    return n ? number(n) + '회' : '산정 불가';
  };
  const found = group
    .filter((v) => v.multiple >= limit)
    .sort((a, b) => b.multiple - a.multiple);
  const best = found[0];
  return (
    <div className="stack">
      <PageTitle
        title="아웃라이어 분석"
        help={
          <BaselineHelp label="아웃라이어 분석" limit={limit}>
            현재 {limit}배 이상이면 아웃라이어예요. 배수는 직접 바꿀 수 있고,
            유튜브가 정한 공식 기준은 아니에요.
          </BaselineHelp>
        }
        subtitle="같은 형식의 비교 영상보다 조회수가 높은 영상을 찾아보세요."
      >
        <PeriodPicker period={period} onChange={setPeriod} />
      </PageTitle>
      <section className="panel pad">
        <div className="between wrap">
          <Tabs
            label="영상 형식"
            list={formats}
            value={format}
            change={setFormat}
          />
          <LimitPicker limit={limit} change={setLimit} />
        </div>
        <p className="sub formula">
          성과 배수 = 영상 조회수 ÷ 수집한 영상의 형식별 조회수 중앙값 · 롱폼{' '}
          {baseline('롱폼')} / 쇼츠 {baseline('쇼츠')}. 일반 영상은 {limit}배
          미만입니다. 괄호 안은 해당 영상 수입니다.
        </p>
      </section>
      <div className={format === '전체' ? 'two-col' : undefined}>
        {(['롱폼', '쇼츠'] as const)
          .filter((f) => format === '전체' || f === format)
          .map((f) => (
            <Comparison key={f} format={f} items={group} limit={limit} />
          ))}
      </div>
      <PlanBanner period={period} limit={limit} />
      {best && (
        <section className="panel featured">
          <Cover video={best} />
          <div>
            <strong>
              최고 성과 {best.multiple.toFixed(1)}×
              <Help label="최고 성과">
                현재 조건에서 배수가 가장 높은 영상이에요. 이 영상은{' '}
                {number(best.views)}회 ÷ {number(best.baseline)}회로 약{' '}
                {best.multiple.toFixed(2)}배예요.
              </Help>
            </strong>
            <h3>{best.title}</h3>
            <p>
              {group.length}개 중 {found.length}개 영상이 기준을 충족했어요.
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
            <BaselineHelp label="성과 배수 순위" limit={limit}>
              선택한 조건에 맞는 {group.length}개 중 {limit}배 이상인{' '}
              {found.length}개를 성과 배수가 높은 순으로 정렬했어요.
            </BaselineHelp>
          </h3>
        </div>
        <VideoTable
          key={[period, format, limit].join('-')}
          items={found}
          threshold={limit}
        />
      </section>
      <FormatSummary videos={videos} />
    </div>
  );
}
