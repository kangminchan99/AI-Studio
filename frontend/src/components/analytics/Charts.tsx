import { useId, useState } from 'react';
import { Eye, Users, Clapperboard, TrendingUp } from 'lucide-react';
import {
  number,
  traffic,
  type Video,
  type Period,
} from '@/features/youtube/demo';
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
function Spark({ points }: { points: number[] }) {
  const id = useId();
  const line = smoothLine(points, 10, 96, 34);
  return (
    <svg className="spark" viewBox="0 0 96 36" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".23" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} d={line + ' L96 36 H0 Z'} />
      <path
        fill="none"
        strokeWidth="1.9"
        strokeLinecap="round"
        stroke="currentColor"
        d={line}
      />
    </svg>
  );
}

export function Kpis({ period, items }: { period: Period; items: Video[] }) {
  const data = traffic(period);
  const views = data.reduce((sum, d) => sum + d.short + d.long, 0);
  const cards = [
    {
      icon: Users,
      title: '구독자 수',
      value: '129,000',
      unit: '명',
      points: [2, 3, 2, 4, 5, 4, 6, 7, 6, 8, 7, 10],
      hint: '채널 전체',
    },
    {
      icon: Eye,
      title: '조회수',
      value: number(views),
      unit: '회',
      points: [2, 4, 3, 6, 4, 4, 6, 8, 6, 5, 8, 9],
      hint: '기간 내 전체 영상',
    },
    {
      icon: Clapperboard,
      title: '업로드 영상',
      value: items.length,
      unit: '개',
      points: [1, 2, 2, 5, 3, 4, 7, 6, 5, 8, 7, 9],
      hint: '롱폼 + 쇼츠',
    },
    {
      icon: TrendingUp,
      title: '아웃라이어',
      value: items.filter((v) => v.multiple >= 3).length,
      unit: '개',
      points: [2, 3, 2, 5, 3, 6, 4, 7, 6, 8, 7, 10],
      hint: '기준 조회수 3배 이상',
    },
  ];
  return (
    <div className="metrics">
      {cards.map(({ icon: Icon, title, value, unit, points, hint }) => (
        <article className="panel metric" key={title}>
          <div className="metric-label">
            <span>
              <Icon />
            </span>
            {title}
          </div>
          <div className="metric-number">
            {value}
            <small>{unit}</small>
          </div>
          <p>{hint}</p>
          <Spark points={points} />
        </article>
      ))}
    </div>
  );
}

export function Trend({ period }: { period: Period }) {
  const [metric, setMetric] = useState<'조회수' | '구독자 증가'>('조회수');
  const [cursor, setCursor] = useState<number | null>(null);
  const id = useId();
  const rows = traffic(period);
  const index = cursor !== null && cursor < rows.length ? cursor : null;
  const lines = [
    {
      title: '롱폼',
      color: 'var(--teal)',
      values: rows.map((d) =>
        metric === '조회수' ? d.long : Math.round(d.long / 535),
      ),
    },
    {
      title: '쇼츠',
      color: 'var(--purple)',
      values: rows.map((d) =>
        metric === '조회수' ? d.short : Math.round(d.short / 361),
      ),
    },
  ];
  const max = metric === '조회수' ? 120000 : 240;
  return (
    <section className="panel trend">
      <div className="between">
        <h3>채널 성장 추이</h3>
        <Tabs
          list={['조회수', '구독자 증가'] as const}
          value={metric}
          change={setMetric}
          label="차트 지표"
        />
      </div>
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
              rows.length - 1,
              Math.max(
                0,
                Math.round(
                  ((rows.length - 1) * (e.clientX - rect.left)) / rect.width,
                ),
              ),
            ),
          );
        }}
      >
        {[0, 1, 2, 3, 4].map((n) => (
          <div className="gridline" key={n} style={{ bottom: n * 25 + '%' }}>
            <span>
              {metric === '조회수' && n ? n * 3 + '만' : (max * n) / 4}
            </span>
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
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i}>
              {rows[Math.round((i * (rows.length - 1)) / 5)].date}
            </span>
          ))}
        </div>
        {index !== null && (
          <div
            className="cursor"
            style={{ left: (index / (rows.length - 1)) * 100 + '%' }}
          >
            <div className={'hint ' + (index >= rows.length / 2 ? 'flip' : '')}>
              <strong>{rows[index].date}</strong>
              {lines.map((l) => (
                <div key={l.title}>
                  {l.title} {number(l.values[index])}
                  {metric === '조회수' ? '회' : '명'}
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
  const longShare = Math.round((long / items.length) * 100);
  return (
    <section className="panel mix">
      <h3>업로드 형식 비율</h3>
      <div className="mix-inner">
        <div className="format-donut">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            {[
              [longShare, 0, 'var(--teal)'],
              [100 - longShare, longShare, 'var(--purple)'],
            ].map(([percent, offset, color]) => (
              <circle
                key={color}
                cx="60"
                cy="60"
                r="51"
                stroke={String(color)}
                strokeWidth="15"
                pathLength="100"
                strokeDasharray={`${Number(percent) - 0.7} 100`}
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
              <b>{i ? 100 - longShare : longShare}%</b>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
