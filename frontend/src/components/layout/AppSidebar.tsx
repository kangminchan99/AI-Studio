import logo from '@/assets/goodmona.webp';
import { Monitor } from 'lucide-react';
import { Link, matchPath, useLocation } from 'react-router';

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useSidebar } from '@/hooks/use-sidebar';
import { menuGroups } from '@/routes/navigation';

export function AppSidebar() {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar>
      <SidebarHeader className="brand">
        <img src={logo} width="199" height="49" alt="굿모나 의원" />
      </SidebarHeader>

      <SidebarContent>
        <nav aria-label="주 메뉴">
          {menuGroups.map((group) => (
            <SidebarGroup key={group.label}>
              {group.label && (
                <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              )}

              <SidebarMenu>
                {group.items.map(({ path, title, icon: Icon }) => {
                  const isActive = Boolean(matchPath(path, pathname));

                  return (
                    <SidebarMenuItem key={path}>
                      <SidebarMenuButton
                        render={<Link to={path} />}
                        isActive={isActive}
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => setOpenMobile(false)}
                      >
                        <Icon />
                        <span>{title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      <SidebarFooter className="local-note">
        <Monitor />
        <div>
          로컬 워크스페이스<small>YouTube Data API</small>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
