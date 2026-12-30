import { Help } from '@/components/analytics/Help';
import { useYoutube } from '../api';
import { BatchPlanner } from '../components/BatchPlanner';
import { readFilters } from '../analysis';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Copy,
  Check,
  Download,
  Sparkles,
  ChevronDown,
  FilePenLine,
} from 'lucide-react';
import { PageTitle, Tabs } from '@/components/analytics/Controls';
import { Cover } from '@/components/analytics/VideoTable';
import { type Video } from '../data';

function outline(video: Video, idea: string, short: boolean, audience: string) {
  const topic = idea.trim() || video.topic;
  return short
    ? `제목
${topic}, 이 차이 알고 계셨나요?

첫 장면 · 0~3초
두 가지 상황을 나란히 보여주며 “어떤 쪽이 내 상황과 비슷한가요?”라고 묻습니다.

비교 · 3~22초
주요 시청자 · ${audience}
‘${video.title}’에서 질문 하나를 골라, 확인할 조건 두 가지를 화면에 표시합니다.

마무리 · 22~30초
“가장 궁금한 점을 댓글에 남겨 주세요.” 자막으로 다음 편을 예고합니다.`
    : `제목
${topic}, 선택 전에 확인할 3가지

썸네일 문구
${topic} · 무엇이 다를까?

오프닝 · 0:00
주요 시청자 · ${audience}
“${topic}에 대해 무엇부터 확인해야 할까요?”

본문 · 0:30
1. ‘${video.title}’에서 다룬 주제를 짧게 소개합니다.
2. 흔히 헷갈리는 두 상황을 같은 조건에서 비교합니다.
3. 시청자가 남긴 질문 세 가지를 전문가에게 묻습니다.

마무리 · 5:00
오늘 확인한 기준을 한 화면에 요약하고 다음 영상의 주제를 예고합니다.`;
}

export default function PlannerPage() {
  const [params] = useSearchParams();
  const [mode, setMode] = useState<'채널 기반' | '개별 영상'>(
    params.has('video') ? '개별 영상' : '채널 기반',
  );
  return (
    <div className="stack">
      <PageTitle
        title="AI 콘텐츠 기획"
        help={
          <Help label="AI 콘텐츠 기획">
            채널 기반에서는 분석 결과로 기획 템플릿의 순위를 정해요. 개별
            영상에서는 참고 영상과 입력한 조건으로 초안을 만들어요. 외부 AI는
            호출하지 않아요.
          </Help>
        }
        subtitle="채널 영상의 성과와 기획 템플릿을 사용합니다. 외부 AI는 호출하지 않습니다."
      >
        <Tabs
          label="기획 방식"
          list={['채널 기반', '개별 영상'] as const}
          value={mode}
          change={setMode}
        />
      </PageTitle>
      <div hidden={mode !== '채널 기반'}>
        <BatchPlanner
          initial={{
            ...readFilters(params),
            open: params.get('batch') === '1',
          }}
        />
      </div>
      <div hidden={mode !== '개별 영상'}>
        <SinglePlanner />
      </div>
    </div>
  );
}
function SinglePlanner() {
  const { videos } = useYoutube();
  const [params] = useSearchParams();
  const initial =
    videos.find((v) => String(v.id) === params.get('video')) ?? videos[0];
  const [video, setVideo] = useState(initial);
  const [topic, setTopic] = useState<string>(initial.topic);
  const [format, setFormat] = useState<'롱폼' | '쇼츠'>(initial.format);
  const [audience, setAudience] = useState('탈모 관리 입문자');
  const [draft, setDraft] = useState(() =>
    outline(initial, initial.topic, initial.format === '쇼츠', audience),
  );
  const [copied, setCopied] = useState('');
  const [edited, setEdited] = useState(false);
  function generate() {
    if (edited && !window.confirm('편집한 내용을 새 예시로 바꿀까요?')) return;
    setDraft(outline(video, topic, format === '쇼츠', audience));
    setCopied('');
    setEdited(false);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied('복사 완료');
    } catch {
      setCopied('텍스트를 직접 복사해 주세요');
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([draft], { type: 'text/plain;charset=utf-8' }),
    );
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = '콘텐츠 기획안.txt';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="split">
      <section className="panel pad form-panel">
        <h3>
          기획 조건
          <Help label="기획 조건">
            참고 영상을 고르면 형식과 주제가 채워져요. 원하는 형식과 주제,
            시청자를 정하고 ‘기획안 예시 만들기’를 누르면 초안에 반영돼요.
          </Help>
        </h3>
        <label>
          참고 영상
          <div className="control">
            <select
              value={video.id}
              onChange={(e) => {
                const choice = videos.find((v) => v.id === e.target.value)!;
                setVideo(choice);
                setTopic(choice.topic);
                setFormat(choice.format);
              }}
            >
              {videos.map((v) => (
                <option value={v.id} key={v.id}>
                  {v.title}
                </option>
              ))}
            </select>
            <ChevronDown />
          </div>
        </label>
        <div className="ref-video">
          <Cover video={video} />
          <div>
            <strong>{video.multiple.toFixed(1)}×</strong>
            <p>
              {video.format} · {video.topic}
            </p>
          </div>
        </div>
        <div>
          영상 형식
          <Tabs
            list={['롱폼', '쇼츠'] as const}
            value={format}
            change={setFormat}
            label="기획 형식"
          />
        </div>
        <label>
          콘텐츠 주제
          <input
            className="control"
            value={topic}
            maxLength={60}
            onChange={(e) => setTopic(e.target.value)}
          />
        </label>
        <label>
          주요 시청자
          <div className="control">
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
            >
              {[
                '탈모 관리 입문자',
                '두피 관리에 관심 있는 직장인',
                '모발이식 상담을 앞둔 분',
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <ChevronDown />
          </div>
        </label>
        <button className="primary" onClick={generate} disabled={!topic.trim()}>
          <Sparkles />
          기획안 예시 만들기
        </button>
      </section>
      <section className="panel pad draft">
        <div className="between">
          <h3>
            <FilePenLine />
            기획안 편집
            <Help label="기획안 편집">
              초안을 직접 수정할 수 있어요. 편집 내용은 페이지를 나가거나
              새로고침하면 사라지므로 복사하거나 TXT로 저장해 주세요.
            </Help>
          </h3>
          <button
            className="icon-btn"
            aria-label="편집 영역 복사"
            onClick={copy}
          >
            {copied === '복사 완료' ? <Check /> : <Copy />}
          </button>
        </div>
        <textarea
          aria-label="기획안 편집"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setEdited(true);
            setCopied('');
          }}
        />
        <div className="between">
          <small role="status">
            {copied || '페이지 이동 전 기획안을 저장해 주세요.'}
          </small>
          <button
            className="control"
            onClick={download}
            disabled={!draft.trim()}
          >
            <Download />
            TXT 저장
          </button>
        </div>
      </section>
    </div>
  );
}
