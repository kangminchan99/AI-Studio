import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { CircleHelp, Database } from 'lucide-react';
import { AppSidebar } from '@/components/layout/AppSidebar';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Dialog } from '@/components/analytics/Controls';
import { menuGroups, type MenuItem } from '@/routes/navigation';
import './studio.css';
import './features/youtube/insights.css';

function MenuPage({ item }: { item: MenuItem }) {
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
            샘플 데이터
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
        <item.page />
      </div>
      {help && (
        <Dialog title="시연 화면 안내" close={() => setHelp(false)}>
          <div className="guide">
            <h3>유튜브 데이터</h3>
            <p>
              모든 수치와 영상은 화면 확인을 위한 예시입니다. 2026년 12월 30일을
              기준으로 기간을 바꿔 보세요.
            </p>
            <h3>영상에서 기획안까지</h3>
            <p>
              아웃라이어 분석에서 형식별 특성을 비교하고 채널 기반 기획안 10개를
              확인하세요. 영상 제목을 누르면 성과와 비교 기준을 볼 수 있어요.
              ‘이 영상으로 기획’을 선택해 편집 가능한 예시를 열어 보세요.
            </p>
            <h3>사진과 개인정보</h3>
            <p>
              선택한 사진은 현재 브라우저에서만 미리 봅니다. 이동하면 미리보기가
              사라지고, 실제 분석이나 외부 전송은 하지 않습니다.
            </p>
          </div>
        </Dialog>
      )}
    </>
  );
}

export default function App() {
  return (
    <SidebarProvider className="studio">
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <Routes>
          {menuGroups.flatMap((g) =>
            g.items.map((item) => (
              <Route
                key={item.path}
                path={item.path}
                element={<MenuPage key={item.path} item={item} />}
              />
            )),
          )}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SidebarInset>
    </SidebarProvider>
  );
}
