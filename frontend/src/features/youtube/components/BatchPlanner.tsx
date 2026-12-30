import { Help } from '@/components/analytics/Help';
import { BaselineHelp } from '@/features/youtube/components/AnalysisHelp';
import { useYoutube } from '../api';
import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FilePenLine,
  Sparkles,
  ChevronRight,
  Clapperboard,
  Smartphone,
} from 'lucide-react';
import { PeriodPicker, Tabs } from '@/components/analytics/Controls';
import { Cover } from '@/components/analytics/VideoTable';
import { selectVideos, type Period, type Video } from '../data';
import { buildPlans, sections, textFor, type Plan } from '../plans';
import { LimitPicker } from './Insights';

function download(text: string, name: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: 'text/plain;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name + '.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const idOf = (p: Plan) => p.format + p.topic;
function PlanResults({ plans }: { plans: Plan[] }) {
  const { channel } = useYoutube();
  const [format, setFormat] = useState<Video['format']>('롱폼');
  const [index, setIndex] = useState(0);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState('');
  const options = plans.filter((p) => p.format === format);
  const current = options[index];
  const id = idOf(current);
  const content = (p: Plan) => edits[idOf(p)] ?? textFor(p);
  const value = content(current);
  function pick(f: Video['format'], i: number) {
    setFormat(f);
    setIndex(i);
    setEditing(false);
    setMessage('');
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setMessage('복사 완료');
    } catch {
      setEditing(true);
      setMessage('편집 영역에서 직접 복사해 주세요.');
    }
  }
  return (
    <>
      <div className="between wrap">
        <div>
          <h3>
            추천 기획안 <b>10개</b>
            <Help label="추천 기획안">
              형식별로 아웃라이어가 많은 주제를 먼저 보여주고, 동률이면 주제별
              성과 배수 중앙값을 비교해요. ‘기타’ 영상은 다섯 주제의 순위에서
              제외해요. 순위는 제작을 검토할 순서예요.
            </Help>
          </h3>
          <p className="sub">
            롱폼과 쇼츠 각각 아웃라이어가 많은 주제부터 추천합니다. 동률이면
            성과 배수 중앙값을 비교합니다.
          </p>
        </div>
        <button
          className="control"
          disabled={plans.some((p) => !content(p).trim())}
          onClick={() =>
            download(
              channel.title +
                ' · 템플릿 기획안\n\n' +
                plans.map(content).join('\n\n─────────────\n\n'),
              '채널 기획안 10개',
            )
          }
        >
          <Download />
          전체 TXT 저장
        </button>
      </div>
      <div className="split plan-split">
        <section className="panel pad plan-menu">
          <Tabs
            label="추천 형식"
            list={['롱폼', '쇼츠'] as const}
            value={format}
            change={(f) => pick(f, 0)}
          />
          {options.map((p, i) => (
            <button
              key={p.topic}
              className="plan-choice"
              aria-pressed={i === index}
              onClick={() => pick(format, i)}
            >
              <span className="plan-index">{p.rank}</span>
              <span>
                <span className="insight-note">
                  {p.topic} ·{' '}
                  {p.hits ? '기준 달성 ' + p.hits + '개' : '탐색 제안'}
                  {idOf(p) in edits ? ' · 편집됨' : ''}
                </span>
                <strong>{p.title}</strong>
              </span>
              <ChevronRight />
            </button>
          ))}
        </section>
        <section className="panel pad plan-detail">
          <div className="between wrap">
            <div className="inline-row">
              <span className={format === '롱폼' ? 'tag' : 'tag short'}>
                {format} {current.rank}순위
              </span>
              <strong>{current.topic}</strong>
            </div>
            <div className="inline-row">
              <button
                className="icon-btn"
                aria-label="기획안 복사"
                disabled={!value.trim()}
                onClick={copy}
              >
                {message === '복사 완료' ? <Check /> : <Copy />}
              </button>
              <button
                className="control"
                onClick={() => {
                  setEditing(!editing);
                  setMessage('');
                }}
              >
                {editing ? <Check /> : <FilePenLine />}
                {editing ? '편집 완료' : '편집'}
              </button>
            </div>
          </div>
          {editing ? (
            <textarea
              aria-label="선택한 기획안 편집"
              value={value}
              onChange={(e) => {
                setEdits({ ...edits, [id]: e.target.value });
                setMessage('');
              }}
            />
          ) : id in edits ? (
            <div className="edited-plan">
              {value.trim() ||
                '내용이 비어 있습니다. 편집에서 기획안을 작성해 주세요.'}
            </div>
          ) : (
            <>
              <h3>{current.title}</h3>
              <dl>
                {sections(current).map(([title, body], i) => (
                  <div key={title} className={i === 1 ? 'plan-reference' : ''}>
                    {i === 1 && current.ref && <Cover video={current.ref} />}
                    <div>
                      <dt>
                        {title}
                        {i === 0 && (
                          <Help label="추천 근거">
                            선택한 기간에 같은 형식과 주제로 올린 영상 중 기준을
                            충족한 편수와 성과 배수 중앙값을 보여줘요.
                          </Help>
                        )}
                        {i === 1 && (
                          <Help label="참고 영상">
                            같은 형식·주제에서 배수가 가장 높은 영상을 골라요.
                            선택 기간에 해당 영상이 없으면 수집한 영상 중 기간
                            밖 사례도 찾아봐요.
                          </Help>
                        )}
                        {title === '검증 방법' && (
                          <Help label="검증 방법">
                            다음 영상을 게시한 뒤 확인할 지표예요. 현재 수집한
                            누적 조회수만으로는 게시 직후의 성과를 알 수 없으니
                            같은 경과 시점의 기록을 따로 비교해 주세요.
                          </Help>
                        )}
                      </dt>
                      <dd>{body}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </>
          )}
          <div className="between wrap plan-actions">
            <span className="insight-note" role="status">
              {message || '페이지를 나가기 전에 저장해 주세요.'}
            </span>
            <button
              className="control"
              disabled={!value.trim()}
              onClick={() =>
                download(value, format + ' ' + current.topic + ' 기획안')
              }
            >
              <Download />
              TXT 저장
            </button>
          </div>
        </section>
      </div>
    </>
  );
}

export function BatchPlanner({
  initial,
}: {
  initial: { period: Period; limit: number; open: boolean };
}) {
  const [period, setPeriod] = useState(initial.period);
  const [limit, setLimit] = useState(initial.limit);
  const [open, setOpen] = useState(initial.open);
  const { videos, channel } = useYoutube();
  const long = buildPlans(videos, period, limit, '롱폼');
  const short = buildPlans(videos, period, limit, '쇼츠');
  return (
    <div className="stack">
      <section className="panel pad">
        <div className="between wrap">
          <div>
            <h3>
              채널 분석 기반 기획
              <BaselineHelp label="채널 분석 기반 기획" limit={limit}>
                최근 {period}일의 성과로 다섯 주제의 순위를 정해요. 기준을
                충족한 영상이 없는 주제는 ‘탐색 제안’으로 표시해요.
              </BaselineHelp>
            </h3>
            <p className="sub">{channel.title} · 롱폼 5개와 쇼츠 5개</p>
          </div>
          {open ? (
            <div className="inline-row wrap">
              <span className="insight-note">
                최근 {period}일 · {limit}배 이상
              </span>
              <button
                className="control"
                onClick={() => {
                  if (
                    window.confirm(
                      '조건을 다시 선택하면 현재 기획안과 편집 내용이 초기화됩니다. 계속할까요?',
                    )
                  )
                    setOpen(false);
                }}
              >
                조건 변경
              </button>
            </div>
          ) : (
            <div className="inline-row wrap">
              <PeriodPicker period={period} onChange={setPeriod} />
              <LimitPicker limit={limit} change={setLimit} />
            </div>
          )}
        </div>
        {!open && (
          <>
            <div className="two-col preview-plans">
              {[long, short].map((rows) => {
                const p = rows[0],
                  Icon = p.format === '롱폼' ? Clapperboard : Smartphone;
                return (
                  <div key={p.format}>
                    <div className="between">
                      <strong className="inline-row">
                        <Icon />
                        {p.format} 5개
                      </strong>
                      <span className="insight-note">
                        분석 영상{' '}
                        {selectVideos(videos, period, p.format).length}개
                      </span>
                    </div>
                    <h3>{p.title}</h3>
                    <p className="sub">{p.reason}</p>
                  </div>
                );
              })}
            </div>
            <div className="between wrap">
              <p className="sub">
                기준을 충족한 영상이 없는 주제는 탐색 제안으로 표시합니다.
              </p>
              <button className="primary" onClick={() => setOpen(true)}>
                <Sparkles />
                채널 분석 기반 기획안 생성
              </button>
            </div>
          </>
        )}
      </section>
      {open && <PlanResults plans={[...long, ...short]} />}
    </div>
  );
}
