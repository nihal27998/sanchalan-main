import { ReactNode } from 'react';
import { AppSidebar } from './AppSidebar';
import { useIsMobile } from '@/hooks/use-mobile';

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const isMobile = useIsMobile();

  return (
    <div className="flex min-h-screen w-full bg-muted/30">
      {/* On mobile the sidebar renders a fixed top bar + sheet, on desktop it's a sticky aside */}
      {isMobile ? (
        <div className="flex flex-col w-full min-h-screen">
          <AppSidebar />
          <main className="flex-1 overflow-auto relative">
            <div className="animate-fade-in">{children}</div>
          </main>
        </div>
      ) : (
        <>
          <AppSidebar />
          <main className="flex-1 overflow-auto relative">
            <div className="animate-fade-in">{children}</div>
          </main>
        </>
      )}
    </div>
  );
}
