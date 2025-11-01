import React, { useState, Fragment, useEffect, useMemo, useRef } from 'react';
import { AppProvider, useAppContext, ThemeProvider } from './data';
import { View, ClassMember, Role } from './types';
import { MenuIcon, UsersIcon, CalendarIcon, HeartIcon, ChatBubbleIcon, ShieldIcon, UserCircleIcon, LogoutIcon, XIcon, NotificationBanner, Logo, ClipboardCheckIcon, DollarSignIcon, NewspaperIcon, BookOpenIcon, CogIcon, HomeIcon, ChevronDownIcon, FlagIcon, EyeIcon, EyeOffIcon, ReceiptIcon } from './components';
import { LoginScreen, DirectoryView, EventsView, PrayerView, ChatView, AdminView, AttendanceView, FinanceView, NewsView, RecipeView, ClassSelectionScreen, ClassSettingsView, DashboardView, CampaignsView, BillingView } from './features';
import { MemberProfile } from './components/directory/MemberProfile';

const NavItem: React.FC<{ icon: React.ReactNode; label: string; active: boolean; onClick: () => void; }> = ({ icon, label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg transition-colors ${
            active ? 'bg-primary-700 text-white' : 'text-slate-300 hover:bg-primary-900 hover:text-white'
        }`}
    >
        {icon}
        <span className="font-medium">{label}</span>
    </button>
);

const Sidebar: React.FC<{ activeView: View, setView: (view: View) => void, onLogout: () => void }> = ({ activeView, setView, onLogout }) => {
    const { currentClassInfo, hasPermission } = useAppContext();
    
    return (
        <div className="h-full bg-slate-800 text-white flex flex-col p-4">
            <div className="px-2 mb-4 text-center">
               <Logo className="w-full h-24 object-contain mb-2" src={currentClassInfo?.logoUrl} />
               <h2 className="font-bold text-lg text-slate-200">{currentClassInfo?.name}</h2>
            </div>
            <nav className="flex-grow space-y-2">
                {hasPermission('dashboard', 'view') && <NavItem icon={<HomeIcon />} label="Dashboard" active={activeView === 'dashboard'} onClick={() => setView('dashboard')} />}
                {hasPermission('directory', 'view') && <NavItem icon={<UsersIcon />} label="Directory" active={activeView === 'directory'} onClick={() => setView('directory')} />}
                {hasPermission('news', 'view') && <NavItem icon={<NewspaperIcon />} label="News" active={activeView === 'news'} onClick={() => setView('news')} />}
                {hasPermission('events', 'view') && <NavItem icon={<CalendarIcon />} label="Events" active={activeView === 'events'} onClick={() => setView('events')} />}
                {hasPermission('prayer', 'view') && <NavItem icon={<HeartIcon />} label="Prayer Wall" active={activeView === 'prayer'} onClick={() => setView('prayer')} />}
                {hasPermission('recipes', 'view') && <NavItem icon={<BookOpenIcon />} label="Recipes" active={activeView === 'recipes'} onClick={() => setView('recipes')} />}
                {hasPermission('campaigns', 'view') && <NavItem icon={<FlagIcon />} label="Campaigns" active={activeView === 'campaigns'} onClick={() => setView('campaigns')} />}
                {hasPermission('chat', 'view') && <NavItem icon={<ChatBubbleIcon />} label="Chat" active={activeView === 'chat'} onClick={() => setView('chat')} />}
                {hasPermission('attendance', 'view') && <NavItem icon={<ClipboardCheckIcon />} label="Attendance" active={activeView === 'attendance'} onClick={() => setView('attendance')} />}
                {hasPermission('finance', 'view') && <NavItem icon={<DollarSignIcon />} label="Finance" active={activeView === 'finance'} onClick={() => setView('finance')} />}
                {hasPermission('billing', 'view') && <NavItem icon={<ReceiptIcon />} label="Billing" active={activeView === 'billing'} onClick={() => setView('billing')} />}
                {hasPermission('admin', 'view') && <NavItem icon={<ShieldIcon />} label="Admin" active={activeView === 'admin'} onClick={() => setView('admin')} />}
                {hasPermission('settings', 'view') && <NavItem icon={<CogIcon />} label="Settings" active={activeView === 'settings'} onClick={() => setView('settings')} />}
            </nav>
            <div className="mt-auto">
                <NavItem icon={<UserCircleIcon />} label="My Profile" active={activeView === 'profile'} onClick={() => setView('profile')} />
                <NavItem icon={<LogoutIcon />} label="Logout" active={false} onClick={onLogout} />
            </div>
        </div>
    );
};

const Header: React.FC<{ onMenuClick: () => void, isOnline: boolean }> = ({ onMenuClick, isOnline }) => {
    const { currentUser, currentClassInfo, classes, selectClass, isCurrentUserVisible, toggleCurrentUserVisibility } = useAppContext();
    const [isSwitcherOpen, setSwitcherOpen] = useState(false);
    const [isStatusOpen, setIsStatusOpen] = useState(false);
    const switcherRef = useRef<HTMLDivElement>(null);
    const statusRef = useRef<HTMLDivElement>(null);

    const otherClasses = useMemo(() => {
        return classes.filter(c => c.id !== currentClassInfo?.id);
    }, [currentClassInfo, classes]);
    
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (switcherRef.current && !switcherRef.current.contains(event.target as Node)) setSwitcherOpen(false);
            if (statusRef.current && !statusRef.current.contains(event.target as Node)) setIsStatusOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);
    
    return (
        <header className="bg-white dark:bg-slate-800 dark:border-b dark:border-slate-700 shadow-sm flex items-center justify-between p-4 md:justify-end">
            <button onClick={onMenuClick} className="md:hidden text-slate-600 dark:text-slate-300">
                <MenuIcon />
            </button>
            <div className="flex items-center space-x-4">
                 {!isOnline && (
                    <div className="flex items-center rounded-full bg-amber-100 dark:bg-amber-800 dark:bg-opacity-50 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-200" title="You are offline. Some features may be limited.">
                        <span className="mr-1.5 h-2 w-2 rounded-full bg-amber-500"></span>
                        Offline Mode
                    </div>
                )}
                
                {currentUser?.role.name !== 'Global Admin' && (
                     <div className="relative" ref={switcherRef}>
                        <button 
                            onClick={() => setSwitcherOpen(!isSwitcherOpen)} 
                            className="flex items-center space-x-2 p-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700"
                        >
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{currentClassInfo?.name}</span>
                            <ChevronDownIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                        </button>
                        {isSwitcherOpen && (
                            <div className="absolute right-0 mt-2 w-56 origin-top-right bg-white dark:bg-slate-800 rounded-md shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-10">
                                <div className="py-1">
                                    {otherClasses.map(c => (
                                        <a href="#" key={c.id} onClick={(e) => { e.preventDefault(); selectClass(c.id); setSwitcherOpen(false); }} className="block px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700">
                                            {c.name}
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                 <div className="relative" ref={statusRef}>
                    <button onClick={() => setIsStatusOpen(prev => !prev)} className="flex items-center space-x-2 p-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700">
                         <span className={`h-2.5 w-2.5 rounded-full ${isCurrentUserVisible ? 'bg-green-500' : 'bg-slate-500'}`} />
                         <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{isCurrentUserVisible ? 'Visible' : 'Invisible'}</span>
                         <ChevronDownIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    </button>
                    {isStatusOpen && (
                        <div className="absolute right-0 mt-2 w-48 origin-top-right bg-white dark:bg-slate-800 rounded-md shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-10">
                             <a href="#" onClick={(e) => { e.preventDefault(); toggleCurrentUserVisibility(); setIsStatusOpen(false); }} className="flex items-center space-x-3 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700">
                                {isCurrentUserVisible ? <EyeOffIcon className="w-4 h-4"/> : <EyeIcon className="w-4 h-4"/>}
                                <span>{isCurrentUserVisible ? 'Appear Invisible' : 'Appear Visible'}</span>
                            </a>
                        </div>
                    )}
                 </div>
                
                <div className="flex items-center space-x-3">
                    <img src={currentUser?.photoUrl.value} alt="User" className="w-8 h-8 rounded-full"/>
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200 hidden sm:block">{currentUser?.name}</span>
                </div>
            </div>
        </header>
    );
};

const MainContent: React.FC = () => {
    const { currentUser, logout, hasPermission } = useAppContext();
    const [view, setView] = useState<View>(() => (currentUser?.defaultView || 'dashboard'));
    const [isSidebarOpen, setSidebarOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<ClassMember | null>(null);
    const [isOnline, setIsOnline] = useState(navigator.onLine);

    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);
    
    const handleSelectUser = (user: ClassMember) => setSelectedUser(user);
    const handleBackFromProfile = () => setSelectedUser(null);
    
    const renderView = () => {
        if (selectedUser) {
            const isAdmin = hasPermission('admin', 'edit');
            const isAdminEditMode = isAdmin && currentUser?.id !== selectedUser.id;
             return <MemberProfile user={selectedUser} onBack={handleBackFromProfile} isCurrentUserProfile={currentUser?.id === selectedUser.id} isAdminEditMode={isAdminEditMode}/>;
        }
        if (view === 'profile' && currentUser) {
            return <MemberProfile user={currentUser} onBack={() => setView('dashboard')} isCurrentUserProfile={true} />
        }

        const VIEW_MAP: Record<View, React.ReactNode> = {
            dashboard: <DashboardView setView={setView} />,
            directory: <DirectoryView onSelectUser={handleSelectUser} />,
            events: <EventsView />,
            prayer: <PrayerView />,
            attendance: <AttendanceView />,
            finance: <FinanceView />,
            billing: <BillingView />,
            news: <NewsView />,
            recipes: <RecipeView />,
            campaigns: <CampaignsView />,
            chat: <ChatView />,
            admin: <AdminView onSelectUser={handleSelectUser} />,
            settings: <ClassSettingsView />,
            profile: null, // Handled above
        };

        if (hasPermission(view as keyof Role['permissions'], 'view')) {
            return VIEW_MAP[view] || <DashboardView setView={setView} />;
        }

        return (
            <div className="text-center p-8">
                <h2 className="text-2xl font-bold text-red-600 mb-2">Access Denied</h2>
                <p className="text-slate-600 dark:text-slate-300">You do not have permission to view this page.</p>
            </div>
        );
    };
    
    return (
        <div className="md:flex h-screen bg-slate-100 dark:bg-slate-900">
            <div className={`fixed inset-0 bg-black bg-opacity-50 z-30 md:hidden ${isSidebarOpen ? 'block' : 'hidden'}`} onClick={() => setSidebarOpen(false)}></div>
            <div className={`fixed top-0 left-0 h-full w-64 z-40 transform transition-transform md:hidden ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <Sidebar activeView={view} setView={(v) => { setView(v); setSidebarOpen(false); setSelectedUser(null); }} onLogout={logout}/>
            </div>

            <div className="hidden md:block md:w-64 md:flex-shrink-0">
                <Sidebar activeView={view} setView={(v) => { setView(v); setSelectedUser(null); }} onLogout={logout} />
            </div>

            <div className="flex-1 flex flex-col overflow-hidden">
                <Header onMenuClick={() => setSidebarOpen(true)} isOnline={isOnline} />
                <main className="flex-1 overflow-y-auto p-6 relative">
                    {renderView()}
                </main>
            </div>
        </div>
    );
}

const AppContent: React.FC = () => {
    const { selectedClassId } = useAppContext();

    if (!selectedClassId) {
        return <ClassSelectionScreen />;
    }
    return (
        <ThemeProvider>
            <MainContent />
        </ThemeProvider>
    );
};

const LoadingScreen = () => (
    <div className="flex items-center justify-center min-h-screen bg-slate-200 dark:bg-slate-900">
        <p className="text-slate-500">Loading...</p>
    </div>
);

const AppContainer: React.FC = () => {
    const { currentUser, checkAuth } = useAppContext();
    const [isLoading, setIsLoading] = useState(true);
    
    useEffect(() => {
        checkAuth().finally(() => setIsLoading(false));
    }, [checkAuth]);

    if (isLoading) {
        return <LoadingScreen />;
    }

    if (!currentUser) {
        return <LoginScreen />;
    }
    
    return <AppContent />;
}

function App() {
  return (
    <AppProvider>
        <AppContainer />
    </AppProvider>
  );
}

export default App;