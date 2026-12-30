import { Help } from '@/components/analytics/Help';
import {
  SampleHelp,
  BaselineHelp,
} from '@/features/youtube/components/AnalysisHelp';
import { useYoutube } from '../api';
import { ChannelInsights } from '../components/Insights';
import { useState } from 'react';
import { Search, ArrowDownWideNarrow } from 'lucide-react';
import {
  formats,
  number,
  median,
  topics,
  commentCounts,
  selectVideos,
  type Period,
  type Format,
} from '../data';
import { PageTitle, PeriodPicker, Tabs } from '@/components/analytics/Controls';
import { VideoTable } from '@/components/analytics/VideoTable';

export default function ChannelPage() {
  const [period, setPeriod] = useState<Period>(30);
  const [format, setFormat] = useState<Format>('전체');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('최신순');
  const { videos, channel } = useYoutube();
  const items = selectVideos(videos, period, format);
  const byTopic = [...topics, '기타']
    .map((topic) => {
      const group = items.filter((v) => v.topic === topic);
      return {
        topic,
        count: group.length,
        views: median(group.map((v) => v.views)),
      };
    })
    .sort((a, b) => b.views - a.views);
  const results = items
    .filter((v) => (v.title + v.topic).includes(query.trim()))
    .sort((a, b) =>
      sort === '최신순'
        ? b.publishedAt.localeCompare(a.publishedAt)
        : b.views - a.views,
    );
  return (
    <div className="stack">
      <PageTitle
        title={channel.title}
        help={<SampleHelp label="채널 분석 범위" period={period} />}
        subtitle="업로드 목록 최대 100개 중 선택한 기간에 게시한 영상의 누적 성과입니다."
      >
        <div className="inline-row wrap">
          <Tabs
            label="영상 형식"
            list={formats}
            value={format}
            change={setFormat}
          />
          <PeriodPicker period={period} onChange={setPeriod} />
        </div>
      </PageTitle>
      <div className="two-col">
        <section className="panel pad">
          <h3>
            형식별 성과
            <Help label="형식별 성과">
              최근 {period}일의 롱폼과 쇼츠를 나란히 비교해요. 상단에서 한
              형식만 골라도 이 표에는 두 형식을 모두 보여줘요.
            </Help>
          </h3>
          <p className="insight-note">
            두 형식을 함께 비교합니다. 댓글 비공개 영상은 평균에서 제외합니다.
          </p>
          <div className="compare">
            <div>
              <span>
                영상 형식
                <Help label="영상 형식">
                  영상 길이와 플레이어 비율을 사용해 롱폼과 쇼츠를 추정해요.
                  라이브와 형식이 불확실한 영상은 제외해요.
                </Help>
              </span>
              <span className="tag">롱폼</span>
              <span className="tag short">쇼츠</span>
            </div>
            {[
              '게시 영상',
              '조회수 중앙값',
              '영상당 평균 댓글',
              '3배 이상 비율',
            ].map((label, i) => (
              <div key={label}>
                <span>
                  {label}
                  {label === '3배 이상 비율' ? (
                    <BaselineHelp label={label}>
                      이 기간에 3배 이상인 영상 수를 같은 기간의 해당 형식 전체
                      편수로 나눠 백분율로 표시해요.
                    </BaselineHelp>
                  ) : (
                    <Help label={label}>
                      {label === '게시 영상'
                        ? '수집한 영상 중 선택 기간에 공개된 분석 대상 영상 수예요. 표의 각 열은 해당 형식만 세어요.'
                        : label === '조회수 중앙값'
                          ? '선택 기간에 올린 영상의 누적 조회수를 작은 순서대로 세웠을 때 가운데 값이에요. 짝수면 가운데 두 값의 평균이에요. 이 값은 기간에 따라 바뀌며 아웃라이어 판정에는 기간 필터를 적용하기 전의 중앙값을 써요.'
                          : '댓글 수가 공개된 영상의 댓글 합계를 해당 영상 수로 나눠 정수로 반올림해요. 0개인 영상도 포함하고, 공개된 통계가 없으면 ‘—’로 표시해요.'}
                    </Help>
                  )}
                </span>
                {(['롱폼', '쇼츠'] as const).map((kind) => {
                  const group = selectVideos(videos, period, kind);
                  if (!group.length)
                    return <b key={kind}>{i === 0 ? '0개' : '—'}</b>;
                  const comments = commentCounts(group);
                  const values = [
                    group.length + '개',
                    number(median(group.map((v) => v.views))) + '회',
                    comments.length
                      ? number(
                          Math.round(
                            comments.reduce((s, c) => s + c, 0) /
                              comments.length,
                          ),
                        ) + '개'
                      : '—',
                    Math.round(
                      (group.filter((v) => v.multiple >= 3).length /
                        group.length) *
                        100,
                    ) + '%',
                  ];
                  return <b key={kind}>{values[i]}</b>;
                })}
              </div>
            ))}
          </div>
        </section>
        <section className="panel pad">
          <div className="between">
            <h3>
              주제별 조회수 중앙값
              <Help label="주제별 조회수 중앙값">
                선택 기간과 형식에 맞는 영상을 제목·태그로 분류하고, 각 주제의
                조회수를 정렬해 가운데 값을 구해요. 주제 옆 숫자는 영상 수예요.
                키워드가 맞지 않으면 ‘기타’에 포함해요.
              </Help>
            </h3>
            <span className="insight-note">
              {format} · {items.length}개
            </span>
          </div>
          <div className="topic-bars">
            {byTopic.map(({ topic, count, views }) => (
              <div key={topic}>
                <span>
                  {topic} <small>{count}</small>
                </span>
                <div>
                  <i
                    style={{
                      width: (100 * views) / (byTopic[0].views || 1) + '%',
                    }}
                  />
                </div>
                <b>{count ? number(views) : '–'}</b>
              </div>
            ))}
          </div>
        </section>
      </div>
      <ChannelInsights items={items} format={format} period={period} />
      <section className="panel">
        <div className="panel-head between">
          <h3>
            {format} 영상 <b>{results.length}</b>
            <Help label="영상 목록">
              선택한 기간과 형식에 따라 목록이 바뀌어요. 제목이나 주제를
              검색하면 이 목록만 좁혀지고, 위의 통계는 그대로 유지돼요.
            </Help>
          </h3>
          <div className="filters">
            <label className="control">
              <Search />
              <input
                placeholder="제목 또는 주제 검색"
                aria-label="영상 검색"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label className="control">
              <ArrowDownWideNarrow />
              <select
                aria-label="정렬"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option>최신순</option>
                <option>조회수순</option>
              </select>
            </label>
          </div>
        </div>
        <VideoTable
          key={[period, format, query, sort].join('/')}
          items={results}
        />
      </section>
    </div>
  );
}
