import { TooltipProvider } from '@/components/ui/tooltip';
import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { CircleHelp, Database } from 'lucide-react';
import { AppSidebar } from '@/components/layout/AppSidebar';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Dialog } from '@/components/analytics/Controls';
import { menuGroups, type MenuItem } from '@/routes/navigation';
import { YoutubeContext, useYoutubeRequest } from './features/youtube/api';
import './studio.css';
import './features/youtube/insights.css';

function MenuPage({
  item,
  request,
}: {
  item: MenuItem;
  request: ReturnType<typeof useYoutubeRequest>;
}) {
  const { state, retry } = request;
  const hair = item.path === '/hair-loss';
  const data = state.status === 'ready' ? state.data : null;
  const [help, setHelp] = useState(false);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [item.path]);
  return (
    <>
      <title>{item.title + ' · 굿모나 의원'}</title>
      <header className="topbar between">
        <div className="inline-row">
          <SidebarTrigger aria-label="사이드 메뉴 열기 및 닫기" />
          <i />
          <h1>{item.title}</h1>
        </div>
        <div className="inline-row">
          <button className="demo-flag" onClick={() => setHelp(true)}>
            <Database />
            {hair
              ? '로컬 분석'
              : data
                ? 'YouTube · ' + data.fetched_at.slice(11, 16)
                : state.status === 'error'
                  ? '연결 오류'
                  : '연결 중'}
          </button>
          <button
            className="icon-btn"
            onClick={() => setHelp(true)}
            aria-label="사용 안내"
          >
            <CircleHelp />
          </button>
        </div>
      </header>
      <div className="workspace">
        {hair ? (
          <item.page />
        ) : data ? (
          <YoutubeContext.Provider value={data}>
            {data.videos.length ? (
              <item.page />
            ) : (
              <div className="panel pad api-notice">
                <h3>분석할 수 있는 영상이 없어요</h3>
                <p className="sub">
                  제외된 영상 {data.excluded_count}개 · 영상 형식과 공개 조회수,
                  중앙값을 확인해 주세요.
                </p>
              </div>
            )}
          </YoutubeContext.Provider>
        ) : (
          <section className="panel pad api-notice">
            {state.status === 'error' ? (
              <>
                <h3>채널 정보를 불러오지 못했어요</h3>
                <p className="sub" role="alert">
                  {state.message}
                </p>
                <button className="primary" onClick={retry}>
                  다시 시도
                </button>
              </>
            ) : (
              <p role="status">YouTube 채널과 영상 성과를 불러오고 있어요…</p>
            )}
          </section>
        )}
      </div>
      {help && (
        <Dialog title="사용 안내" close={() => setHelp(false)}>
          <div className="guide">
            <h3>유튜브 데이터</h3>
            <p>
              업로드 목록 앞에서 최대 100개를 조회합니다. 영상 길이와 플레이어
              비율로 형식을 추정하며 라이브, 형식 미확인, 조회수 누락 등은
              분석에서 제외합니다. 기간은 한국 시간 기준 게시일에 적용되며 성과
              배수의 기준은 전체 표본의 형식별 중앙값입니다.
              {data && (
                <>
                  {' '}
                  분석 {data.videos.length}개 · 제외 {data.excluded_count}개 ·{' '}
                  {data.fetched_at.slice(0, 16).replace('T', ' ')} 기준
                </>
              )}
            </p>
            <h3>영상에서 기획안까지</h3>
            <p>
              아웃라이어 분석에서 형식별 특성을 비교하고 채널 기반 기획안 10개를
              확인하세요. 영상 제목을 누르면 성과와 비교 기준을 볼 수 있어요.
              ‘이 영상으로 기획’을 선택해 편집 가능한 예시를 열어 보세요.
            </p>
            <h3>사진과 개인정보</h3>
            <p>
              같은 사람의 정면과 정수리 사진을 한 장씩 선택하세요. 분석을 시작할
              때만 이 기기의 로컬 서버로 보내며 사진을 파일로 저장하지 않습니다.
              화면을 나가면 선택과 결과가 초기화됩니다.
            </p>
          </div>
        </Dialog>
      )}
    </>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const request = useYoutubeRequest(pathname !== '/hair-loss');
  return (
    <TooltipProvider delay={180}>
      <SidebarProvider className="studio">
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <Routes>
            {menuGroups.flatMap((g) =>
              g.items.map((item) => (
                <Route
                  key={item.path}
                  path={item.path}
                  element={
                    <MenuPage key={item.path} item={item} request={request} />
                  }
                />
              )),
            )}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
