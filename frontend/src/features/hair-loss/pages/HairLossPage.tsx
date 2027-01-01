import { PageTitle } from '@/components/analytics/Controls';
import { Help } from '@/components/analytics/Help';
import {
  ChartNoAxesColumn,
  ImagePlus,
  LoaderCircle,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { analyze, type Angle, type Prediction } from '../api';
import '../hair.css';

const views = { front: '정면', top: '정수리' } as const;
const angles = ['front', 'top'] as const;

function Guide({ angle }: { angle: Angle }) {
  const front = angle === 'front';
  return (
    <svg viewBox="0 0 160 144" className="hv-drawing" aria-hidden="true">
      <path
        d="M16 32V21Q16 13 24 13H37 M123 13H136Q144 13 144 21V32 M144 112V123Q144 131 136 131H123 M37 131H24Q16 131 16 123V112"
        fill="none"
        stroke="#63b4a9"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <g fill="#eed2bb">
        <ellipse cx="42" cy="78" rx="7" ry="12" />
        <ellipse cx="118" cy="78" rx="7" ry="12" />
      </g>
      {front ? (
        <>
          <path
            d="M41 60C41 26 119 26 119 60L115 90Q112 110 88 123Q80 127 72 123Q48 110 45 90Z"
            fill="#f1d9c2"
          />
          <path
            d="M42 76C33 56 35 29 59 24Q69 12 92 20C126 21 129 51 118 76L112 55Q109 44 96 48Q80 54 64 48Q51 44 48 55Z"
            fill="#2d4352"
          />
          <path
            d="M46 65Q47 42 64 48Q80 54 96 48Q113 42 114 65"
            stroke="#008472"
            strokeDasharray="4 3"
            strokeWidth="2.5"
            fill="none"
          />
          <path
            d="M53 73Q62 69 70 73M90 73Q98 69 107 73M73 105Q80 108 87 105"
            fill="none"
            strokeWidth="2.4"
            strokeLinecap="round"
            stroke="#705a50"
          />
          <g fill="#374652">
            <circle cx="62" cy="81" r="2.7" />
            <circle cx="98" cy="81" r="2.7" />
          </g>
        </>
      ) : (
        <>
          <ellipse cx="80" cy="72" rx="42" ry="53" fill="#2d4352" />
          <g stroke="#69838a" strokeWidth="1.2" fill="none">
            {Array.from({ length: 21 }, (_, i) => (
              <path
                key={i}
                d="M80 69Q107 62 81 24"
                transform={`translate(80 72) scale(.78 1) rotate(${(i * 360) / 21}) translate(-80 -72)`}
              />
            ))}
          </g>
          <circle
            cx="80"
            cy="72"
            r="25"
            fill="#80cdbc"
            fillOpacity=".19"
            stroke="#98eed6"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
          <circle cx="80" cy="72" r="4" fill="#bdf6e4" />
        </>
      )}
    </svg>
  );
}

function PhotoSlot({
  angle,
  file,
  choose,
}: {
  angle: Angle;
  file?: File;
  choose: (file?: File, problem?: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const name = views[angle];
  useEffect(() => {
    if (!file || !image.current) return;
    const url = URL.createObjectURL(file);
    image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <div className="hv-slot">
      <div className="hv-frame">
        {file ? (
          <img
            ref={image}
            alt={name + ' 사진 미리보기'}
            onError={() =>
              choose(
                undefined,
                '열 수 없는 사진이에요. 다른 파일을 선택해 주세요.',
              )
            }
          />
        ) : (
          <Guide angle={angle} />
        )}
        {file && (
          <button
            type="button"
            className="icon-btn"
            aria-label={name + ' 사진 제거'}
            onClick={() => choose()}
          >
            <Trash2 />
          </button>
        )}
      </div>
      <strong>{name}</strong>
      <p>
        {angle === 'front'
          ? '이마와 양쪽 헤어라인이 보이게'
          : '위에서 정수리 전체가 보이게'}
      </p>
      <input
        type="file"
        ref={input}
        hidden
        accept="image/jpeg,image/png,image/webp"
        aria-label={name + ' 사진 파일'}
        onChange={(event) => {
          const picked = event.target.files?.[0];
          event.target.value = '';
          if (picked) choose(picked);
        }}
      />
      <button
        className="control"
        type="button"
        aria-label={name + ' 사진 ' + (file ? '변경' : '선택')}
        onClick={() => input.current?.click()}
      >
        <ImagePlus />
        {file ? '사진 변경' : '사진 선택'}
      </button>
    </div>
  );
}

function Result({ result }: { result: Prediction }) {
  const reference =
    result.status === 'uncertain' || result.status === 'out_of_scope'
      ? result.reference_label
      : undefined;
  const grade = result.status === 'ok' ? result.label : reference;
  return (
    <div className="hv-grade">
      {grade && <span>{reference ? '참고 분류' : '모델 분류'}</span>}
      <strong>{grade ?? '판정 보류'}</strong>
    </div>
  );
}

export default function HairLossPage() {
  const [photos, setPhotos] = useState<Partial<Record<Angle, File>>>({});
  const { front, top } = photos;
  const count = Number(!!front) + Number(!!top);
  const ready = Boolean(front && top);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<Prediction>();
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);
  function clearResult() {
    request.current?.abort();
    setPending(false);
    setError('');
    setResult(undefined);
  }
  function choose(angle: Angle, file?: File, problem = '') {
    clearResult();
    if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
      problem = 'JPG, PNG, WebP 파일만 선택할 수 있어요.';
    if (file && file.size > 10 * 1024 * 1024)
      problem = '10MB 이하인 사진을 선택해 주세요.';
    if (problem) setError(problem);
    setPhotos((prev) => ({ ...prev, [angle]: problem ? undefined : file }));
  }
  async function run() {
    if (!front || !top || pending) return;
    clearResult();
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    const timer = setTimeout(() => {
      if (controller.signal.aborted) return;
      controller.abort();
      setError('분석 시간이 길어지고 있어요. 잠시 후 다시 시도해 주세요.');
      setPending(false);
    }, 30000);
    try {
      const data = await analyze(front, top, controller.signal);
      if (!controller.signal.aborted) setResult(data);
    } catch (e) {
      if (!controller.signal.aborted)
        setError(
          e instanceof TypeError
            ? '로컬 사진 분석 서버(8001)에 연결할 수 없어요.'
            : e instanceof Error
              ? e.message
              : '사진 분석에 실패했어요.',
        );
    } finally {
      clearTimeout(timer);
      if (!controller.signal.aborted) setPending(false);
    }
  }
  return (
    <div className="stack hair-vision">
      <PageTitle
        title="탈모 사진 분석"
        subtitle="같은 사람의 정면과 정수리 사진을 한 장씩 선택하세요. 두 사진이 모두 필요해요."
        help={
          <Help label="탈모 사진 분석">
            <p>
              해밀턴–노우드(Hamilton–Norwood) 분류에서 살펴보는 앞쪽 헤어라인과
              정수리를 참고해 사진 구도를 정했어요.
            </p>
          </Help>
        }
      />
      <div className="photo-layout">
        <section className="panel pad hv-input">
          <div className="between wrap">
            <h3>
              <ImagePlus />
              사진 선택
              <Help label="사진 선택">
                정면은 이마와 양쪽 헤어라인이, 정수리는 머리 위쪽 전체가 잘
                보이는 사진을 선택해 주세요. 모자나 강한 빛 반사로 가려진 사진은
                피해 주세요.
              </Help>
            </h3>
            <span className="insight-note">
              JPG · PNG · WebP · 장당 10MB 이하
            </span>
          </div>
          <div className="hv-slots">
            {angles.map((angle) => (
              <PhotoSlot
                key={angle}
                angle={angle}
                file={photos[angle]}
                choose={(file, problem) => choose(angle, file, problem)}
              />
            ))}
          </div>
          {error && <p role="alert">{error}</p>}
          <div className="hv-actions">
            <button
              className="primary"
              onClick={run}
              disabled={!ready || pending}
            >
              <ScanLine />
              {pending ? '분석 중…' : `종합 분석하기 (${count}/2)`}
            </button>
            {count > 0 && (
              <button
                className="control"
                onClick={() => {
                  clearResult();
                  setPhotos({});
                }}
              >
                <RotateCcw />
                초기화
              </button>
            )}
          </div>
          <div className="privacy">
            <ShieldCheck />
            분석할 때만 이 기기의 로컬 서버로 전송하며 사진은 저장하지 않아요.
          </div>
        </section>
        <section className="panel pad hv-output">
          <h3>
            <ChartNoAxesColumn />
            분석 결과
            <Help label="분석 결과">
              <p>
                정면과 정수리 사진을 함께 분석해 경도·중등도·중증으로 분류해요.
              </p>
              <p>
                기본 모델이 판단을 보류해도 사진의 밝기와 질감, 두피가 드러나
                보이는 영역의 연속성을 분석한 결과가 같은 등급을 지지하면 ‘참고
                분류’로 표시해요.
              </p>
              <p>정상 등급이 없어 탈모 여부를 진단할 수 없어요.</p>
              <p>두 사진의 인물과 촬영 방향은 자동으로 확인하지 않아요.</p>
            </Help>
          </h3>
          <div className="hv-live" aria-live="polite" aria-busy={pending}>
            {pending ? (
              <div className="hv-hold">
                <LoaderCircle className="animate-spin" />
                <strong>사진을 분석하고 있어요</strong>
              </div>
            ) : result ? (
              <Result result={result} />
            ) : (
              <div className="hv-hold">
                <ScanLine />
                <strong>
                  {ready
                    ? '두 장 모두 선택했어요'
                    : count
                      ? `${front ? '정수리' : '정면'} 사진이 필요해요`
                      : '사진 두 장을 선택해 주세요'}
                </strong>
                <p>
                  {ready
                    ? '촬영 방향을 확인하고 종합 분석하기를 눌러 주세요.'
                    : '두 사진을 함께 분석해 등급을 보여드려요.'}
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
