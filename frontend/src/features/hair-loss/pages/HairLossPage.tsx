import { Help } from '@/components/analytics/Help';
import { useRef, useState, useEffect, type ChangeEvent } from 'react';
import {
  Camera,
  ImagePlus,
  ShieldCheck,
  ScanLine,
  Trash2,
  ChevronRight,
  ImageUp,
} from 'lucide-react';
import { PageTitle, Dialog } from '@/components/analytics/Controls';

function GuideIllustration() {
  return (
    <svg
      viewBox="0 0 220 155"
      role="img"
      aria-label="정수리를 중앙에 둔 촬영 구도 예시"
    >
      <rect x="30" y="5" width="160" height="145" rx="24" fill="#def3ef" />
      <g stroke="#008675" fill="none" strokeWidth="3" strokeLinecap="round">
        <path d="M46 40V25Q46 19 52 19H67M153 19H168Q174 19 174 25V40M46 115V130Q46 136 52 136H67M153 136H168Q174 136 174 130V115" />
      </g>
      <g fill="#ebc5aa">
        <ellipse cx="64" cy="78" rx="7" ry="13" />
        <ellipse cx="156" cy="78" rx="7" ry="13" />
        <ellipse cx="110" cy="77" rx="46" ry="57" />
      </g>
      <ellipse cx="110" cy="72" rx="47" ry="53" fill="#30434c" />
      <g fill="none" strokeWidth="1.8" strokeLinecap="round">
        {Array.from({ length: 22 }, (_, i) => (
          <path
            key={i}
            stroke={i % 2 ? '#59717a' : '#43565e'}
            transform={`rotate(${(i * 360) / 22} 110 72)`}
            d="M110 68Q126 60 108 31"
          />
        ))}
      </g>
      <circle
        cx="110"
        cy="72"
        r="21"
        fill="#8cd7c7"
        fillOpacity=".1"
        stroke="#94ffea"
        strokeDasharray="4 3"
      />
      <circle cx="110" cy="72" r="3" fill="white" />
    </svg>
  );
}

export default function HairLossPage() {
  const upload = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [demo, setDemo] = useState(false);
  const [drag, setDrag] = useState(false);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  function choose(file?: File) {
    if (!file) return;
    setError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('JPG, PNG 또는 WebP 이미지를 선택해 주세요.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('10MB 이하의 이미지를 선택해 주세요.');
      return;
    }
    setUrl(URL.createObjectURL(file));
  }
  function pick(e: ChangeEvent<HTMLInputElement>) {
    choose(e.target.files?.[0]);
    e.target.value = '';
  }
  const accept = 'image/jpeg,image/png,image/webp';
  return (
    <div className="stack">
      <PageTitle
        title="탈모 사진 분석"
        help={
          <Help label="탈모 사진 분석">
            촬영 구도와 미리보기를 확인하는 화면이에요. 분류 결과 예시는 선택한
            사진과 관계없이 동일하게 표시돼요.
          </Help>
        }
        subtitle="촬영 구도와 사진 미리보기를 확인하세요. 이 화면에서는 실제 판정을 제공하지 않습니다."
      />
      <div className="photo-layout">
        <section className="panel pad">
          <h3>
            <ScanLine />
            사진 미리보기
            <Help label="사진 미리보기">
              10MB 이하의 JPG, PNG, WebP 파일을 브라우저에서만 열어요. 사진을
              서버로 전송하지 않으며 페이지를 나가면 미리보기가 사라져요.
            </Help>
          </h3>
          <input
            ref={upload}
            type="file"
            hidden
            accept={accept}
            aria-label="사진 파일"
            onChange={pick}
          />
          <input
            ref={camera}
            type="file"
            hidden
            accept={accept}
            capture="environment"
            aria-label="카메라 촬영 파일"
            onChange={pick}
          />
          <div
            className={'drop-area ' + (drag ? 'drag' : '')}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              choose(e.dataTransfer.files[0]);
            }}
          >
            {url ? (
              <img
                alt="선택한 사진 미리보기"
                src={url}
                onError={() => {
                  setUrl('');
                  setError(
                    '이미지를 열 수 없습니다. 다른 사진을 선택해 주세요.',
                  );
                }}
              />
            ) : (
              <>
                <div className="upload-icon">
                  <ImageUp />
                </div>
                <strong>사진을 여기에 끌어다 놓으세요</strong>
                <p>JPG, PNG, WebP · 최대 10MB</p>
              </>
            )}
          </div>
          {error && <p role="alert">{error}</p>}
          <div className="photo-actions">
            <button className="primary" onClick={() => upload.current?.click()}>
              <ImagePlus />
              {url ? '사진 변경' : '사진 선택'}
            </button>
            <button className="control" onClick={() => camera.current?.click()}>
              <Camera />
              카메라 촬영
            </button>
            {url && (
              <button
                className="icon-btn"
                aria-label="사진 제거"
                onClick={() => {
                  setUrl('');
                  setError('');
                }}
              >
                <Trash2 />
              </button>
            )}
          </div>
          <div className="privacy">
            <ShieldCheck />
            사진은 브라우저에서만 표시되며 서버로 전송하거나 저장하지 않습니다.
          </div>
        </section>
        <aside className="panel pad photo-guide">
          <h3>
            촬영 가이드
            <Help label="촬영 가이드">
              사진을 비교하려면 카메라 각도, 정수리와의 거리, 조명 방향을
              일정하게 맞춰 주세요.
            </Help>
          </h3>
          <GuideIllustration />
          <ol>
            <li>정수리를 화면 중앙에 맞춰 주세요.</li>
            <li>빛이 고르게 드는 곳에서 촬영하세요.</li>
            <li>흔들리거나 흐릿한 사진은 다시 찍어 주세요.</li>
          </ol>
          <button className="control" onClick={() => setDemo(true)}>
            분류 결과 예시 보기
            <ChevronRight />
          </button>
        </aside>
      </div>
      {demo && (
        <Dialog title="분류 결과 예시" close={() => setDemo(false)}>
          <div className="guide">
            <p>
              업로드한 사진과 무관한 가상의 예시입니다. 의료적 판단에 사용할 수
              없습니다.
            </p>
            <div className="example-level">
              <strong>중등도</strong>
              <div>
                {['경도', '중등도', '중증'].map((name) => (
                  <span key={name}>{name}</span>
                ))}
              </div>
            </div>
            <p>
              단계 이름과 표시 방식은 화면 검토용이며 실제 모델과 등급 기준은
              연결되지 않았습니다.
            </p>
          </div>
        </Dialog>
      )}
    </div>
  );
}
