import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useStore } from '@/store/useStore';
import { useState, useEffect } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import BrokerManager from '@/components/BrokerManager';
import {
  LayoutDashboard, TrendingUp, Shuffle, Scissors, RotateCcw,
  Sliders, FileText, BookOpen, Briefcase, GraduationCap, ChevronLeft, ChevronRight, Trash2, CheckCircle2,
  Menu, X
} from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const navItems = [
  { to: '/dashboard/overview', icon: LayoutDashboard, label: 'Overview' },
  { to: '/dashboard/portfolio', icon: Briefcase, label: 'Portfolio' },
  { to: '/dashboard/stcg-ltcg', icon: TrendingUp, label: 'STCG / LTCG' },
  { to: '/dashboard/categories', icon: Shuffle, label: 'Trade Categories' },
  { to: '/dashboard/harvesting', icon: Scissors, label: 'Tax Harvesting', badge: 'USP', special: true },
  { to: '/dashboard/simulation', icon: Sliders, label: 'Simulation', badge: 'PRO', special: true },
  { to: '/dashboard/carry-forward', icon: RotateCcw, label: 'Carry Forward' },
  { to: '/dashboard/itr-summary', icon: FileText, label: 'ITR Summary' },
  { to: '/dashboard/guide', icon: BookOpen, label: 'Guide' },
];

const sectionTitles: Record<string, string> = {
  '/dashboard/overview': 'Overview',
  '/dashboard/portfolio': 'Portfolio',
  '/dashboard/stcg-ltcg': 'STCG / LTCG Breakdown',
  '/dashboard/categories': 'Trade Categories',
  '/dashboard/harvesting': 'Tax Loss Harvesting',
  '/dashboard/carry-forward': 'Carry Forward Losses',
  '/dashboard/simulation': 'Tax Simulation',
  '/dashboard/itr-summary': 'ITR Summary',
  '/dashboard/guide': 'Guide',
  '/dashboard/learning': 'Learning Guide',
};

