import { Help } from '@/components/analytics/Help';
import { BaselineHelp } from '@/features/youtube/components/AnalysisHelp';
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
import {
  commentCounts,
  median,
  number,
  type Format,
  type Period,
  type Video,
} from '../data';
import { dimensions, groups, thresholds, type Dimension } from '../analysis';

const explanations: Record<Dimension, string> = {
  키워드:
    '제목에서 먼저 찾고, 일치하는 단어가 없으면 태그를 살펴봐요. 영상마다 대표 키워드 하나를 정하고, 단서가 없으면 미분류로 표시해요.',
  '제목 유형':
    '제목에 숫자가 있으면 숫자형, 그다음 물음표가 있으면 질문형, ‘vs’나 ‘비교’가 있으면 비교형, 나머지는 설명형으로 분류해요.',
  '제목 길이':
    '공백과 기호를 포함한 제목 길이를 20자 미만, 20~39자, 40자 이상으로 나눠요.',
  '영상 길이':
    '쇼츠는 40초를 기준으로 나눠요. 롱폼은 10분 미만, 10분 이상 13분 미만, 13분 이상으로 나눠요.',
  '게시 요일':
    '영상을 공개한 한국 시각을 기준으로 요일을 구해요. 그 요일에 게시한 영상의 누적 성과를 비교해요.',
  시간대:
    '한국 시간 기준으로 영상을 공개한 시각을 한 시간 단위로 묶어요. 예를 들어 오후 6시 45분에 올린 영상은 18시로 집계해요.',
};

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
          <Help label="콘텐츠 특성별 성과">
            선택한 특성으로 영상을 묶고, 각 그룹에서 성과 배수의 중앙값이 큰
            순서로 정렬해요. 같은 그룹의 영상 수가 적으면 결과가 크게 달라질 수
            있어요.
          </Help>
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
        성과 배수는 수집한 전체 영상의 형식별 조회수 중앙값을 기준으로
        계산합니다. 항목을 누르면 해당 영상이 열립니다.
      </p>
      <div className="insight-row insight-label">
        <span>
          {key}
          <Help label={key}>{explanations[key]}</Help>
        </span>
        <span>
          성과 배수 중앙값
          <Help label="성과 배수 중앙값">
            먼저 영상마다 누적 조회수를 같은 채널·같은 형식의 전체 표본
            중앙값으로 나눠요. 이 배수들을 그룹별로 정렬한 뒤 가운데 값을
            표시해요.
          </Help>
        </span>
        <span>
          조회수 중앙값
          <Help label="그룹 조회수 중앙값">
            그룹 안의 영상 조회수를 정렬한 뒤 가운데 값을 표시해요. 영상이 짝수
            개면 가운데 두 값의 평균을 써요.
          </Help>
        </span>
        <span>
          3배 이상 / 전체
          <BaselineHelp label="3배 이상 / 전체">
            왼쪽은 3배 이상인 영상 수, 오른쪽은 이 그룹에 포함된 전체 영상
            수예요.
          </BaselineHelp>
        </span>
      </div>
      {list.map((g) => (
        <button key={g.name} className="insight-row" onClick={() => select(g)}>
          <strong>{g.name}</strong>
          <span className="scale-bar">
            <i>
              <span
                style={{ width: (100 * g.mid) / (list[0].mid || 1) + '%' }}
              />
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
          주제와 키워드는 제목·태그에서 추정하며 게시 시각은 한국 기준입니다.
          영상 수가 적은 항목은 참고용으로만 보세요.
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
          <Help label={format + ' 성과 패턴'}>
            {format} 중 {limit}배 미만인 일반 영상과 {limit}배 이상인
            아웃라이어를 비교해요. 각 열에서 가장 흔한 특성을 보여주며 괄호는
            해당 영상 수예요. 최다 빈도가 같으면 동률로 표시해요.
          </Help>
        </h3>
        <span className="insight-note">
          {hit.length} / {all.length}개 달성
        </span>
      </div>
      <div className="compare">
        <div>
          <span>
            영상 그룹
            <BaselineHelp label={format + ' 영상 그룹'} limit={limit}>
              선택한 기간의 {format} {all.length}개를 기준에 따라 두 그룹으로
              나눴어요. 그룹 이름을 누르면 해당 영상을 볼 수 있어요.
            </BaselineHelp>
          </span>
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
            <span>
              {key}
              <Help label={key}>{explanations[key]}</Help>
            </span>
            {rows.map((g, i) => (
              <b key={i}>{pattern(g, key, limit)}</b>
            ))}
          </div>
        ))}
        <div>
          <span>
            댓글 중앙값
            <Help label="댓글 중앙값">
              각 그룹에서 댓글 수가 공개된 영상만 정렬해 가운데 댓글 수를
              표시해요. 댓글이 0개인 영상은 포함해요.
            </Help>
          </span>
          {rows.map((g, i) => (
            <b key={i}>
              {commentCounts(g).length
                ? number(median(commentCounts(g))) + '개'
                : '—'}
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
        <h3>
          다음 영상은 어떤 주제로 만들까요?
          <Help label="채널 기반 기획">
            현재 기간과 {limit}배 기준을 기획 화면에 적용해요. 지금 한 형식만
            보고 있어도 채널의 롱폼과 쇼츠를 모두 사용해요.
          </Help>
        </h3>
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
