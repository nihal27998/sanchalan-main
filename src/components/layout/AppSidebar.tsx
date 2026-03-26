import { useState, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  Phone,
  LayoutDashboard,
  Users,
  Calendar,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  FileText,
  LogOut,
  Upload,
  UserPlus,
  UserCircle,
  Menu,
  X,
  Moon,
  Sun,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { toast } from 'sonner';

const telecallerNavItems = [
  { title: 'My Leads', href: '/', icon: Users },
  { title: 'New Contacts', href: '/new-contacts', icon: UserPlus },
  { title: 'Follow-Ups', href: '/follow-ups', icon: Calendar },
  { title: 'My Stats', href: '/my-stats', icon: TrendingUp },
];

const adminNavItems = [
  { title: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { title: 'All Leads', href: '/admin/leads', icon: Users },
  { title: 'Upload Raw', href: '/admin/upload', icon: Upload },
  { title: 'Meetings', href: '/admin/meetings', icon: Calendar },
];

interface SidebarNavItemProps {
  item: { title: string; href: string; icon: React.ComponentType<{ className?: string }> };
  isActive: boolean;
  collapsed: boolean;
  onClick?: () => void;
}

function SidebarNavItem({ item, isActive, collapsed, onClick }: SidebarNavItemProps) {
  const link = (
    <NavLink
      to={item.href}
      onClick={onClick}
      className={cn(
        'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group w-full',
        isActive
          ? 'bg-sidebar-primary/15 text-sidebar-primary'
          : 'text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground',
        collapsed && 'justify-center px-2'
      )}
    >
      <item.icon
        className={cn(
          'w-[18px] h-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110',
          isActive ? 'text-sidebar-primary' : 'text-sidebar-foreground/50'
        )}
      />
      {!collapsed && (
        <>
          <span className="truncate">{item.title}</span>
          {isActive && (
            <div className="ml-auto w-1.5 h-1.5 rounded-full bg-sidebar-primary shrink-0" />
          )}
        </>
      )}
    </NavLink>
  );

  if (collapsed) {
    return (
      <Tooltip delayDuration={0}>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right" sideOffset={10} className="font-medium">
          {item.title}
        </TooltipContent>
      </Tooltip>
    );
  }

  return link;
}

/* ─── Sidebar content shared by desktop & mobile ─── */
function SidebarBody({
  collapsed,
  navItems,
  isAdmin,
  location,
  onNavClick,
}: {
  collapsed: boolean;
  navItems: typeof adminNavItems;
  isAdmin: boolean;
  location: ReturnType<typeof useLocation>;
  onNavClick?: () => void;
}) {
  return (
    <>
      {/* Role badge */}
      <div className="px-3 pt-3 pb-1 shrink-0">
        <div
          className={cn(
            'rounded-lg text-[11px] font-semibold uppercase tracking-wider text-center py-1.5',
            isAdmin
              ? 'bg-sidebar-primary/15 text-sidebar-primary border border-sidebar-primary/20'
              : 'bg-sidebar-accent text-sidebar-foreground/70 border border-sidebar-border'
          )}
        >
          {collapsed ? (isAdmin ? 'A' : 'T') : isAdmin ? 'Admin Panel' : 'Telecaller'}
        </div>
      </div>

      {/* Section label */}
      {!collapsed && (
        <div className="px-5 pt-4 pb-1">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/30">
            Navigation
          </span>
        </div>
      )}

      {/* Main navigation */}
      <nav className="flex-1 px-3 py-1 space-y-0.5 overflow-y-auto scrollbar-thin min-h-0">
        {navItems.map((item) => (
          <SidebarNavItem
            key={item.href}
            item={item}
            isActive={location.pathname === item.href}
            collapsed={collapsed}
            onClick={onNavClick}
          />
        ))}
      </nav>
    </>
  );
}

/* ─── Dark mode toggle ─── */
function DarkModeToggle({ collapsed }: { collapsed: boolean }) {
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  // On mount, respect saved preference
  useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') {
      setIsDark(true);
    }
  }, []);

  return (
    <button
      onClick={() => setIsDark(!isDark)}
      className={cn(
        'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
        'text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground',
        collapsed && 'justify-center px-2'
      )}
      aria-label="Toggle dark mode"
    >
      {isDark ? (
        <Sun className="w-[18px] h-[18px] shrink-0 text-sidebar-foreground/50" />
      ) : (
        <Moon className="w-[18px] h-[18px] shrink-0 text-sidebar-foreground/50" />
      )}
      {!collapsed && <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>}
    </button>
  );
}