export default function DashboardLayout() {
  const trades = useStore(s => s.trades);
  const allTrades = useStore(s => s.allTrades);
  const selectedFY = useStore(s => s.selectedFY);
  const setSelectedFY = useStore(s => s.setSelectedFY);
  const clearData = useStore(s => s.clearData);
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showClearDialog, setShowClearDialog] = useState(false);
  const [visitedLearning, setVisitedLearning] = useState(
    () => !!localStorage.getItem('tlh-learning-visited')
  );

  // Mark learning guide as visited once the user navigates there
  useEffect(() => {
    if (location.pathname === '/dashboard/learning' && !visitedLearning) {
      setVisitedLearning(true);
      try { localStorage.setItem('tlh-learning-visited', '1'); } catch { /* noop */ }
    }
  }, [location.pathname, visitedLearning]);

  useEffect(() => {
    if (allTrades.length === 0) navigate('/landing');
  }, [allTrades, navigate]);

  // Close drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  if (allTrades.length === 0) return null;

  const sidebarNav = (
    <nav className={isMobile ? 'flex-1 px-3 space-y-0.5 overflow-y-auto' : 'flex-1 px-2 space-y-0.5'}>
      {navItems.map(item => (
        <div key={item.to} className="relative group">
          <NavLink
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                isActive
                  ? 'text-primary bg-primary/[0.08]'
                  : 'text-muted-foreground hover:bg-muted/30'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r ${item.special ? 'bg-secondary' : 'bg-primary'}`} />
                )}
                <item.icon className="w-4 h-4 flex-shrink-0" />
                {(isMobile || !isSidebarCollapsed) && (
                  <>
                    <span className="flex-1">{item.label}</span>
                    {item.badge && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary/15 text-secondary">{item.badge}</span>
                    )}
                  </>
                )}
              </>
            )}
          </NavLink>
          
          {/* Tooltip on hover when collapsed (desktop only) */}
          {!isMobile && isSidebarCollapsed && (
            <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 bg-slate-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50">
              {item.label}
              {item.badge && <span className="ml-2 text-secondary">({item.badge})</span>}
            </div>
          )}
        </div>
      ))}

      {/* Divider + Learning Guide special entry */}
      <div className={`mx-1 my-2 border-t border-border/50 ${isMobile ? 'mx-3' : ''}`} />
      <div className="relative group">
        <NavLink
          to="/dashboard/learning"
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
              isActive
                ? 'text-emerald-400 bg-emerald-950/60'
                : 'text-muted-foreground hover:bg-emerald-950/40 hover:text-emerald-300'
            }`
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r bg-emerald-500" />
              )}
              <GraduationCap className="w-4 h-4 flex-shrink-0" />
              {(isMobile || !isSidebarCollapsed) && (
                <>
                  <span className="flex-1">Learning Guide</span>
                  {!visitedLearning && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500 text-black font-bold animate-pulse">New</span>
                  )}
                </>
              )}
            </>
          )}
        </NavLink>
        {/* Tooltip on hover when collapsed (desktop only) */}
        {!isMobile && isSidebarCollapsed && (
          <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 bg-slate-800 text-white text-xs px-2 py-1 rounded whitespace-nowrap pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50">
            Learning Guide
            {!visitedLearning && <span className="ml-2 text-emerald-400">(New)</span>}
          </div>
        )}
      </div>
    </nav>
  );

  // --- MOBILE LAYOUT ---
  if (isMobile) {
    return (
      <div className="min-h-screen bg-background grid-bg flex flex-col">
        {/* Mobile top bar */}
        <header className="h-14 bg-[hsl(222,50%,8%)] border-b border-border flex items-center justify-between px-4 sticky top-0 z-30">
          <button onClick={() => setDrawerOpen(true)} className="p-2 -ml-2 hover:bg-muted/30 rounded-lg transition-colors">
            <Menu className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="font-semibold text-foreground text-sm truncate mx-2 flex-1 text-center">
            {sectionTitles[location.pathname] || 'Dashboard'}
          </h1>
          <span className="text-[10px] px-2 py-1 rounded-full bg-primary/10 text-primary inline-flex items-center gap-1 flex-shrink-0">
            <CheckCircle2 className="w-3 h-3" />
            {trades.length}
          </span>
        </header>

        {/* Drawer overlay */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex">
            {/* Backdrop */}
            <div className="fixed inset-0 bg-black/60" onClick={() => setDrawerOpen(false)} />
            {/* Drawer panel */}
            <div className="relative w-72 max-w-[85vw] bg-[hsl(222,50%,8%)] border-r border-border flex flex-col h-full z-10 animate-in slide-in-from-left duration-200">
              <div className="flex items-center justify-between px-4 py-4 border-b border-border/50">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-primary" />
                  <span className="font-bold text-foreground text-sm">StockTax Pro</span>
                </div>
                <button onClick={() => setDrawerOpen(false)} className="p-1.5 hover:bg-muted/30 rounded-lg transition-colors">
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              {sidebarNav}

              {/* Drawer footer */}
              <div className="p-4 border-t border-border/50 space-y-3">
                <BrokerManager />
                <select
                  value={selectedFY}
                  onChange={(e) => setSelectedFY(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg bg-muted text-muted-foreground font-mono border-none cursor-pointer focus:ring-1 focus:ring-primary"
                >
                  <option value="2022-23">FY 2022-23</option>
                  <option value="2023-24">FY 2023-24</option>
                  <option value="2024-25">FY 2024-25</option>
                  <option value="2025-26">FY 2025-26</option>
                  <option value="2026-27">FY 2026-27</option>
                </select>
                <button
                  onClick={() => { setDrawerOpen(false); setShowClearDialog(true); }}
                  className="w-full flex items-center justify-center gap-2 text-xs px-3 py-2 rounded-lg bg-red-900/20 text-red-400 hover:bg-red-900/30 border border-red-600/30 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear Data
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Page content */}
        <main className="flex-1 p-3">
          <Outlet />
        </main>

        {/* Clear Dialog (shared) */}
        <AlertDialog open={showClearDialog} onOpenChange={setShowClearDialog}>
          <AlertDialogContent className="bg-[hsl(222,50%,8%)] border border-border max-w-[90vw]">
            <AlertDialogHeader>
              <AlertDialogTitle className="text-foreground flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-red-400" />
                Clear All Data?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-muted-foreground">
                This will permanently delete all your imported trades, holdings, and carry-forward losses.
                You will need to re-import your Excel files.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-muted/30 text-muted-foreground border-border hover:bg-muted/50">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                className="bg-red-600 text-white hover:bg-red-700"
                onClick={() => {
                  clearData();
                  navigate('/landing');
                }}
              >
                Yes, Clear Everything
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  // --- DESKTOP LAYOUT ---
  return (
    <div className="min-h-screen bg-background grid-bg flex">
      {/* Sidebar */}
      <aside className={`${isSidebarCollapsed ? 'w-20' : 'w-56'} bg-[hsl(222,50%,8%)] border-r border-border flex flex-col fixed h-screen transition-all duration-300`}>
        <div className="flex items-center justify-between px-5 py-5">
          {!isSidebarCollapsed && (
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              <span className="font-bold text-foreground text-sm">StockTax Pro</span>
            </div>
          )}
          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="p-1.5 hover:bg-muted/30 rounded-lg transition-colors ml-auto"
            title={isSidebarCollapsed ? 'Expand' : 'Collapse'}
          >
            {isSidebarCollapsed ? (
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            ) : (
              <ChevronLeft className="w-4 h-4 text-muted-foreground" />
            )}
          </button>
        </div>

        {sidebarNav}

        {!isSidebarCollapsed && (
          <div className="p-4 space-y-3 border-t border-border/50">
            <BrokerManager />
            <div className="text-xs text-muted-foreground px-3 py-2 rounded-lg bg-muted/30">FY {selectedFY}</div>
          </div>
        )}
      </aside>

      {/* Main content */}
      <div className={`${isSidebarCollapsed ? 'ml-20' : 'ml-56'} flex-1 flex flex-col transition-all duration-300`}>
        {/* Top Bar */}
        <header className="h-14 bg-[hsl(222,50%,8%)] border-b border-border flex items-center justify-between px-6 sticky top-0 z-10">
          <h1 className="font-semibold text-foreground">{sectionTitles[location.pathname] || 'Dashboard'}</h1>
          <div className="flex items-center gap-4">
            <select
              value={selectedFY}
              onChange={(e) => setSelectedFY(e.target.value)}
              className="text-xs px-3 py-1.5 rounded-full bg-muted text-muted-foreground font-mono border-none cursor-pointer focus:ring-1 focus:ring-primary"
            >
              <option value="2022-23">FY 2022-23</option>
              <option value="2023-24">FY 2023-24</option>
              <option value="2024-25">FY 2024-25</option>
              <option value="2025-26">FY 2025-26</option>
              <option value="2026-27">FY 2026-27</option>
            </select>
            <span className="text-xs px-3 py-1.5 rounded-full bg-primary/10 text-primary inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {trades.length} trades loaded
            </span>
            
            <button
              onClick={() => setShowClearDialog(true)}
              className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-full bg-red-900/20 text-red-400 hover:bg-red-900/30 border border-red-600/30 transition-colors"
              title="Clear all data and go back to import"
            >
              <Trash2 className="w-3 h-3" />
              Clear Data
            </button>

            <AlertDialog open={showClearDialog} onOpenChange={setShowClearDialog}>
              <AlertDialogContent className="bg-[hsl(222,50%,8%)] border border-border">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-foreground flex items-center gap-2">
                    <Trash2 className="w-5 h-5 text-red-400" />
                    Clear All Data?
                  </AlertDialogTitle>
                  <AlertDialogDescription className="text-muted-foreground">
                    This will permanently delete all your imported trades, holdings, and carry-forward losses.
                    You will need to re-import your Excel files.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="bg-muted/30 text-muted-foreground border-border hover:bg-muted/50">
                    Cancel
                  </AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-red-600 text-white hover:bg-red-700"
                    onClick={() => {
                      clearData();
                      navigate('/landing');
                    }}
                  >
                    Yes, Clear Everything
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            
            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs text-muted-foreground">U</div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
