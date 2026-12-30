import { ChannelInsights } from '../components/Insights';
import { useState } from 'react';
import { Search, ArrowDownWideNarrow } from 'lucide-react';
import {
  formats,
  number,
  median,
  topics,
  selectVideos,
  type Period,
  type Format,
} from '../demo';
import { PageTitle, PeriodPicker, Tabs } from '@/components/analytics/Controls';
import { VideoTable } from '@/components/analytics/VideoTable';

export default function ChannelPage() {
  const [period, setPeriod] = useState<Period>(30);
  const [format, setFormat] = useState<Format>('전체');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('최신순');
  const items = selectVideos(period, format);
  const byTopic = topics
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
    .sort((a, b) => (sort === '최신순' ? a.age - b.age : b.views - a.views));
  return (
    <div className="stack">
      <PageTitle
        title="이건민의 풍성한 이야기"
        subtitle="선택한 기간에 게시한 영상의 누적 성과입니다."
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
          <h3>형식별 성과</h3>
          <div className="compare">
            <div>
              <span>영상 형식</span>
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
                <span>{label}</span>
                {(['롱폼', '쇼츠'] as const).map((kind) => {
                  const group = selectVideos(period, kind);
                  const values = [
                    group.length + '개',
                    number(median(group.map((v) => v.views))) + '회',
                    Math.round(
                      group.reduce((s, v) => s + v.comments, 0) / group.length,
                    ) + '개',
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
            <h3>주제별 조회수 중앙값</h3>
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
                    style={{ width: (100 * views) / byTopic[0].views + '%' }}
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
