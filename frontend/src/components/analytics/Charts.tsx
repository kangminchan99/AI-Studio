import { Help } from '@/components/analytics/Help';
import {
  BaselineHelp,
  SampleHelp,
} from '@/features/youtube/components/AnalysisHelp';
import { useId, useState } from 'react';
import { Eye, Users, Clapperboard, TrendingUp } from 'lucide-react';
import {
  number,
  traffic,
  type Video,
  type Period,
} from '@/features/youtube/data';
import { Tabs } from './Controls';

function smoothLine(
  values: number[],
  max: number,
  width: number,
  height: number,
) {
  const dx = width / (values.length - 1);
  const y = (i: number) => height - (height * values[i]) / max;
  return values
    .map((_, i) =>
      i === 0
        ? 'M0 ' + y(i)
        : `C${(i - 0.55) * dx} ${y(i - 1)} ${(i - 0.45) * dx} ${y(i)} ${i * dx} ${y(i)}`,
    )
    .join(' ');
}
export function Kpis({
  period,
  subscribers,
  items,
}: {
  subscribers: number | null;
  period: Period;
  items: Video[];
}) {
  const views = items.reduce((sum, v) => sum + v.views, 0);
  const cards = [
    {
      icon: Users,
      title: '구독자 수',
      value: subscribers === null ? '—' : number(subscribers),
      unit: subscribers === null ? '' : '명',
      hint: '채널 전체',
      help: (
        <Help label="구독자 수">
          이 채널이 조회 시점에 공개한 전체 구독자 수예요. 조회 기간을 바꿔도
          같은 값이 표시되며, 비공개인 경우에는 ‘—’로 표시해요.
        </Help>
      ),
    },
    {
      icon: Eye,
      title: '누적 조회수',
      value: number(views),
      unit: '회',
      hint: '기간 내 게시 영상의 누적 합계',
      help: (
        <Help label="누적 조회수">
          최근 {period}일에 게시된 분석 영상 {items.length}개의 공개 이후
          조회수를 모두 더했어요. 이 기간보다 먼저 올린 영상에서 발생한 조회수는
          포함하지 않아요.
        </Help>
      ),
    },
    {
      icon: Clapperboard,
      title: '분석 영상',
      value: items.length,
      unit: '개',
      hint: '롱폼 + 쇼츠',
      help: <SampleHelp label="분석 영상" period={period} />,
    },
    {
      icon: TrendingUp,
      title: '아웃라이어',
      value: items.filter((v) => v.multiple >= 3).length,
      unit: '개',
      hint: '기준 조회수 3배 이상',
      help: (
        <BaselineHelp label="아웃라이어">
          최근 {period}일에 게시된 영상 중 기준의 3배 이상 조회된 영상 수예요.
          3배는 이 대시보드에서 정한 기준이에요.
        </BaselineHelp>
      ),
    },
  ];
  return (
    <div className="metrics">
      {cards.map(({ icon: Icon, title, value, unit, hint, help }) => (
        <article className="panel metric" key={title}>
          <div className="metric-label">
            <span>
              <Icon />
            </span>
            {title}
            {help}
          </div>
          <div className="metric-number">
            {value}
            <small>{unit}</small>
          </div>
          <p>{hint}</p>
        </article>
      ))}
    </div>
  );
}

