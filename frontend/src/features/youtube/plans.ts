import {
  videoDate,
  number,
  selectVideos,
  topics,
  type Topic,
  type Period,
  type Video,
} from './data';
import { score } from './analysis';

type Idea = { title: string; cover: string; hook: string; outline: string[] };
type Kind = Video['format'];
const ideas: Record<Topic, Record<Kind, Idea>> = {
  '생활 습관': {
    롱폼: {
      title: '1만 원으로 꾸리는 두피 관리 도구 5가지',
      cover: '이 중 매일 쓰는 건?',
      hook: '같은 예산으로 채운 두 장바구니를 공개합니다.',
      outline: [
        '두피 관리 입문자의 장바구니 공개',
        '도구별 가격과 쓰임새 시연',
        '자주 쓰는 도구와 남은 예산 정리',
      ],
    },
    쇼츠: {
      title: '드라이어를 들 때 내 손은 어디에 있을까?',
      cover: '매일 놓치는 손 위치',
      hook: '같은 드라이어로 찍은 두 영상을 좌우로 보여줍니다.',
      outline: [
        '두 자세를 정지 화면으로 비교',
        '거리와 각도를 선으로 표시',
        '내 습관은 어느 쪽인지 투표 유도',
      ],
    },
  },
  탈모약: {
    롱폼: {
      title: '탈모약 첫 상담, 미리 적어 갈 질문 5개',
      cover: '상담 전 이 한 장',
      hook: '빈 메모장과 실제로 쓸 수 있는 질문지를 나란히 놓습니다.',
      outline: [
        '시청자 사연으로 상담 상황 소개',
        '제품명과 사용 기록을 정리하는 과정',
        '담당 의사에게 물어볼 질문지 완성',
      ],
    },
    쇼츠: {
      title: '약 이름이 생각 안 날 때, 사진에 담을 2곳',
      cover: '제품명은 어디에?',
      hook: '이 사진만 보고 제품을 구별할 수 있을까요?',
      outline: [
        '가상 제품 상자의 앞면 확대',
        '제품명과 표시 사항에 동그라미',
        '개인정보를 가린 예시로 마무리',
      ],
    },
  },
  모발이식: {
    롱폼: {
      title: '같은 3,000모인데 견적은 왜 다를까?',
      cover: '견적서 두 장 비교',
      hook: '총액을 가린 두 장의 가상 견적서를 공개합니다.',
      outline: [
        '모수와 모낭 수 표기 비교',
        '상담 항목과 포함 비용 대조',
        '견적을 받을 때 쓸 질문 세 가지',
      ],
    },
    쇼츠: {
      title: '3,000모와 3,000모낭, 같은 숫자일까?',
      cover: '숫자 뒤 한 글자',
      hook: '두 견적에서 숫자 뒤 단위만 가립니다.',
      outline: [
        '여러 가닥이 모인 그림 공개',
        '견적서의 단위에 각각 밑줄',
        '상담 전에 단위를 묻는 질문으로 마무리',
      ],
    },
  },
  '두피 관리': {
    롱폼: {
      title: '아침파와 저녁파, 머리 감는 루틴을 바꿔 봤습니다',
      cover: '아침 vs 저녁',
      hook: '두 출연자의 출근 전과 퇴근 후를 교차 편집합니다.',
      outline: [
        '평소 준비 시간과 생활 패턴 소개',
        '서로의 루틴을 따라 해 본 하루',
        '소요 시간과 각자 느낀 불편 비교',
      ],
    },
    쇼츠: {
      title: '샴푸를 고를 때 앞면부터 보시나요?',
      cover: '뒷면도 보셨나요?',
      hook: '비슷한 두 병을 동시에 뒤집습니다.',
      outline: [
        '앞면에서 눈에 띄는 단어 표시',
        '뒷면에 적힌 사용 방법 확대',
        '다음에 비교할 제품 질문 받기',
      ],
    },
  },
  '자가 점검': {
    롱폼: {
      title: '정수리 사진이 매번 달라지는 이유 3가지',
      cover: '같은 날 찍은 사진?',
      hook: '1분 간격으로 찍은 사진 두 장을 공개합니다.',
      outline: [
        '광원 방향 하나만 바꾸기',
        '각도와 가르마를 각각 바꿔 보기',
        '같은 조건으로 다시 찍는 과정 정리',
      ],
    },
    쇼츠: {
      title: '조명 하나로 가르마가 달라 보일까?',
      cover: '10초 전과 후',
      hook: '같은 위치에서 조명만 켰다 끕니다.',
      outline: [
        '화면을 반으로 나눠 비교',
        '조명 위치와 카메라 각도 표시',
        '비교 사진의 조건을 묻는 퀴즈',
      ],
    },
  },
};

