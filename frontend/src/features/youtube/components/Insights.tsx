import { useState } from 'react';
import {
  ArrowRight,
  ChartNoAxesCombined,
  ChevronRight,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import { Link } from 'react-router';
import { Dialog, Tabs } from '@/components/analytics/Controls';
import { VideoTable } from '@/components/analytics/VideoTable';
import { median, number, type Format, type Period, type Video } from '../demo';
import { dimensions, groups, thresholds, type Dimension } from '../analysis';

export function LimitPicker({
  limit,
  change,
}: {
  limit: number;
  change: (v: number) => void;
}) {
  return (
    <label className="control">
      <SlidersHorizontal />
      <select
        aria-label="최소 성과 배수"
        value={limit}
        onChange={(e) => change(+e.target.value)}
      >
        {thresholds.map((n) => (
          <option value={n} key={n}>
            기준 {n}배 이상
          </option>
        ))}
      </select>
    </label>
  );
}

function Samples({
  name,
  items,
  close,
  limit,
}: {
  name: string;
  items: Video[];
  close: () => void;
  limit: number;
}) {
  return (
    <Dialog title={name} close={close}>
      <div className="sample-list">
        <p className="sub">
          영상 {items.length}개 · 제목을 선택하면 상세 성과를 볼 수 있어요.
        </p>
        <VideoTable items={items} threshold={limit} />
      </div>
    </Dialog>
  );
}

export function ChannelInsights({
  items,
  period,
  format,
}: {
  items: Video[];
  period: Period;
  format: Format;
}) {
  const [key, setKey] = useState<Dimension>('키워드');
  const list = groups(items, key, 3);
  const [selection, select] = useState<(typeof list)[number]>();
  return (
    <section className="panel pad">
      <div className="between wrap">
        <h3>
          <ChartNoAxesCombined />
          콘텐츠 특성별 성과
        </h3>
        <div className="insight-tabs">
          <Tabs
            label="분석 기준"
            list={dimensions}
            value={key}
            change={setKey}
          />
        </div>
      </div>
      <p className="sub">
        성과 배수는 롱폼 32,000회, 쇼츠 18,500회를 기준으로 계산합니다. 항목을
        누르면 해당 영상이 열립니다.
      </p>
      <div className="insight-row insight-label">
        <span>{key}</span>
        <span>성과 배수 중앙값</span>
        <span>조회수 중앙값</span>
        <span>3배 이상 / 전체</span>
      </div>
      {list.map((g) => (
        <button key={g.name} className="insight-row" onClick={() => select(g)}>
          <strong>{g.name}</strong>
          <span className="scale-bar">
            <i>
              <span style={{ width: (100 * g.mid) / list[0].mid + '%' }} />
            </i>
            {g.mid.toFixed(1)}×
          </span>
          <span>{number(g.views)}회</span>
          <span>
            {g.hits} / {g.items.length}
          </span>
          <ChevronRight />
        </button>
      ))}
      <div className="formula between wrap">
        <small className="insight-note">
          키워드와 게시 시각은 샘플 값입니다. 영상 수가 적은 항목은 참고용으로만
          보세요.
        </small>
        <Link
          className="text-link"
          to={`/youtube/outlier?days=${period}&format=${format}`}
        >
          일반 영상과 비교하기 <ArrowRight />
        </Link>
      </div>
      {selection && (
        <Samples
          name={key + ' · ' + selection.name}
          items={selection.items}
          limit={3}
          close={() => select(undefined)}
        />
      )}
    </section>
  );
}

function pattern(rows: Video[], key: Dimension, limit: number) {
  if (!rows.length) return '—';
  const sorted = groups(rows, key, limit).sort(
    (a, b) => b.items.length - a.items.length,
  );
  const n = sorted[0].items.length;
  const tied = sorted.filter((g) => g.items.length === n);
  return tied.length === 1
    ? `${sorted[0].name} (${n})`
    : `${tied.length}개 유형 동률`;
}

export function Comparison({
  format,
  items,
  limit,
}: {
  format: Video['format'];
  items: Video[];
  limit: number;
}) {
  const [selection, select] = useState<'일반' | '아웃라이어'>();
  const all = items.filter((v) => v.format === format);
  const hit = all.filter((v) => v.multiple >= limit);
  const rest = all.filter((v) => v.multiple < limit);
  const rows = [rest, hit];
  const labels = ['일반', '아웃라이어'] as const;
  return (
    <section
      className={
        'panel pad insight-compare' + (format === '쇼츠' ? ' shorts-mode' : '')
      }
    >
      <div className="between">
        <h3>
          <span className={format === '쇼츠' ? 'tag short' : 'tag'}>
            {format}
          </span>
          성과 패턴
        </h3>
        <span className="insight-note">
          {hit.length} / {all.length}개 달성
        </span>
      </div>
      <div className="compare">
        <div>
          <span>영상 그룹</span>
          {labels.map((name, i) => (
            <button
              className="text-link"
              disabled={!rows[i].length}
              key={name}
              onClick={() => select(name)}
            >
              {name} {rows[i].length}개 <ChevronRight />
            </button>
          ))}
        </div>
        {dimensions.map((key) => (
          <div key={key}>
            <span>{key}</span>
            {rows.map((g, i) => (
              <b key={i}>{pattern(g, key, limit)}</b>
            ))}
          </div>
        ))}
        <div>
          <span>댓글 중앙값</span>
          {rows.map((g, i) => (
            <b key={i}>
              {g.length ? number(median(g.map((v) => v.comments))) + '개' : '—'}
            </b>
          ))}
        </div>
      </div>
      <p className="sub">
        {!rest.length || !hit.length
          ? '한쪽 그룹에 영상이 없어 비교하기 어려워요. 기간이나 배수 기준을 조정해 보세요.'
          : Math.min(rest.length, hit.length) < 3
            ? '한쪽 그룹이 3개 미만입니다. 기간을 늘려 패턴을 다시 확인해 보세요.'
            : '가장 자주 등장한 특성과 해당 영상 수를 표시합니다.'}
      </p>
      {selection && (
        <Samples
          name={format + ' · ' + selection}
          items={selection === '일반' ? rest : hit}
          limit={limit}
          close={() => select(undefined)}
        />
      )}
    </section>
  );
}

export function PlanBanner({
  period,
  limit,
}: {
  period: Period;
  limit: number;
}) {
  return (
    <section className="panel pad between wrap plan-banner">
      <div>
        <h3>다음 영상은 어떤 주제로 만들까요?</h3>
        <p className="sub">
          최근 {period}일 · {limit}배 기준으로 채널 전체에서 롱폼 5개와 쇼츠
          5개를 제안합니다.
        </p>
      </div>
      <Link
        className="primary"
        to={`/youtube/planner?days=${period}&limit=${limit}&batch=1`}
      >
        <Sparkles />
        채널 기반 기획안 보기
      </Link>
    </section>
  );
}