export function Trend({
  period,
  items,
  fetchedAt,
}: {
  period: Period;
  items: Video[];
  fetchedAt: string;
}) {
  const [metric, setMetric] = useState<'조회수' | '업로드 수'>('조회수');
  const [cursor, setCursor] = useState<number | null>(null);
  const id = useId();
  const rows = traffic(items, period, fetchedAt);
  const last = rows.length - 1;
  const position = (day: number) => (day / last) * 100 + '%';
  const tickCount = period === 7 ? 7 : 6;
  const ticks = Array.from({ length: tickCount }, (_, i) =>
    Math.round((i * last) / (tickCount - 1)),
  );
  const total = (group: Video[]) =>
    metric === '조회수'
      ? group.reduce((sum, v) => sum + v.views, 0)
      : group.length;
  const index = cursor !== null && cursor < rows.length ? cursor : null;
  const lines = [
    {
      title: '롱폼',
      color: 'var(--teal)',
      values: rows.map((d) => total(d.long)),
    },
    {
      title: '쇼츠',
      color: 'var(--purple)',
      values: rows.map((d) => total(d.short)),
    },
  ];
  const peak = Math.max(1, ...lines.flatMap((l) => l.values));
  const step = 10 ** Math.max(0, Math.floor(Math.log10(peak / 4)));
  const max = 4 * step * Math.ceil(peak / (4 * step));
  const axisFormat = new Intl.NumberFormat('ko-KR', {
    notation: 'compact',
    maximumFractionDigits: 2,
  });
  return (
    <section className="panel trend">
      <div className="between">
        <h3>
          게시일별 성과
          <Help label="게시일별 성과">
            {metric === '조회수'
              ? '날짜마다 그날 올린 영상들의 현재 누적 조회수를 더해요. 예를 들어 같은 날 올린 두 롱폼이 지금까지 각각 1만 회, 2만 회 조회됐다면 그날 롱폼은 3만 회로 표시돼요.'
              : '한국 시간으로 그날 공개한 분석 영상이 몇 개인지 롱폼과 쇼츠로 나눠 세어요.'}{' '}
            해당 형식의 영상이 없는 날은 0으로 표시해요.
          </Help>
        </h3>
        <Tabs
          list={['조회수', '업로드 수'] as const}
          value={metric}
          change={setMetric}
          label="차트 지표"
        />
      </div>
      <p className="insight-note">
        {metric === '조회수'
          ? '해당 날짜에 게시된 영상의 현재 누적 조회수 합계'
          : '해당 날짜에 게시된 분석 대상 영상 수'}
      </p>
      <div className="legend">
        {lines.map((l) => (
          <span key={l.title}>
            <i style={{ background: l.color }} />
            {l.title}
          </span>
        ))}
      </div>
      <div
        className="plot"
        onPointerLeave={() => setCursor(null)}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setCursor(
            Math.min(
              last,
              Math.max(
                0,
                Math.round((last * (e.clientX - rect.left)) / rect.width),
              ),
            ),
          );
        }}
      >
        {[0, 1, 2, 3, 4].map((n) => (
          <div className="gridline" key={n} style={{ bottom: n * 25 + '%' }}>
            <span>{axisFormat.format((max * n) / 4)}</span>
          </div>
        ))}
        <svg
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
          role="img"
          aria-label={`최근 ${period}일 롱폼 및 쇼츠 ${metric}`}
        >
          {lines.map((l, i) => {
            const line = smoothLine(l.values, max, 600, 180);
            return (
              <g key={l.title}>
                <defs>
                  <linearGradient id={id + i} x2="0" y2="1">
                    <stop stopColor={l.color} stopOpacity=".2" />
                    <stop offset="1" stopColor={l.color} stopOpacity="0.01" />
                  </linearGradient>
                </defs>
                <path d={line + ' L600 180 H0 Z'} fill={`url(#${id + i})`} />
                <path
                  d={line}
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                  strokeWidth="2.6"
                  stroke={l.color}
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </svg>
        <div className="axis">
          {ticks.map((day) => (
            <span
              key={day}
              style={{ left: position(day) }}
              onPointerMove={(event) => {
                event.stopPropagation();
                setCursor(day);
              }}
            >
              {rows[day].date}
            </span>
          ))}
        </div>
        {index !== null && (
          <div className="cursor" style={{ left: position(index) }}>
            <div className={'hint ' + (index >= rows.length / 2 ? 'flip' : '')}>
              <strong>{rows[index].date}</strong>
              {lines.map((l) => (
                <div key={l.title}>
                  {l.title} {number(l.values[index])}
                  {metric === '조회수' ? '회' : '개'}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function Mix({ items }: { items: Video[] }) {
  const long = items.filter((v) => v.format === '롱폼').length;
  const longShare = items.length ? Math.round((long / items.length) * 100) : 0;
  const shortShare = items.length ? 100 - longShare : 0;
  return (
    <section className="panel mix">
      <h3>
        롱폼·쇼츠 업로드 비율
        <Help label="롱폼·쇼츠 업로드 비율">
          선택한 기간에 올린 영상 개수로 계산해요. 조회수가 많아도 영상 한
          편으로 세어요.
          {items.length > 0 && (
            <p>
              총 {items.length}개 중 롱폼 {long}개({longShare}%), 쇼츠{' '}
              {items.length - long}개({shortShare}%)예요.
            </p>
          )}
        </Help>
      </h3>
      <div className="mix-inner">
        <div className="format-donut">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            {[
              [longShare, 0, 'var(--teal)'],
              [shortShare, longShare, 'var(--purple)'],
            ].map(([percent, offset, color]) => (
              <circle
                key={color}
                cx="60"
                cy="60"
                r="51"
                stroke={String(color)}
                strokeWidth="15"
                pathLength="100"
                strokeDasharray={`${Math.max(0, Number(percent) - 0.7)} 100`}
                strokeDashoffset={-Number(offset)}
                fill="none"
              />
            ))}
          </svg>
          <div>
            <small>전체 영상</small>
            <strong>
              {items.length}
              <em>개</em>
            </strong>
          </div>
        </div>
        <div className="mix-legend">
          {['롱폼', '쇼츠'].map((label, i) => (
            <div key={label}>
              <span>
                <i />
                {label}
              </span>
              <span>{i ? items.length - long : long}개</span>
              <b>{i ? shortShare : longShare}%</b>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