export function buildPlans(
  videos: Video[],
  period: Period,
  limit: number,
  format: Kind,
) {
  const items = selectVideos(videos, period, format);
  return topics
    .map((topic) => {
      const group = items.filter((v) => v.topic === topic);
      const hits = group.filter((v) => v.multiple >= limit).length;
      const pool = group.length
        ? group
        : videos.filter((v) => v.format === format && v.topic === topic);
      const ref = [...pool].sort((a, b) => b.multiple - a.multiple)[0] ?? null;
      const mid = score(group);
      const reason = group.length
        ? `최근 ${period}일 ${format} ‘${topic}’ ${group.length}개 중 ${hits}개가 ${limit}배 이상입니다. 성과 배수 중앙값은 ${mid.toFixed(1)}배입니다.`
        : !ref
          ? '수집한 영상에 같은 주제와 형식의 사례가 없습니다. 템플릿 기반 탐색 제안입니다.'
          : `최근 ${period}일에 해당 주제의 ${format} 영상이 없습니다. 기간 밖 영상을 참고한 탐색 제안입니다.`;
      return {
        ...ideas[topic][format],
        topic,
        format,
        ref,
        mid,
        hits,
        reason,
        count: group.length,
        test:
          format === '롱폼'
            ? `게시 7일 후 조회수가 이전 롱폼 10편의 첫 7일 조회수 중앙값의 ${limit}배 이상인지 확인하고 썸네일 클릭률을 비교합니다.`
            : `게시 48시간 후 조회수가 이전 쇼츠 10편의 첫 48시간 조회수 중앙값의 ${limit}배 이상인지 확인하고 첫 3초 시청 유지율을 비교합니다.`,
      };
    })
    .sort((a, b) => b.hits - a.hits || b.mid - a.mid)
    .map((plan, i) => ({ ...plan, rank: i + 1 }));
}
export type Plan = ReturnType<typeof buildPlans>[number];
export function sections(plan: Plan) {
  const { ref } = plan;
  const times =
    plan.format === '롱폼' ? ['0:20', '2:00', '5:00'] : ['3초', '10초', '23초'];
  return [
    ['추천 근거', plan.reason],
    [
      '참고 영상' + (plan.count || !ref ? '' : ' · 기간 밖'),
      ref
        ? `${ref.title} (${videoDate(ref)} · ${number(ref.views)}회 · ${ref.multiple.toFixed(1)}×)`
        : '관련 영상 없음',
    ],
    [plan.format === '롱폼' ? '썸네일 문구' : '첫 화면 자막', plan.cover],
    [plan.format === '롱폼' ? '오프닝' : '첫 3초', plan.hook],
    ['영상 구성', plan.outline.map((s, i) => times[i] + '  ' + s).join('\n')],
    ['검증 방법', plan.test],
  ];
}
export function textFor(p: Plan) {
  return [
    `${p.format} ${p.rank}순위 · ${p.topic}\n${p.title}`,
    ...sections(p).map(([label, text]) => `[${label}]\n${text}`),
  ].join('\n\n');
}
