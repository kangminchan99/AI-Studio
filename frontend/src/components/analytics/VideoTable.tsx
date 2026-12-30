import { Help } from '@/components/analytics/Help';
import { BaselineHelp } from '@/features/youtube/components/AnalysisHelp';
import { useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Search,
} from 'lucide-react';
import {
  videoDate,
  durationText,
  number,
  type Video,
} from '@/features/youtube/data';
import { Dialog } from './Controls';

export function Cover({ video }: { video: Video }) {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <div aria-hidden="true" className="cover">
      {video.thumbnail && failed !== video.thumbnail ? (
        <img
          src={video.thumbnail}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(video.thumbnail)}
        />
      ) : (
        <span>{video.format}</span>
      )}
      <small>{durationText(video.durationSeconds)}</small>
    </div>
  );
}

function Detail({
  v,
  close,
  threshold,
}: {
  v: Video;
  close: () => void;
  threshold: number;
}) {
  return (
    <Dialog title="영상 상세" close={close}>
      <div className="detail">
        <Cover video={v} />
        <div className="between">
          <span className="sub">
            {v.format} · {v.topic} · {videoDate(v)}
          </span>
          <div>
            <strong className="score">{v.multiple.toFixed(1)}×</strong>
            <BaselineHelp label="이 영상의 성과 배수" limit={threshold}>
              {number(v.views)}회 ÷ {number(v.baseline)}회 ≈{' '}
              {v.multiple.toFixed(2)}배예요. 반올림 전 값으로 {threshold}배
              이상인지 판정해요.
            </BaselineHelp>
          </div>
        </div>
        <h3>{v.title}</h3>
        <div className="detail-metrics">
          {[
            ['조회수', v.views],
            ['좋아요', v.likes],
            ['댓글', v.comments],
          ].map(([name, val]) => (
            <div key={name}>
              <small>{name}</small>
              <strong>{val === null ? '—' : number(+val)}</strong>
            </div>
          ))}
        </div>
        <p className="sub">
          이 영상의 조회수는 {number(v.views)}회로, 같은 형식의 비교군 중앙값{' '}
          {number(v.baseline)}회의 {v.multiple.toFixed(1)}배입니다.
        </p>
        <a
          className="text-link original-link"
          href={`https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          YouTube에서 원본 보기 <ArrowRight />
        </a>
        <Link className="primary" to={`/youtube/planner?video=${v.id}`}>
          <Sparkles />이 영상으로 기획
        </Link>
      </div>
    </Dialog>
  );
}

export function VideoTable({
  items,
  top = false,
  threshold = 3,
}: {
  items: Video[];
  top?: boolean;
  threshold?: number;
}) {
  const [selected, setSelected] = useState<Video | null>(null);
  const [page, setPage] = useState(0);
  const total = Math.ceil(items.length / 8);
  const offset = Math.min(page, Math.max(0, total - 1)) * 8;
  return (
    <>
      {items.length ? (
        <div className="table-scroll">
          <table className="video-table">
            <thead>
              <tr>
                <th>
                  영상
                  <Help label="영상">
                    영상 제목을 누르면 공개 조회수와 좋아요, 댓글 수, 비교
                    기준을 볼 수 있어요. 공개되지 않은 수치는 ‘—’로 표시해요.
                  </Help>
                </th>
                <th>
                  형식
                  <Help label="영상 형식">
                    영상 길이와 플레이어의 가로세로 비율로 추정해요.
                    가로형이거나 3분을 넘으면 롱폼으로 봐요. 2024년 10월 15일
                    이후 게시된 3분 이하 세로·정사각형 영상은 쇼츠로 봐요. 실제
                    분류와 다를 수 있어요.
                  </Help>
                </th>
                <th>
                  조회수
                  <Help label="조회수">
                    영상 공개 이후 데이터를 불러온 시점까지 쌓인 조회수예요.
                    게시 시기가 다르면 조회수가 쌓인 기간도 달라요.
                  </Help>
                </th>
                <th>
                  {top ? '성과 배수' : '기준 대비'}
                  <BaselineHelp
                    label={top ? '성과 배수' : '기준 대비'}
                    limit={threshold}
                  >
                    1배면 중앙값과 같고 2배면 두 배예요. 반올림 전 배수가{' '}
                    {threshold} 이상인 영상에 색을 표시해요.
                  </BaselineHelp>
                </th>
                <th>
                  게시일
                  <Help label="게시일">
                    YouTube가 제공한 영상 공개 시각을 한국 시간으로 바꾼
                    날짜예요.
                  </Help>
                </th>
                <th aria-label="상세 보기" />
              </tr>
            </thead>
            <tbody>
              {items.slice(offset, offset + 8).map((v) => (
                <tr key={v.id} onClick={() => setSelected(v)}>
                  <td>
                    <button className="video-title" aria-label={v.title}>
                      {top && <em>{items.indexOf(v) + 1}</em>}
                      <Cover video={v} />
                      <span>{v.title}</span>
                    </button>
                  </td>
                  <td>
                    <span className={v.format === '롱폼' ? 'tag' : 'tag short'}>
                      {v.format}
                    </span>
                  </td>
                  <td>{number(v.views)}</td>
                  <td>
                    <b className={v.multiple >= threshold ? 'score' : ''}>
                      {v.multiple.toFixed(1)}×
                    </b>
                  </td>
                  <td>{videoDate(v)}</td>
                  <td>
                    <ChevronRight />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty">
          <Search />
          조건에 맞는 영상이 없습니다.
        </div>
      )}
      {total > 1 && (
        <div className="pager">
          <button
            className="icon-btn"
            aria-label="이전 페이지"
            disabled={offset === 0}
            onClick={() => setPage(offset / 8 - 1)}
          >
            <ChevronLeft />
          </button>
          <span>
            {offset / 8 + 1} / {total}
          </span>
          <button
            className="icon-btn"
            aria-label="다음 페이지"
            disabled={offset + 8 >= items.length}
            onClick={() => setPage(offset / 8 + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
      {selected && (
        <Detail
          threshold={threshold}
          v={selected}
          close={() => setSelected(null)}
        />
      )}
    </>
  );
}

export function PlanLink() {
  return (
    <Link className="text-link" to="/youtube/planner">
      기획안 만들기 <ArrowRight />
    </Link>
  );
}