/* ─── User profile footer ─── */
function UserFooter({
  collapsed,
  user,
  userRole,
  displayName,
  getInitials,
  handleSignOut,
}: {
  collapsed: boolean;
  user: any;
  userRole: string | null;
  displayName: string;
  getInitials: (email: string) => string;
  handleSignOut: () => void;
}) {
  return (
    <div className="p-3 border-t border-sidebar-border shrink-0 space-y-1">
      {/* Dark mode toggle above profile */}
      <DarkModeToggle collapsed={collapsed} />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className={cn(
              'w-full flex items-center gap-3 p-2 rounded-lg',
              'hover:bg-sidebar-accent transition-colors duration-200',
              collapsed && 'justify-center'
            )}
          >
            <Avatar className="h-8 w-8 shrink-0 ring-2 ring-sidebar-primary/20">
              <AvatarFallback className="bg-gradient-to-br from-sidebar-primary to-accent text-white text-xs font-semibold">
                {getInitials(user?.email || 'U')}
              </AvatarFallback>
            </Avatar>
            {!collapsed && (
              <div className="flex-1 text-left min-w-0">
                <p className="text-sm font-medium text-sidebar-foreground truncate leading-tight">
                  {displayName}
                </p>
                <p className="text-[11px] text-sidebar-foreground/45 capitalize leading-tight">
                  {userRole || 'User'}
                </p>
              </div>
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align={collapsed ? 'center' : 'end'}
          side="top"
          sideOffset={8}
          className="w-56"
        >
          <DropdownMenuLabel className="font-normal">
            <p className="text-sm font-medium">{displayName}</p>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="cursor-pointer">
            <UserCircle className="w-4 h-4 mr-2" />
            Profile
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={handleSignOut}
            className="text-destructive cursor-pointer focus:text-destructive"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/* ─── Main export ─── */
export function AppSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, userRole, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const isAdmin = userRole === 'admin';
  const navItems = isAdmin ? adminNavItems : telecallerNavItems;

  const handleSignOut = async () => {
    await signOut();
    toast.success('Signed out successfully');
    navigate('/login');
  };

  const getInitials = (email: string) =>
    email.split('@')[0].slice(0, 2).toUpperCase();

  const displayName =
    user?.user_metadata?.name || user?.email?.split('@')[0] || 'User';

  const footerProps = { user, userRole, displayName, getInitials, handleSignOut };

  /* ─── MOBILE: top bar + sheet drawer ─── */
  if (isMobile) {
    return (
      <>
        {/* Fixed top bar */}
        <header className="fixed top-0 left-0 right-0 z-40 h-14 flex items-center justify-between px-4 bg-sidebar border-b border-sidebar-border">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sidebar-primary to-accent flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-base text-sidebar-foreground whitespace-nowrap">
              Samvad Sanchalan
            </span>
          </div>

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button
                className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-sidebar-accent transition-colors"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5 text-sidebar-foreground" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[280px] p-0 bg-sidebar border-sidebar-border">
              <div className="h-full flex flex-col">
                {/* Drawer header */}
                <div className="h-14 flex items-center justify-between px-4 border-b border-sidebar-border shrink-0">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sidebar-primary to-accent flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4 text-white" />
                    </div>
                    <span className="font-bold text-base text-sidebar-foreground">
                      Samvad Sanchalan
                    </span>
                  </div>
                </div>

                <SidebarBody
                  collapsed={false}
                  navItems={navItems}
                  isAdmin={isAdmin}
                  location={location}
                  onNavClick={() => setMobileOpen(false)}
                />

                <UserFooter collapsed={false} {...footerProps} />
              </div>
            </SheetContent>
          </Sheet>
        </header>

        {/* Spacer so content doesn't hide behind fixed header */}
        <div className="h-14 shrink-0" />
      </>
    );
  }

  /* ─── DESKTOP: traditional sticky sidebar ─── */
  return (
    <aside
      className={cn(
        'sticky top-0 h-screen flex flex-col shrink-0 transition-all duration-300 ease-in-out',
        'bg-sidebar border-r border-sidebar-border',
        collapsed ? 'w-[68px]' : 'w-[252px]'
      )}
    >
      {/* Brand header */}
      <div className="h-14 flex items-center px-4 border-b border-sidebar-border shrink-0 relative">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sidebar-primary to-accent flex items-center justify-center shrink-0">
            <Phone className="w-4 h-4 text-white" />
          </div>
          {!collapsed && (
            <span className="font-bold text-base text-sidebar-foreground whitespace-nowrap">
              Samvad Sanchalan
            </span>
          )}
        </div>

        <button
          onClick={() => setCollapsed((c) => !c)}
          className={cn(
            'absolute -right-3 top-1/2 -translate-y-1/2 z-50',
            'w-6 h-6 rounded-full bg-card border border-border shadow-md',
            'flex items-center justify-center',
            'text-muted-foreground hover:text-foreground hover:bg-muted',
            'transition-colors duration-200'
          )}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="w-3 h-3" />
          ) : (
            <ChevronLeft className="w-3 h-3" />
          )}
        </button>
      </div>

      <SidebarBody
        collapsed={collapsed}
        navItems={navItems}
        isAdmin={isAdmin}
        location={location}
      />

      <UserFooter collapsed={collapsed} {...footerProps} />
    </aside>
  );
}
