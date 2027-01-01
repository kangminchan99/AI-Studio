export type Angle = 'front' | 'top';
export const labels = ['경도', '중등도', '중증'] as const;
type Severity = (typeof labels)[number];
type Scores = Record<Severity, number>;
export type Prediction = {
  scores: Scores;
  views: Record<Angle, Scores>;
  atypical: Angle[];
} & (
  | { status: 'ok'; label: Severity }
  | { status: 'uncertain' | 'out_of_scope'; reference_label?: Severity }
  | { status: 'conflict' }
);

function validScores(value: Partial<Scores> | undefined) {
  return labels.every((key) => {
    const n = value?.[key];
    return typeof n === 'number' && n >= 0 && n <= 1;
  });
}

function encode(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () =>
      reject(new Error('파일을 읽지 못했어요. 사진을 다시 선택해 주세요.'));
    reader.readAsDataURL(file);
  });
}

export async function analyze(
  front: File,
  top: File,
  signal: AbortSignal,
): Promise<Prediction> {
  const [a, b] = await Promise.all([encode(front), encode(top)]);
  if (a === b)
    throw new Error(
      '같은 사진을 두 번 선택했어요. 정면과 정수리 사진을 따로 선택해 주세요.',
    );
  const body = { front: a, top: b };
  const response = await fetch('http://127.0.0.1:8001/hair-loss/analyze', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    signal,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data)
    throw new Error(
      typeof data?.detail === 'string'
        ? data.detail
        : '사진 분석에 실패했어요. 분석 서버를 확인해 주세요.',
    );
  if (
    ((data.status === 'ok' && labels.includes(data.label)) ||
      data.status === 'conflict' ||
      (['uncertain', 'out_of_scope'].includes(data.status) &&
        (data.reference_label === undefined ||
          labels.includes(data.reference_label)))) &&
    validScores(data.scores) &&
    validScores(data.views?.front) &&
    validScores(data.views?.top) &&
    Array.isArray(data.atypical) &&
    data.atypical.every((key: unknown) => key === 'front' || key === 'top')
  )
    return data;
  throw new Error('분석 서버의 응답을 확인해 주세요.');
}
