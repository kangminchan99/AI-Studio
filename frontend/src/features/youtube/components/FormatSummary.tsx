import { Help } from '@/components/analytics/Help';
import { number, type Video } from '../data';
import './format-summary.css';

function VideoMention({ video }: { video: Video }) {
  const title = video.title.includes('미녹시딜 제대로 바르는 법')
    ? '미녹시딜 제대로 바르는 법'
    : video.title;
  return (
    <>
      <a
        href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`}
        title={video.title}
        target="_blank"
        rel="noopener noreferrer"
      >
        〈{title}〉
      </a>
    </>
  );
}

export function FormatSummary({ videos }: { videos: Video[] }) {
  const ranked = [...videos].sort((a, b) => b.views - a.views);
  const first = ranked[0];
  if (!first) return null;
  const other = ranked.find((v) => v.format !== first.format);
  const long = ranked.find((v) => v.format === '롱폼');
  const sharedKeyword =
    first.keyword !== '미분류' && first.keyword === other?.keyword;
  const tied = first.views === ranked[1]?.views;

  return (
    <section className="panel pad format-summary">
      <h3>
        조회수와 수익으로 본 제작 방향
        <Help label="조회수와 수익으로 본 제작 방향">
          <p>
            위의 기간·형식·배수 필터와 관계없이 최근 업로드 최대 100개 중 분석
            가능한 영상의 누적 조회수를 비교해요.
          </p>
          <p>
            한국 크리에이터 46명이 공개한 수익 사례 87건의 형식별 중앙값을
            참고했어요. 1,000회당 롱폼 2,659원, 쇼츠 161원으로 가정한 예시예요.
          </p>
          <p className="help-foot">
            쇼츠는 유효 조회수를 기준으로 계산해요. 시청자 국가와 광고 수요 등에
            따라 금액은 달라지고, 제작비는 차감하지 않았어요.
          </p>
        </Help>
      </h3>
      <p>
        분석한 {videos.length}편 중 {first.format}{' '}
        <VideoMention video={first} /> 영상이 <b>{number(first.views)}회</b>로
        누적 조회수 {tied && '공동 '}1위에 올랐습니다.{' '}
        {other && (
          <>
            {other.format}에서는 <VideoMention video={other} /> 영상이{' '}
            <b>{number(other.views)}회</b>로 가장 많이 조회됐습니다.{' '}
          </>
        )}
        {sharedKeyword && (
          <>
            두 영상의 공통 키워드는 <b>‘{first.keyword}’</b>입니다.
          </>
        )}
      </p>
      <p>
        <a
          href="https://virev.ai/ko/blog/how-much-does-youtube-pay-per-view"
          target="_blank"
          rel="noopener noreferrer"
        >
          국내 크리에이터의 공개 수익 사례
        </a>
        를 적용하면 10만 회당 롱폼은 약 26만 6천 원, 쇼츠는 약 1만 6천 원입니다.
        같은 단가로 계산하면 롱폼 조회수 30만 회는 약 80만 원, 쇼츠 유효 조회수
        16만 회는 약 2만 6천 원입니다.
      </p>
      {long && other && (
        <p className="format-conclusion">
          {sharedKeyword && first.keyword === '미녹시딜' ? (
            <>
              수익이 목표라면{' '}
              <strong>미녹시딜 사용법과 중단에 관한 질문을 다루는 롱폼</strong>
              을 우선 제작하는 편이 좋습니다. 쇼츠는 핵심 질문 하나로 시청자의
              관심을 끌고 본편으로 연결하는 데 활용하세요.
            </>
          ) : (
            <>
              비슷한 조회수를 확보할 수 있다면 수익 면에서는{' '}
              <strong>
                {long.topic !== '기타' && long.topic + ' 주제의 '}롱폼
              </strong>
              이 유리합니다.{' '}
              {long.keyword !== '미분류' && (
                <>롱폼 1위 영상의 핵심 키워드는 ‘{long.keyword}’입니다.</>
              )}
            </>
          )}
        </p>
      )}
      <p className="insight-note">
        금액은 예시입니다.{' '}
        <a
          href="https://support.google.com/youtube/answer/9314357?hl=ko"
          target="_blank"
          rel="noopener noreferrer"
        >
          쇼츠 수익은 유효 조회수 기준
        </a>
        이므로 공개 조회수만으로 이 채널의 실제 수익은 알 수 없습니다.
      </p>
    </section>
  );
}
