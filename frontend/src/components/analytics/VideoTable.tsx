import { useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Search,
  Droplets,
  Scissors,
  Pill,
  ScanFace,
  ShoppingBag,
} from 'lucide-react';
import { dateAt, number, type Video } from '@/features/youtube/demo';
import { Dialog } from './Controls';

export function Cover({ video }: { video: Video }) {
  const Icon = [ShoppingBag, Pill, Scissors, Droplets, ScanFace][video.id % 5];
  return (
    <div aria-hidden="true" className={'cover art-' + (video.id % 5)}>
      <span>
        {video.line1}
        <br />
        <b>{video.line2}</b>
      </span>
      <Icon strokeWidth={1.4} />
      <small>{video.duration}</small>
    </div>
  );
}

function Detail({ v, close }: { v: Video; close: () => void }) {
  return (
    <Dialog title="영상 상세" close={close}>
      <div className="detail">
        <Cover video={v} />
        <div className="between">
          <span className="sub">
            {v.format} · {v.topic} · {dateAt(v.age, true)}
          </span>
          <strong className="score">{v.multiple.toFixed(1)}×</strong>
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
              <strong>{number(+val)}</strong>
            </div>
          ))}
        </div>
        <p className="sub">
          이 영상의 조회수는 {number(v.views)}회로, 같은 형식의 비교군 중앙값{' '}
          {number(v.baseline)}회의 {v.multiple.toFixed(1)}배입니다.
        </p>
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
                <th>영상</th>
                <th>형식</th>
                <th>조회수</th>
                <th>{top ? '성과 배수' : '기준 대비'}</th>
                <th>게시일</th>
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
                  <td>{dateAt(v.age, true)}</td>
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
      {selected && <Detail v={selected} close={() => setSelected(null)} />}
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
