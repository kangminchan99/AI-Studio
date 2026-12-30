import type { ComponentType } from 'react';
import {
  ChartNoAxesCombined,
  LayoutDashboard,
  Lightbulb,
  ScanLine,
  SquarePlay,
  type LucideIcon,
} from 'lucide-react';

import DashboardPage from '@/features/dashboard/pages/DashboardPage';
import ChannelPage from '@/features/youtube/pages/ChannelPage';
import OutlierPage from '@/features/youtube/pages/OutlierPage';
import PlannerPage from '@/features/youtube/pages/PlannerPage';
import HairLossPage from '@/features/hair-loss/pages/HairLossPage';

export type MenuItem = {
  path: string;
  title: string;
  icon: LucideIcon;
  page: ComponentType;
};

type MenuGroup = {
  label: string;
  items: MenuItem[];
};

// 사이드바와 라우터가 같은 경로와 제목을 사용한다.

export const menuGroups: MenuGroup[] = [
  {
    label: '',
    items: [
      {
        path: '/',
        title: '대시보드',
        icon: LayoutDashboard,
        page: DashboardPage,
      },
    ],
  },
  {
    label: 'YouTube',
    items: [
      {
        path: '/youtube/channel',
        title: '채널 분석',
        icon: SquarePlay,
        page: ChannelPage,
      },
      {
        path: '/youtube/outlier',
        title: '아웃라이어 분석',
        icon: ChartNoAxesCombined,
        page: OutlierPage,
      },
      {
        path: '/youtube/planner',
        title: 'AI 콘텐츠 기획',
        icon: Lightbulb,
        page: PlannerPage,
      },
    ],
  },
  {
    label: 'Hair Vision',
    items: [
      {
        path: '/hair-loss',
        title: '탈모 사진 분석',
        icon: ScanLine,
        page: HairLossPage,
      },
    ],
  },
];
