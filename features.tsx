import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useAppContext } from './data';
import { User, PrayerStatus, PrivacySetting, Event, PrayerRequest, AttendanceRecord, FinancialRecord, NewsArticle, Recipe, ClassMember, ClassInfo, View, DashboardSettings, DashboardWidgetSettings, DateWithYearPreference, FinancialAccount, Role, Permissions, PermissionSet, CustomLabels, Campaign, CampaignTransaction, NewsletterContentOptions, BillingRecord, PaymentRecord } from './types';
import { 
    Button, Input, Card, Modal, Toggle, HeartIcon, UsersIcon, CheckCircleIcon, Logo, Textarea, Select, ViewGridIcon, 
    ViewListIcon, ContactCardIcon, TrashIcon, PencilIcon, CameraIcon, PaperAirplaneIcon, CogIcon, DollarSignIcon, NewspaperIcon, CalendarIcon, HomeIcon, StarIcon, FlagIcon, ProgressBar, ReceiptIcon, XIcon
} from './components';
import { io, Socket } from 'socket.io-client';


// Login Screen Component
export const LoginScreen: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [selectedClassId, setSelectedClassId] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { login, classes } = useAppContext();

    useEffect(() => {
        if (classes.length > 0 && !selectedClassId) {
            setSelectedClassId(classes[0].id);
        }
    }, [classes, selectedClassId]);

    const selectedClass = useMemo(() => classes.find(c => c.id === selectedClassId), [classes, selectedClassId]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!selectedClassId) {
            setError('Please select a community.');
            return;
        }
        setIsLoading(true);
        const success = await login(email, password, selectedClassId);
        if (!success) {
            setError('Invalid credentials, account is inactive, or you do not belong to this community.');
        }
        setIsLoading(false);
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-slate-200 dark:bg-slate-900">
            <Card className="w-full max-w-sm p-8">
                <div className="text-center mb-6">
                    <Logo className="w-40 h-24 object-contain mx-auto mb-4" src={selectedClass?.logoUrl} />
                    <h1 className="text-3xl font-bold text-primary-700">Community Hub</h1>
                    <p className="text-slate-500 dark:text-slate-400">Sign in to your account</p>
                </div>
                <form onSubmit={handleLogin} className="space-y-4">
                    {classes.length > 0 ? (
                        <Select label="Select Community" id="class-select" value={selectedClassId} onChange={e => setSelectedClassId(e.target.value)}>
                            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </Select>
                    ) : <p className="text-center text-sm text-slate-500">Loading communities...</p>}
                    <Input label="Email" id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
                    <Input label="Password" id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
                    {error && <p className="text-sm text-red-600">{error}</p>}
                    <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
                        {isLoading ? 'Signing In...' : 'Sign In'}
                    </Button>
                </form>
            </Card>
        </div>
    );
};

// Class Selection Screen for Global Admin
export const ClassSelectionScreen: React.FC = () => {
    const { classes, selectClass, currentUser } = useAppContext();
    return (
        <div className="flex items-center justify-center min-h-screen bg-slate-200 dark:bg-slate-900">
            <Card className="w-full max-w-md p-8">
                <h1 className="text-2xl font-bold text-center text-slate-800 dark:text-slate-100 mb-2">Welcome, {currentUser?.name}!</h1>
                <p className="text-center text-slate-500 dark:text-slate-400 mb-6">Please select a community to view.</p>
                <div className="space-y-3">
                    {classes.map(c => (
                        <button 
                            key={c.id} 
                            onClick={() => selectClass(c.id)}
                            className="w-full text-left p-4 bg-white dark:bg-slate-800 rounded-lg shadow-sm hover:shadow-md hover:bg-slate-50 dark:hover:bg-slate-700 transition-all border dark:border-slate-700"
                        >
                            <div className="flex items-center space-x-4">
                                <img src={c.logoUrl} alt={c.name} className="w-12 h-12 object-contain" />
                                <span className="font-semibold text-slate-700 dark:text-slate-200">{c.name}</span>
                            </div>
                        </button>
                    ))}
                </div>
            </Card>
        </div>
    );
};

// Dashboard View Component
export const DashboardView: React.FC<{ setView: (view: View) => void }> = ({ setView }) => {
    const { currentUser, currentClassInfo, events, prayerRequests, newsArticles, financialRecords, campaigns, campaignTransactions, users, hasPermission } = useAppContext();

    if (!currentClassInfo) return null;
    const settings = currentClassInfo.dashboardSettings;
    
    const upcomingEvents = useMemo(() => {
        if (!settings.upcomingEvents.enabled || !hasPermission('events', 'view')) return [];
        return events
            .filter(e => new Date(e.date) >= new Date())
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
            .slice(0, settings.upcomingEvents.count);
    }, [events, settings.upcomingEvents, hasPermission]);
    
    const activePrayers = useMemo(() => {
        if (!settings.activePrayers.enabled || !hasPermission('prayer', 'view')) return { totalActive: 0, latest: []};
        const active = prayerRequests.filter(p => p.status === PrayerStatus.Active)
            .sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, settings.activePrayers.count);
        return {
            totalActive: prayerRequests.filter(p => p.status === PrayerStatus.Active).length,
            latest: active
        }
    }, [prayerRequests, settings.activePrayers, hasPermission]);
    
    const latestNews = useMemo(() => {
        if (!settings.latestNews.enabled || !hasPermission('news', 'view')) return [];
        return newsArticles
            .sort((a, b) => {
                if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            })
            .slice(0, settings.latestNews.count);
    }, [newsArticles, settings.latestNews, hasPermission]);

    const recentPayouts = useMemo(() => {
        if (!settings.recentPayouts.enabled || !hasPermission('finance', 'view')) return [];
        return financialRecords
            .filter(r => r.type === 'expense')
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .slice(0, settings.recentPayouts.count);
    }, [financialRecords, settings.recentPayouts, hasPermission]);

    const upcomingMilestones = useMemo(() => {
        if (!settings.upcomingMilestones.enabled || !hasPermission('directory', 'view')) return [];
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const currentYear = today.getFullYear();

        const milestones = users.flatMap(user => {
            const userMilestones = [];
            if (user.birthday.shared && user.birthday.value.date) {
                const [year, month, day] = user.birthday.value.date.split('-').map(Number);
                userMilestones.push({
                    user,
                    type: 'Birthday',
                    originalDate: new Date(year, month - 1, day),
                    showYear: user.birthday.value.showYear,
                });
            }
            if (user.anniversary.shared && user.anniversary.value.date) {
                 const [year, month, day] = user.anniversary.value.date.split('-').map(Number);
                userMilestones.push({
                    user,
                    type: 'Anniversary',
                    originalDate: new Date(year, month - 1, day),
                    showYear: user.anniversary.value.showYear,
                });
            }
            return userMilestones;
        });

        const sorted = milestones
            .map(milestone => {
                const date = milestone.originalDate;
                const dateThisYear = new Date(currentYear, date.getMonth(), date.getDate());
                
                let nextOccurrence;
                if (dateThisYear < today) {
                    nextOccurrence = new Date(currentYear + 1, date.getMonth(), date.getDate());
                } else {
                    nextOccurrence = dateThisYear;
                }

                return { ...milestone, nextOccurrence };
            })
            .sort((a, b) => a.nextOccurrence.getTime() - b.nextOccurrence.getTime());

        return sorted.slice(0, settings.upcomingMilestones.count);
    }, [users, settings.upcomingMilestones, hasPermission]);

    const activeCampaigns = useMemo(() => {
        if (!settings.activeCampaigns.enabled || !hasPermission('campaigns', 'view')) return [];
        const now = new Date().toISOString().split('T')[0];
        return campaigns
            .filter(c => c.startDate <= now && c.endDate >= now)
            .slice(0, settings.activeCampaigns.count);
    }, [campaigns, settings.activeCampaigns, hasPermission]);


    const DashboardCard: React.FC<{
        title: string;
        icon: React.ReactNode;
        view: View;
        children: React.ReactNode;
        className?: string;
    }> = ({ title, icon, view, children, className }) => (
        <Card className={`flex flex-col ${className}`}>
            <div className="p-4 border-b dark:border-slate-700">
                <h3 className="flex items-center space-x-2 text-lg font-bold text-slate-800 dark:text-slate-100">
                    {icon}
                    <span>{title}</span>
                </h3>
            </div>
            <div className="p-4 flex-grow">{children}</div>
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 text-right">
                <Button variant="secondary" size="sm" onClick={() => setView(view)}>View All</Button>
            </div>
        </Card>
    );

    return (
        <div>
            <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mb-2">Welcome, {currentUser?.name}!</h1>
            <p className="text-slate-600 dark:text-slate-400 mb-8">Here's a summary of what's happening in your {currentClassInfo.typeLabel.toLowerCase()}.</p>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {settings.upcomingEvents.enabled && hasPermission('events', 'view') && (
                    <DashboardCard title="Upcoming Events" icon={<CalendarIcon />} view="events">
                        {upcomingEvents.length > 0 ? (
                            <ul className="space-y-3">
                                {upcomingEvents.map(event => (
                                    <li key={event.id} className="flex items-center space-x-3">
                                        <div className="flex-shrink-0 text-center bg-primary-100 dark:bg-primary-900/50 p-2 rounded-md">
                                            <span className="block text-sm font-bold text-primary-700 dark:text-primary-300">{new Date(event.date).toLocaleDateString(undefined, { month: 'short' })}</span>
                                            <span className="block text-lg font-bold text-slate-800 dark:text-slate-200 -mt-1">{new Date(event.date).getDate()}</span>
                                        </div>
                                        <div>
                                            <p className="font-semibold text-slate-700 dark:text-slate-200">{event.title}</p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">{new Date(event.date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : <p className="text-slate-500 dark:text-slate-400">No upcoming events.</p>}
                    </DashboardCard>
                )}
                
                 {settings.upcomingMilestones.enabled && hasPermission('directory', 'view') && (
                    <DashboardCard title="Upcoming Milestones" icon={<StarIcon />} view="directory">
                        {upcomingMilestones.length > 0 ? (
                            <ul className="space-y-3">
                                {upcomingMilestones.map((milestone, index) => {
                                    const years = milestone.showYear ? new Date().getFullYear() - milestone.originalDate.getFullYear() : null;
                                    return (
                                        <li key={milestone.user.id + milestone.type + index} className="flex items-center space-x-3">
                                            <div className="flex-shrink-0 text-center bg-purple-100 dark:bg-purple-900/50 p-2 rounded-md w-16">
                                                <span className="block text-sm font-bold text-purple-700 dark:text-purple-300">{milestone.nextOccurrence.toLocaleDateString(undefined, { month: 'short' })}</span>
                                                <span className="block text-lg font-bold text-slate-800 dark:text-slate-200 -mt-1">{milestone.nextOccurrence.getDate()}</span>
                                            </div>
                                            <div>
                                                <p className="font-semibold text-slate-700 dark:text-slate-200">{milestone.user.name}</p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {milestone.type}
                                                    {years !== null && ` (${years} years)`}
                                                </p>
                                            </div>
                                        </li>
                                    )
                                })}
                            </ul>
                        ) : <p className="text-slate-500 dark:text-slate-400">No upcoming birthdays or anniversaries.</p>}
                    </DashboardCard>
                )}


                {settings.activePrayers.enabled && hasPermission('prayer', 'view') && (
                    <DashboardCard title="Prayer Wall" icon={<HeartIcon />} view="prayer">
                        <div className="text-center mb-4">
                            <p className="text-4xl font-bold text-primary-600">{activePrayers.totalActive}</p>
                            <p className="text-sm text-slate-500 dark:text-slate-400">Active Prayer Requests</p>
                        </div>
                        {activePrayers.latest.length > 0 ? (
                            <ul className="space-y-2 text-sm">
                                {activePrayers.latest.map(prayer => (
                                    <li key={prayer.id} className="p-2 bg-slate-50 dark:bg-slate-700/50 rounded-md">
                                        <p className="font-semibold truncate text-slate-700 dark:text-slate-200">{prayer.title}</p>
                                    </li>
                                ))}
                            </ul>
                        ) : <p className="text-slate-500 dark:text-slate-400 text-center">No active prayer requests.</p>}
                    </DashboardCard>
                )}

                 {settings.activeCampaigns.enabled && hasPermission('campaigns', 'view') && (
                    <DashboardCard title="Active Campaigns" icon={<FlagIcon />} view="campaigns">
                        {activeCampaigns.length > 0 ? (
                             <ul className="space-y-4">
                                {activeCampaigns.map(campaign => {
                                    const transactions = campaignTransactions.filter(t => t.campaignId === campaign.id);
                                    const donations = transactions.filter(t => t.type === 'donation').reduce((sum, t) => sum + t.amount, 0);
                                    const expenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
                                    const net = donations - expenses;
                                    return (
                                        <li key={campaign.id}>
                                            <p className="font-semibold text-slate-700 dark:text-slate-200">{campaign.title}</p>
                                            <div className="flex items-center space-x-2 text-sm mt-1">
                                                <ProgressBar value={net} max={campaign.goalAmount} />
                                                <span className="font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                                    {Math.round((net/campaign.goalAmount)*100)}%
                                                </span>
                                            </div>
                                        </li>
                                    )
                                })}
                            </ul>
                        ) : <p className="text-slate-500 dark:text-slate-400 text-center">No active campaigns.</p>}
                    </DashboardCard>
                 )}

                {settings.latestNews.enabled && hasPermission('news', 'view') && (
                     <DashboardCard title="Latest News" icon={<NewspaperIcon />} view="news" className="lg:col-span-2">
                        {latestNews.length > 0 ? (
                            <ul className="space-y-4">
                                {latestNews.map(article => {
                                    const author = users.find(u => u.id === article.authorId);
                                    return (
                                        <li key={article.id}>
                                            {article.isPinned && <p className="text-xs font-bold text-primary-600 mb-1">📌 PINNED</p>}
                                            <h4 className="font-bold text-slate-800 dark:text-slate-100">{article.title}</h4>
                                            <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">By {author?.name} on {new Date(article.createdAt).toLocaleDateString()}</p>
                                            <p className="text-slate-600 dark:text-slate-300 line-clamp-2">{article.content}</p>
                                        </li>
                                    );
                                })}
                            </ul>
                        ): <p className="text-slate-500 dark:text-slate-400">No news or announcements.</p>}
                    </DashboardCard>
                )}

                {hasPermission('finance', 'view') && settings.recentPayouts.enabled && (
                    <DashboardCard title="Recent Payouts" icon={<DollarSignIcon />} view="finance">
                        {recentPayouts.length > 0 ? (
                            <table className="w-full text-sm">
                                <tbody>
                                {recentPayouts.map(payout => (
                                    <tr key={payout.id} className="border-b dark:border-slate-700">
                                        <td className="py-2 pr-2 text-slate-600 dark:text-slate-400">{new Date(payout.date).toLocaleDateString()}</td>
                                        <td className="py-2 pr-2 font-medium text-slate-700 dark:text-slate-200">{payout.title}</td>
                                        <td className="py-2 text-right font-semibold text-red-600">${payout.amount.toFixed(2)}</td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        ) : <p className="text-slate-500 dark:text-slate-400">No recent expenses.</p>}
                    </DashboardCard>
                )}

            </div>
        </div>
    );
};


// Directory View Component
export const DirectoryView: React.FC<{ onSelectUser: (user: ClassMember) => void }> = ({ onSelectUser }) => {
    const { users, attendanceRecords, currentUser, hasPermission, isUserOnline } = useAppContext();
    const [viewMode, setViewMode] = useState<'grid' | 'list' | 'contact'>('grid');
    
    const lastClassAttendance = useMemo(() => {
        const classRecords = attendanceRecords
            .filter(r => r.eventType === 'class')
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        
        const lastAttendanceMap = new Map<string, string>();

        users.forEach(user => {
            const lastRecord = classRecords.find(record => record.presentMembers.includes(user.id));
            if (lastRecord) {
                lastAttendanceMap.set(user.id, new Date(lastRecord.date).toLocaleDateString());
            }
        });
        
        return lastAttendanceMap;
    }, [users, attendanceRecords]);


    const ViewSwitcherButton: React.FC<{
        label: string;
        isActive: boolean;
        onClick: () => void;
        children: React.ReactNode;
    }> = ({ label, isActive, onClick, children }) => (
        <button
            onClick={onClick}
            className={`p-2 rounded-md transition-colors ${isActive ? 'bg-primary-600 text-white shadow-md' : 'bg-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600'}`}
            aria-label={label}
            title={label}
        >
            {children}
        </button>
    );

    const renderGridView = () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 animate-fade-in-down">
            {users.map(user => {
                 const lastAttended = lastClassAttendance.get(user.id);
                 const online = isUserOnline(user.id);
                 return (
                    <Card key={user.id} onClick={() => onSelectUser(user)} className="text-center p-4">
                        <div className="relative w-24 h-24 mx-auto mb-4">
                            <img src={user.photoUrl.value} alt={user.name} className="w-24 h-24 rounded-full" />
                            {online && <span className="absolute bottom-1 right-1 block h-5 w-5 rounded-full bg-green-500 ring-4 ring-white dark:ring-slate-800" title="Online"></span>}
                        </div>
                        <h3 className="font-semibold text-slate-800 dark:text-slate-100">{user.name}</h3>
                        {user.status.shared && user.status.value && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">"{user.status.value}"</p>}
                        {lastAttended && hasPermission('attendance', 'view') && <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">Last Attended: {lastAttended}</p>}
                        {user.id === currentUser?.id && <span className="text-xs text-primary-600 font-semibold">(You)</span>}
                    </Card>
                 )
            })}
        </div>
    );

    const formatMilestoneDate = (milestone: DateWithYearPreference): string => {
        if (!milestone.date) return "N/A";
        const [year, month, day] = milestone.date.split('-').map(Number);
        const date = new Date(year, month - 1, day);
        if (isNaN(date.getTime())) return "N/A";

        const options: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric' };
        if (milestone.showYear) {
            options.year = 'numeric';
        }
        return date.toLocaleDateString(undefined, options);
    };

    const renderListView = () => (
        <div className="space-y-4 animate-fade-in-down">
            {users.map(user => {
                const lastAttended = lastClassAttendance.get(user.id);
                const canViewPrivateInfo = hasPermission('directory', 'view') || currentUser?.id === user.id;
                const online = isUserOnline(user.id);

                const birthdayInfo = (user.birthday.shared || canViewPrivateInfo) && user.birthday.value.date ? { ...user.birthday.value } : null;
                const anniversaryInfo = (user.anniversary.shared || canViewPrivateInfo) && user.anniversary.value.date ? { ...user.anniversary.value } : null;

                return (
                    <Card key={user.id} onClick={() => onSelectUser(user)} className="p-4 flex items-center space-x-4">
                        <div className="relative flex-shrink-0">
                           <img src={user.photoUrl.value} alt={user.name} className="w-16 h-16 rounded-full" />
                           {online && <span className="absolute bottom-0 right-0 block h-4 w-4 rounded-full bg-green-500 ring-2 ring-white dark:ring-slate-800" title="Online"></span>}
                        </div>
                        <div className="flex-grow">
                            <h3 className="font-semibold text-slate-800 dark:text-slate-100">{user.name}
                               {user.id === currentUser?.id && <span className="text-xs text-primary-600 font-semibold ml-2">(You)</span>}
                            </h3>
                            {user.status.shared && user.status.value && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">"{user.status.value}"</p>}
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-2 space-y-1">
                                {(user.spouse.shared && user.spouse.value) && <p>Spouse: {user.spouse.value}</p>}
                                {(user.children.shared && user.children.value.length > 0) && <p>Children: {user.children.value.join(', ')}</p>}
                                {birthdayInfo && <p>🎂 Birthday: {formatMilestoneDate(birthdayInfo)}</p>}
                                {anniversaryInfo && <p>💕 Anniversary: {formatMilestoneDate(anniversaryInfo)}</p>}
                                {hasPermission('attendance', 'view') && <p>Last Attended: {lastAttended || 'N/A'}</p>}
                            </div>
                        </div>
                    </Card>
                )
            })}
        </div>
    );
    
    const renderContactView = () => (
        <Card className="overflow-x-auto animate-fade-in-down">
            <table className="w-full text-sm text-left text-slate-600 dark:text-slate-300">
                <thead className="text-xs text-slate-700 dark:text-slate-300 uppercase bg-slate-50 dark:bg-slate-700">
                    <tr>
                        <th scope="col" className="px-6 py-3">Name</th>
                        <th scope="col" className="px-6 py-3">Phone</th>
                        <th scope="col" className="px-6 py-3">Email</th>
                    </tr>
                </thead>
                <tbody>
                    {users.map(user => {
                         const canViewPrivateInfo = hasPermission('directory', 'view') || currentUser?.id === user.id;
                         const online = isUserOnline(user.id);
                         return (
                            <tr key={user.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 cursor-pointer" onClick={() => onSelectUser(user)}>
                                <th scope="row" className="px-6 py-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                                    <div className="flex items-center space-x-2">
                                        {online && <span className="h-2 w-2 rounded-full bg-green-500" title="Online"></span>}
                                        <span>{user.name}</span>
                                        {user.id === currentUser?.id && <span className="text-xs text-primary-600 font-semibold ml-2">(You)</span>}
                                    </div>
                                </th>
                                <td className="px-6 py-4">
                                    {(user.phone.shared || canViewPrivateInfo) && user.phone.value ? (
                                        <a href={`tel:${user.phone.value}`} onClick={e => e.stopPropagation()} className="text-primary-600 hover:underline">{user.phone.value}</a>
                                    ) : (
                                        <span className="italic text-slate-400">Not shared</span>
                                    )}
                                </td>
                                <td className="px-6 py-4">
                                    <a href={`mailto:${user.email}`} onClick={e => e.stopPropagation()} className="text-primary-600 hover:underline">{user.email}</a>
                                </td>
                            </tr>
                         )
                    })}
                </tbody>
            </table>
        </Card>
    );


    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Member Directory</h2>
                <div className="flex items-center space-x-1 p-1 bg-slate-200 dark:bg-slate-700 rounded-lg">
                   <ViewSwitcherButton label="Grid View" isActive={viewMode === 'grid'} onClick={() => setViewMode('grid')}>
                        <ViewGridIcon />
                   </ViewSwitcherButton>
                    <ViewSwitcherButton label="List View" isActive={viewMode === 'list'} onClick={() => setViewMode('list')}>
                        <ViewListIcon />
                   </ViewSwitcherButton>
                    <ViewSwitcherButton label="Contact View" isActive={viewMode === 'contact'} onClick={() => setViewMode('contact')}>
                        <ContactCardIcon />
                   </ViewSwitcherButton>
                </div>
            </div>
            {viewMode === 'grid' && renderGridView()}
            {viewMode === 'list' && renderListView()}
            {viewMode === 'contact' && renderContactView()}
        </div>
    );
};


// Events View Component
export const EventsView: React.FC = () => {
    const { events, users, toggleRsvp, addEvent, updateEvent, deleteEvent, currentUser, currentClassInfo, hasPermission } = useAppContext();
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingEvent, setEditingEvent] = useState<Event | null>(null);

    const canManageEvents = hasPermission('events', 'edit');

    const openAddModal = () => {
        setEditingEvent(null);
        setIsModalOpen(true);
    };

    const openEditModal = (event: Event) => {
        setEditingEvent(event);
        setIsModalOpen(true);
    };

    const sortedEvents = useMemo(() => [...events].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()), [events]);
    
    const now = new Date();
    const upcomingEvents = sortedEvents.filter(e => new Date(e.date) >= now);
    const pastEvents = sortedEvents.filter(e => new Date(e.date) < now).reverse();

    const EventForm: React.FC<{ event: Event | null, onClose: () => void }> = ({ event, onClose }) => {
        const [title, setTitle] = useState(event?.title || '');
        const [description, setDescription] = useState(event?.description || '');
        const [date, setDate] = useState(event ? event.date.split('T')[0] : '');
        const [time, setTime] = useState(event ? new Date(event.date).toTimeString().substring(0,5) : '18:00');
        const [eventType, setEventType] = useState<'class' | 'special'>(event?.eventType || 'class');
        const [photoUrl, setPhotoUrl] = useState(event?.photoUrl || '');
        const [photoPreview, setPhotoPreview] = useState(event?.photoUrl || '');
        const fileInputRef = useRef<HTMLInputElement>(null);

        const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0];
            if (file) {
                const reader = new FileReader();
                reader.onloadend = () => {
                    setPhotoUrl(reader.result as string);
                    setPhotoPreview(reader.result as string);
                };
                reader.readAsDataURL(file);
            }
        };

        const handleSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            if (!title.trim() || !description.trim() || !date || !time) {
                alert('Please fill out all fields.');
                return;
            }
            const fullDate = new Date(`${date}T${time}`).toISOString();
            
            if (event) {
                updateEvent({ ...event, title, description, date: fullDate, eventType, photoUrl });
            } else {
                addEvent({ title, description, date: fullDate, eventType, photoUrl });
            }
            onClose();
        };

        return (
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input label="Event Title" id="event-title" value={title} onChange={e => setTitle(e.target.value)} required />
                <Textarea label="Description" id="event-desc" value={description} onChange={e => setDescription(e.target.value)} rows={4} required />
                <div className="grid grid-cols-2 gap-4">
                    <Input label="Date" id="event-date" type="date" value={date} onChange={e => setDate(e.target.value)} required />
                    <Input label="Time" id="event-time" type="time" value={time} onChange={e => setTime(e.target.value)} required />
                </div>
                <Select label="Event Type" id="event-type" value={eventType} onChange={e => setEventType(e.target.value as 'class' | 'special')}>
                    <option value="class">{currentClassInfo?.typeLabel || 'Class'}</option>
                    <option value="special">Special Event</option>
                </Select>
                 <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Event Photo</label>
                    <div className="mt-1 flex items-center space-x-4 p-2 border border-slate-300 dark:border-slate-600 rounded-md">
                        {photoPreview ? (
                            <img src={photoPreview} alt="Preview" className="w-24 h-16 object-cover rounded" />
                        ) : (
                            <div className="w-24 h-16 bg-slate-200 dark:bg-slate-700 rounded flex items-center justify-center text-slate-500 dark:text-slate-400">
                                <CameraIcon className="w-8 h-8"/>
                            </div>
                        )}
                        <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" ref={fileInputRef}/>
                        <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()}>Upload Photo</Button>
                    </div>
                </div>
                <div className="pt-4 flex justify-end space-x-2">
                    <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button type="submit">{event ? 'Save Changes' : 'Create Event'}</Button>
                </div>
            </form>
        )
    };
    
    const EventCard: React.FC<{event: Event}> = ({event}) => {
        const isAttending = currentUser ? event.attendees.includes(currentUser.id) : false;
        const now = new Date().getTime();
        const eventTime = new Date(event.date).getTime();
        const twoHours = 2 * 60 * 60 * 1000;
        const oneHour = 1 * 60 * 60 * 1000;
        
        const isLive = eventTime <= now && eventTime > (now - twoHours);
        const isSoon = eventTime > now && eventTime < (now + oneHour);

        let badge = null;
        if (isLive) {
            badge = <span className="absolute top-2 right-2 text-xs font-bold px-2 py-1 rounded-full bg-red-500 text-white animate-pulse">LIVE</span>;
        } else if (isSoon) {
            badge = <span className="absolute top-2 right-2 text-xs font-bold px-2 py-1 rounded-full bg-amber-500 text-white">SOON</span>;
        }

        return (
            <Card onClick={() => setSelectedEvent(event)} className={`relative ${isLive ? 'border-2 border-red-500' : ''} ${isSoon ? 'border-2 border-amber-500' : ''}`}>
                {event.photoUrl && <img src={event.photoUrl} alt={event.title} className="h-40 w-full object-cover" />}
                <div className="p-4 relative">
                    {badge}
                    {event.eventType === 'special' && !isLive && !isSoon && (
                        <span className="absolute top-2 right-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                            Special
                        </span>
                    )}
                    <p className="text-sm font-semibold text-primary-600">{new Date(event.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{new Date(event.date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</p>
                    <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mt-2">{event.title}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">{event.description}</p>
                    <div className="mt-4 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
                        <div className="flex items-center">
                            <UsersIcon className="w-4 h-4 mr-1"/>
                            <span>{event.attendees.length} attending</span>
                        </div>
                         {isAttending && (
                            <div className="flex items-center text-green-600 font-semibold">
                                <CheckCircleIcon className="w-4 h-4 mr-1"/>
                                <span>Going</span>
                            </div>
                        )}
                    </div>
                </div>
            </Card>
        );
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Events</h2>
                 {canManageEvents && <Button onClick={openAddModal}>Add Event</Button>}
            </div>

            <h3 className="text-xl font-semibold text-slate-700 dark:text-slate-200 mb-4">Upcoming Events</h3>
            {upcomingEvents.length > 0 ? (
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {upcomingEvents.map(event => <EventCard key={event.id} event={event} />)}
                </div>
            ) : <p className="text-slate-500 dark:text-slate-400">No upcoming events.</p>}

            <h3 className="text-xl font-semibold text-slate-700 dark:text-slate-200 mt-8 mb-4">Past Events</h3>
             {pastEvents.length > 0 ? (
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 opacity-70">
                    {pastEvents.map(event => <EventCard key={event.id} event={event} />)}
                </div>
            ) : <p className="text-slate-500 dark:text-slate-400">No past events.</p>}
            
            <Modal isOpen={!!selectedEvent} onClose={() => setSelectedEvent(null)} title={selectedEvent?.title ?? ''}>
               {selectedEvent && currentUser && (
                    <div className="space-y-4">
                        {selectedEvent.photoUrl && <img src={selectedEvent.photoUrl} alt={selectedEvent.title} className="w-full h-48 object-cover rounded-lg" />}
                        {selectedEvent.eventType === 'special' && (
                            <div className="text-center">
                                <span className="text-sm font-bold px-3 py-1 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                                    ✨ Special Event ✨
                                </span>
                            </div>
                        )}
                        <p className="text-slate-600 dark:text-slate-300">{selectedEvent.description}</p>
                        <div>
                            <h4 className="font-semibold text-slate-700 dark:text-slate-200">Attendees ({selectedEvent.attendees.length})</h4>
                            <ul className="list-disc list-inside text-sm text-slate-500 dark:text-slate-400 h-24 overflow-y-auto">
                                {selectedEvent.attendees.map(id => <li key={id}>{users.find(u=>u.id === id)?.name}</li>)}
                                {selectedEvent.attendees.length === 0 && <li>No one yet.</li>}
                            </ul>
                        </div>
                         {selectedEvent.foodList.length > 0 && (
                            <div>
                                <h4 className="font-semibold text-slate-700 dark:text-slate-200">Food List</h4>
                                <ul className="text-sm text-slate-500 dark:text-slate-400">
                                    {selectedEvent.foodList.map((food, i) => (
                                        <li key={i} className="flex justify-between">
                                            <span>{food.item}</span>
                                            <span className="font-medium">{food.broughtBy ? users.find(u=>u.id === food.broughtBy)?.name : 'Needed'}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                         )}
                        <div className="pt-4 border-t dark:border-slate-700 mt-4 space-y-2">
                             {canManageEvents && new Date(selectedEvent.date) >= now && (
                                <div className="flex space-x-2">
                                    <Button onClick={() => { openEditModal(selectedEvent); setSelectedEvent(null); }} className="w-full flex-1" variant="secondary" size="md">
                                        <PencilIcon className="w-4 h-4 mr-2" /> Edit
                                    </Button>
                                    {hasPermission('events', 'delete') && (
                                      <Button onClick={() => { if(window.confirm('Are you sure?')) { deleteEvent(selectedEvent.id); setSelectedEvent(null); }}} className="w-full flex-1" variant="secondary" size="md">
                                          <TrashIcon className="w-4 h-4 mr-2" /> Delete
                                      </Button>
                                    )}
                                </div>
                            )}
                            <Button
                                onClick={() => toggleRsvp(selectedEvent.id, currentUser.id)}
                                className="w-full"
                                variant={selectedEvent.attendees.includes(currentUser.id) ? 'secondary' : 'primary'}
                                size="lg"
                                disabled={new Date(selectedEvent.date) < now}
                            >
                                {selectedEvent.attendees.includes(currentUser.id) ? 'Cancel RSVP' : 'RSVP Now'}
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
            
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingEvent ? "Edit Event" : "Create New Event"}>
                <EventForm event={editingEvent} onClose={() => setIsModalOpen(false)} />
            </Modal>
        </div>
    );
};

// Prayer View Component
export const PrayerView: React.FC = () => {
    const { prayerRequests, users, addPrayerRequest, updatePrayerRequest, togglePraying, addEmote, currentUser, hasPermission } = useAppContext();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingRequest, setEditingRequest] = useState<PrayerRequest | null>(null);
    const [typeFilter, setTypeFilter] = useState<'all' | 'prayer' | 'praise'>('all');
    const [statusFilter, setStatusFilter] = useState<'all' | PrayerStatus>('all');
    
    const openAddModal = () => {
        setEditingRequest(null);
        setIsModalOpen(true);
    };
    
    const openEditModal = (request: PrayerRequest) => {
        setEditingRequest(request);
        setIsModalOpen(true);
    };

    const PrayerRequestForm: React.FC<{ request: PrayerRequest | null; onClose: () => void }> = ({ request, onClose }) => {
        const [title, setTitle] = useState(request?.title || '');
        const [details, setDetails] = useState(request?.request || '');
        const [isPraise, setIsPraise] = useState(request?.isPraise || false);
        const [isUrgent, setIsUrgent] = useState(request?.isUrgent || false);
        const [status, setStatus] = useState(request?.status || PrayerStatus.Active);
        const { currentUser } = useAppContext();

        const handleSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            if (!title.trim() || !details.trim() || !currentUser) return;
            
            if (request) { // Editing
                updatePrayerRequest({ id: request.id, title, request: details, isPraise, status, isUrgent });
            } else { // Adding new
                addPrayerRequest({
                    submittedBy: currentUser.id,
                    title,
                    isPraise,
                    request: details,
                    status: PrayerStatus.Active,
                    isUrgent,
                });
            }
            onClose();
        };
        
        return (
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input 
                    label="Title" 
                    id="prayer-title" 
                    value={title} 
                    onChange={e => setTitle(e.target.value)} 
                    placeholder="e.g., Healing for my mother"
                    required 
                />
                <Textarea 
                    label="Details" 
                    id="prayer-details" 
                    value={details} 
                    onChange={e => setDetails(e.target.value)} 
                    placeholder="Share your request or praise..."
                    rows={4}
                    required
                />
                <div className="space-y-3">
                    <Toggle
                        checked={!isPraise}
                        onChange={checked => setIsPraise(!checked)}
                        label={isPraise ? "This is a Praise!" : "This is a Prayer Request"}
                    />
                    {!isPraise && (
                         <Toggle
                            checked={isUrgent}
                            onChange={setIsUrgent}
                            label="Mark as Urgent Prayer"
                        />
                    )}
                </div>
                {request && (
                    <Select label="Status" id="status" value={status} onChange={e => setStatus(e.target.value as PrayerStatus)}>
                        <option value={PrayerStatus.Active}>Active</option>
                        <option value={PrayerStatus.Ongoing}>Ongoing</option>
                        <option value={PrayerStatus.Closed}>Closed</option>
                    </Select>
                )}
                <div className="pt-4 flex justify-end space-x-2">
                    <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button type="submit">{request ? 'Save Changes' : 'Submit Request'}</Button>
                </div>
            </form>
        );
    };

    const filteredRequests = useMemo(() => {
        return [...prayerRequests]
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .filter(req => {
                if (typeFilter === 'prayer' && req.isPraise) return false;
                if (typeFilter === 'praise' && !req.isPraise) return false;
                if (statusFilter !== 'all' && req.status !== statusFilter) return false;
                return true;
            });
    }, [prayerRequests, typeFilter, statusFilter]);
    
    const EmoteButton: React.FC<{ emote: '🙏' | '❤️' | '🙌', count: number, onClick: () => void, isActive: boolean }> = ({ emote, count, onClick, isActive }) => (
        <button
            onClick={onClick}
            aria-pressed={isActive}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary-500 dark:focus-visible:ring-offset-slate-800 ${
                isActive
                    ? 'bg-primary-100 text-primary-800 ring-2 ring-primary-500 dark:bg-primary-500/20 dark:text-primary-200'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600'
            }`}
        >
            <span className="text-base">{emote}</span>
            <span className="text-xs">{count}</span>
        </button>
    );

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Prayer Wall</h2>
                 {hasPermission('prayer', 'edit') && <Button onClick={openAddModal}>Add Request</Button>}
            </div>
            
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingRequest ? "Edit Prayer Request" : "New Prayer Request"}>
                <PrayerRequestForm request={editingRequest} onClose={() => setIsModalOpen(false)} />
            </Modal>

            <Card className="p-4 mb-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Select
                        label="Filter by Type"
                        id="type-filter"
                        value={typeFilter}
                        onChange={e => setTypeFilter(e.target.value as 'all' | 'prayer' | 'praise')}
                    >
                        <option value="all">All Types</option>
                        <option value="prayer">Prayers</option>
                        <option value="praise">Praises</option>
                    </Select>
                    <Select
                        label="Filter by Status"
                        id="status-filter"
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value as 'all' | PrayerStatus)}
                    >
                        <option value="all">All Statuses</option>
                        <option value={PrayerStatus.Active}>Active</option>
                        <option value={PrayerStatus.Ongoing}>Ongoing</option>
                        <option value={PrayerStatus.Closed}>Closed</option>
                    </Select>
                </div>
            </Card>

            <div className="space-y-6">
                 {filteredRequests.length > 0 ? (
                    filteredRequests.map(req => {
                        const submitter = users.find(u => u.id === req.submittedBy);
                        const emoteCounts = req.emotes.reduce((acc, e) => ({...acc, [e.emote]: (acc[e.emote] || 0) + 1}), {} as Record<string, number>);
                        const userEmote = req.emotes.find(e => e.userId === currentUser?.id)?.emote;
                        const canEdit = currentUser?.id === req.submittedBy || hasPermission('prayer', 'edit');

                        return (
                            <Card key={req.id}>
                                <div className="p-5">
                                    <div className="flex items-start space-x-4">
                                        <img src={submitter?.photoUrl.value} alt={submitter?.name} className="w-12 h-12 rounded-full" />
                                        <div>
                                            <div className="flex items-baseline space-x-2 flex-wrap gap-y-2">
                                                <h3 className="font-bold text-slate-800 dark:text-slate-100">{req.title}</h3>
                                                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${req.isPraise ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'}`}>
                                                    {req.isPraise ? 'Praise' : 'Request'}
                                                </span>
                                                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${
                                                    req.status === PrayerStatus.Active ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' : 
                                                    req.status === PrayerStatus.Ongoing ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' : 'bg-slate-100 text-slate-800 dark:bg-slate-600 dark:text-slate-200'
                                                }`}>
                                                    {req.status}
                                                </span>
                                                 {req.isUrgent && (
                                                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-orange-500 text-white animate-pulse">
                                                        URGENT
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-sm text-slate-500 dark:text-slate-400">by {submitter?.name} on {new Date(req.createdAt).toLocaleDateString()}</p>
                                        </div>
                                    </div>
                                    <p className="text-slate-700 dark:text-slate-300 mt-4">{req.request}</p>
                                </div>
                                <div className="bg-slate-50 dark:bg-slate-800/50 px-5 py-3 flex justify-between items-center">
                                    <div className="flex items-center space-x-2">
                                        <EmoteButton emote="🙏" count={emoteCounts['🙏'] || 0} onClick={() => addEmote(req.id, currentUser!.id, '🙏')} isActive={userEmote === '🙏'} />
                                        <EmoteButton emote="❤️" count={emoteCounts['❤️'] || 0} onClick={() => addEmote(req.id, currentUser!.id, '❤️')} isActive={userEmote === '❤️'} />
                                        <EmoteButton emote="🙌" count={emoteCounts['🙌'] || 0} onClick={() => addEmote(req.id, currentUser!.id, '🙌')} isActive={userEmote === '🙌'} />
                                        {canEdit && (
                                            <Button variant="secondary" size="sm" onClick={() => openEditModal(req)}>Edit</Button>
                                        )}
                                    </div>
                                    {!req.isPraise && (
                                        <Button 
                                            variant={req.prayingUsers.includes(currentUser!.id) ? 'primary' : 'secondary'} 
                                            size="sm"
                                            onClick={() => togglePraying(req.id, currentUser!.id)}
                                        >
                                            <HeartIcon className="w-4 h-4 mr-2" />
                                            {req.prayingUsers.includes(currentUser!.id) ? "I'm Praying" : "I'll Pray"} ({req.prayingUsers.length})
                                        </Button>
                                    )}
                                </div>
                            </Card>
                        )
                    })
                 ) : (
                    <Card className="p-8 text-center">
                        <p className="text-slate-500 dark:text-slate-400">No prayer requests match the current filters.</p>
                    </Card>
                 )}
            </div>
        </div>
    );
};

// Chat View Component
export const ChatView: React.FC = () => {
    const { currentUser, users, chatMessages: initialMessages, hasPermission, selectedClassId } = useAppContext();
    const [selectedConversationId, setSelectedConversationId] = useState<string | null>('group-all');
    const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
    const [message, setMessage] = useState('');
    const [liveMessages, setLiveMessages] = useState(initialMessages);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const socketRef = useRef<Socket | null>(null);

    useEffect(() => {
        setLiveMessages(initialMessages);
    }, [initialMessages]);

    useEffect(() => {
        const token = localStorage.getItem('authToken');
        if (!token || !selectedClassId) return;

        socketRef.current = io('http://localhost:5000', {
            auth: { token, classId: selectedClassId }
        });

        socketRef.current.on('connect', () => {
            console.log('Connected to chat server');
        });

        socketRef.current.on('message', (newMessage) => {
            setLiveMessages(prev => [...prev, newMessage]);
        });

        socketRef.current.on('error', (error) => {
            console.error('Socket error:', error);
        });

        return () => {
            socketRef.current?.disconnect();
        };
    }, [selectedClassId]);

    const getIndividualConversationId = (userId1: string, userId2: string) => {
        return [userId1, userId2].sort().join('_');
    };

    const GROUPS = useMemo(() => {
        const allGroups = [
            { id: 'group-all', name: 'All Members', feature: 'chat' as keyof Permissions },
            { id: 'group-moderators', name: 'Moderators', feature: 'attendance' as keyof Permissions },
            { id: 'group-leaders', name: 'Leaders', feature: 'admin' as keyof Permissions },
            { id: 'group-treasurers', name: 'Treasurers', feature: 'finance' as keyof Permissions },
            { id: 'group-admins', name: 'Admins', feature: 'settings' as keyof Permissions }
        ];
        return allGroups.filter(g => hasPermission(g.feature, 'view'));
    }, [hasPermission]);

    const conversations = useMemo(() => {
        if (!currentUser) return [];
        const messagesByConversation = liveMessages.reduce((acc, msg) => {
            if (!acc[msg.conversationId]) acc[msg.conversationId] = [];
            acc[msg.conversationId].push(msg);
            return acc;
        }, {} as Record<string, typeof liveMessages>);

        const individualChatPartners = new Set<string>();
        Object.keys(messagesByConversation).forEach(convoId => {
            if (!convoId.startsWith('group-')) {
                const userIds = convoId.split('_');
                if (userIds.includes(currentUser.id)) {
                    userIds.forEach(id => { if (id !== currentUser.id) individualChatPartners.add(id) });
                }
            }
        });

        const allConvos = [
            ...GROUPS.map(group => {
                const lastMessage = messagesByConversation[group.id]?.slice(-1)[0];
                return { id: group.id, name: group.name, photoUrl: `https://ui-avatars.com/api/?name=${group.name.replace(/\s/g, '+')}&background=b91c1c&color=fff`, type: 'group' as 'group', lastMessage: lastMessage?.message || 'No messages yet.', timestamp: lastMessage?.timestamp || new Date(0).toISOString() };
            }),
            ...Array.from(individualChatPartners).map(partnerId => {
                const partner = users.find(u => u.id === partnerId);
                const convoId = getIndividualConversationId(currentUser.id, partnerId);
                const lastMessage = messagesByConversation[convoId]?.slice(-1)[0];
                return { id: convoId, name: partner?.name || 'Unknown User', photoUrl: partner?.photoUrl.value || '', type: 'individual' as 'individual', lastMessage: lastMessage?.message || 'No messages yet.', timestamp: lastMessage?.timestamp || new Date(0).toISOString() };
            })
        ];
        return allConvos.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }, [currentUser, users, liveMessages, GROUPS]);

    const selectedConversation = conversations.find(c => c.id === selectedConversationId);
    
    const selectedConversationMessages = useMemo(() => {
        if (!selectedConversationId) return [];
        return liveMessages.filter(m => m.conversationId === selectedConversationId)
                           .sort((a,b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    }, [liveMessages, selectedConversationId]);

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (message.trim() && selectedConversationId && currentUser && socketRef.current && hasPermission('chat', 'edit')) {
            const payload = {
                conversationId: selectedConversationId,
                message: message.trim(),
            };
            socketRef.current.emit('sendMessage', payload);
            setMessage('');
        }
    };
    
    const handleStartNewChat = (otherUser: ClassMember) => {
        if (!currentUser) return;
        const newConversationId = getIndividualConversationId(currentUser.id, otherUser.id);
        setSelectedConversationId(newConversationId);
        setIsNewChatModalOpen(false);
    };

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [selectedConversationMessages]);

    return (
        <div>
             <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-6">Chat</h2>
            <Card className="h-[calc(100vh-200px)] flex">
                <div className="w-1/3 border-r dark:border-slate-700 flex flex-col">
                    <div className="p-4 border-b dark:border-slate-700">
                        {hasPermission('chat', 'edit') && <Button className="w-full" onClick={() => setIsNewChatModalOpen(true)}>Start Chat</Button>}
                    </div>
                    <div className="overflow-y-auto flex-grow">
                        {conversations.map(convo => (
                            <div key={convo.id} 
                                 onClick={() => setSelectedConversationId(convo.id)}
                                 className={`p-3 flex items-center space-x-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 ${selectedConversationId === convo.id ? 'bg-primary-100 dark:bg-primary-900/50' : ''}`}>
                                <img src={convo.photoUrl} alt={convo.name} className="w-12 h-12 rounded-full" />
                                <div className="flex-grow overflow-hidden">
                                    <p className="font-semibold text-slate-800 dark:text-slate-100">{convo.name}</p>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 truncate">{convo.lastMessage}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="w-2/3 flex flex-col">
                    {selectedConversation ? (
                        <>
                            <div className="p-4 border-b dark:border-slate-700 flex items-center space-x-3">
                                <img src={selectedConversation.photoUrl} alt={selectedConversation.name} className="w-10 h-10 rounded-full"/>
                                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">{selectedConversation.name}</h3>
                            </div>
                            <div className="flex-grow p-4 overflow-y-auto bg-slate-50 dark:bg-slate-900 space-y-4">
                                {selectedConversationMessages.map(msg => {
                                    const sender = users.find(u => u.id === msg.senderId);
                                    const isMe = msg.senderId === currentUser?.id;
                                    return (
                                        <div key={msg.id} className={`flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}>
                                            {!isMe && <img src={sender?.photoUrl.value} className="w-6 h-6 rounded-full" />}
                                            <div className={`max-w-xs md:max-w-md lg:max-w-lg p-3 rounded-2xl ${isMe ? 'bg-primary-600 text-white rounded-br-none' : 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-none'}`}>
                                                {selectedConversation.type === 'group' && !isMe && <p className="text-xs font-bold text-primary-700 dark:text-primary-400 mb-1">{sender?.name}</p>}
                                                <p className="text-sm">{msg.message}</p>
                                            </div>
                                            {isMe && <img src={sender?.photoUrl.value} className="w-6 h-6 rounded-full" />}
                                        </div>
                                    )
                                })}
                                <div ref={messagesEndRef} />
                            </div>
                            <div className="p-4 bg-white dark:bg-slate-800 border-t dark:border-slate-700">
                                {hasPermission('chat', 'edit') ? (
                                    <form onSubmit={handleSendMessage} className="flex space-x-2">
                                        <Input value={message} onChange={e => setMessage(e.target.value)} placeholder="Type a message..." className="flex-grow" />
                                        <Button type="submit" disabled={!message.trim()}><PaperAirplaneIcon className="transform rotate-90" /></Button>
                                    </form>
                                ) : (
                                    <p className="text-center text-sm text-slate-500">You do not have permission to send messages.</p>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="flex-grow flex items-center justify-center text-slate-500 dark:text-slate-400">
                            <p>Select a conversation to start chatting.</p>
                        </div>
                    )}
                </div>

                <Modal isOpen={isNewChatModalOpen} onClose={() => setIsNewChatModalOpen(false)} title="Start a New Chat">
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                        {users.filter(u => u.id !== currentUser?.id && u.active).map(user => (
                            <div key={user.id} className="flex items-center justify-between p-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700">
                                <div className="flex items-center space-x-3">
                                    <img src={user.photoUrl.value} alt={user.name} className="w-10 h-10 rounded-full" />
                                    <div>
                                        <p className="font-semibold text-slate-800 dark:text-slate-100">{user.name}</p>
                                        {user.chatAvailability === 'groups_only' && <p className="text-xs text-slate-400">Group messages only</p>}
                                    </div>
                                </div>
                                <Button size="sm" onClick={() => handleStartNewChat(user)} disabled={user.chatAvailability === 'groups_only'}>
                                    Chat
                                </Button>
                            </div>
                        ))}
                    </div>
                </Modal>
            </Card>
        </div>
    );
};


// Admin View Component
export const AdminView: React.FC<{ onSelectUser: (user: ClassMember) => void }> = ({ onSelectUser }) => {
    const { users, updateMember, createNewUserAndAddAsMember, addExistingUserAsMember, findUserByEmail, currentUser, currentClassInfo, hasPermission } = useAppContext();
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [editingRoleId, setEditingRoleId] = useState<string | null>(null);

    const canManageUsers = hasPermission('admin', 'edit');
    const roles = currentClassInfo?.roles || [];

    const handleStatusChange = (user: ClassMember, newActiveState: boolean) => {
        if (currentUser?.id === user.id && !newActiveState) {
            alert("For security, you cannot deactivate your own account.");
            return;
        }
        updateMember({ id: user.id, active: newActiveState });
    };
    
    const handleRoleChange = (user: ClassMember, newRoleId: string) => {
        if (currentUser?.id === user.id) {
             alert("For security, you cannot change your own role.");
             setEditingRoleId(null);
             return;
        }
        updateMember({ id: user.id, roleId: newRoleId });
        setEditingRoleId(null);
    }

    const AddMemberModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
        const [mode, setMode] = useState<'create' | 'add_existing'>('create');

        // State for creating new user
        const [name, setName] = useState('');
        const [createEmail, setCreateEmail] = useState('');
        const [password, setPassword] = useState('');
        
        // State for adding existing user
        const [searchEmail, setSearchEmail] = useState('');
        const [foundUser, setFoundUser] = useState<User | null>(null);
        const [searchError, setSearchError] = useState('');

        // Common state
        const memberRole = roles.find(r => r.name.toLowerCase() === 'member');
        const [roleId, setRoleId] = useState<string>(memberRole?.id || '');
        const [active, setActive] = useState(true);

        const handleSearchUser = async () => {
            setSearchError('');
            setFoundUser(null);
            const user = await findUserByEmail(searchEmail);
            if(user) {
                setFoundUser(user);
            } else {
                setSearchError('No user found with that email address.');
            }
        };

        const handleCreateSubmit = async (e: React.FormEvent) => {
            e.preventDefault();
            if (!name.trim() || !createEmail.trim() || !password.trim()) {
                alert("Please fill out all fields."); return;
            }
            if(await createNewUserAndAddAsMember({ name, email: createEmail, password }, roleId, active)) {
                onClose();
            }
        };

        const handleAddExistingSubmit = async (e: React.FormEvent) => {
            e.preventDefault();
            if(!foundUser) return;
            if (await addExistingUserAsMember(foundUser.id, roleId, active)) {
                onClose();
            }
        };


        return (
            <div>
                <div className="flex border-b dark:border-slate-700 mb-4">
                    <button onClick={() => setMode('create')} className={`px-4 py-2 text-sm font-medium ${mode === 'create' ? 'border-b-2 border-primary-600 text-primary-600' : 'text-slate-500 dark:text-slate-400'}`}>
                        Create New User Profile
                    </button>
                    <button onClick={() => setMode('add_existing')} className={`px-4 py-2 text-sm font-medium ${mode === 'add_existing' ? 'border-b-2 border-primary-600 text-primary-600' : 'text-slate-500 dark:text-slate-400'}`}>
                        Add Existing User by Email
                    </button>
                </div>

                {mode === 'create' ? (
                    <form onSubmit={handleCreateSubmit} className="space-y-4">
                        <Input label="Full Name" value={name} onChange={e => setName(e.target.value)} required />
                        <Input label="Email Address" type="email" value={createEmail} onChange={e => setCreateEmail(e.target.value)} required />
                        <Input label="Temporary Password" type="text" value={password} onChange={e => setPassword(e.target.value)} required />
                        <Select label="Role" value={roleId} onChange={e => setRoleId(e.target.value)}>
                           {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                        </Select>
                        <Toggle checked={active} onChange={setActive} label="Account Active" />
                        <div className="pt-4 flex justify-end space-x-2">
                            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                            <Button type="submit">Create Member</Button>
                        </div>
                    </form>
                ) : (
                    <form onSubmit={handleAddExistingSubmit} className="space-y-4">
                         <div>
                            <Input label="User Email" type="email" value={searchEmail} onChange={e => setSearchEmail(e.target.value)} />
                            <Button type="button" variant="secondary" size="sm" onClick={handleSearchUser} className="mt-2">Search</Button>
                        </div>

                        {searchError && <p className="text-sm text-red-500">{searchError}</p>}
                        
                        {foundUser && (
                            <Card className="p-4 bg-slate-50 dark:bg-slate-700">
                                <div className="flex items-center space-x-3">
                                    <img src={foundUser.photoUrl.value} alt={foundUser.name} className="w-12 h-12 rounded-full" />
                                    <div>
                                        <p className="font-semibold dark:text-slate-100">{foundUser.name}</p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">{foundUser.email}</p>
                                    </div>
                                </div>
                            </Card>
                        )}
                        
                        <Select label="Role" value={roleId} onChange={e => setRoleId(e.target.value)} disabled={!foundUser}>
                             {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                        </Select>
                        <Toggle checked={active} onChange={setActive} label="Account Active" disabled={!foundUser}/>
                        <div className="pt-4 flex justify-end space-x-2">
                            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                            <Button type="submit" disabled={!foundUser}>Add Member to {currentClassInfo?.typeLabel}</Button>
                        </div>
                    </form>
                )}
            </div>
        );
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Admin Panel - Member Management</h2>
                {canManageUsers && <Button onClick={() => setIsAddModalOpen(true)}>Add Member</Button>}
            </div>
            
            <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Add New Member">
                <AddMemberModal onClose={() => setIsAddModalOpen(false)} />
            </Modal>
            
            <Card className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-600 dark:text-slate-300">
                    <thead className="text-xs text-slate-700 dark:text-slate-300 uppercase bg-slate-50 dark:bg-slate-700">
                        <tr>
                            <th scope="col" className="px-6 py-3">Name</th>
                            <th scope="col" className="px-6 py-3">Email</th>
                            <th scope="col" className="px-6 py-3">Role</th>
                            <th scope="col" className="px-6 py-3 text-center">Status</th>
                            <th scope="col" className="px-6 py-3 text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.sort((a,b) => a.name.localeCompare(b.name)).map(user => (
                            <tr key={user.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600">
                                <th scope="row" className="px-6 py-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                                    {user.name}
                                    {user.id === currentUser?.id && <span className="text-xs text-primary-600 font-semibold ml-2">(You)</span>}
                                </th>
                                <td className="px-6 py-4">{user.email}</td>
                                <td className="px-6 py-4 capitalize">
                                    {editingRoleId === user.id && canManageUsers ? (
                                        <Select value={user.role.id} onChange={e => handleRoleChange(user, e.target.value)} onBlur={() => setEditingRoleId(null)} autoFocus>
                                            {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                                        </Select>
                                    ) : (
                                        <span onClick={() => canManageUsers && currentUser?.id !== user.id && setEditingRoleId(user.id)} className={canManageUsers && currentUser?.id !== user.id ? 'cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 p-1 rounded' : ''}>{user.role.name}</span>
                                    )}
                                </td>
                                <td className="px-6 py-4 flex justify-center">
                                    <Toggle
                                        checked={user.active}
                                        onChange={(newActiveState) => handleStatusChange(user, newActiveState)}
                                        label={user.active ? 'Active' : 'Inactive'}
                                        disabled={!canManageUsers}
                                    />
                                </td>
                                <td className="px-6 py-4 text-center">
                                    <Button size="sm" variant="secondary" onClick={() => onSelectUser(user)}>View/Edit</Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Card>
        </div>
    );
};


// ... Other unchanged feature components (AttendanceView, FinanceView, NewsView, etc.) go here ...
// For brevity, we assume they remain the same but would be updated to use the API-connected functions from the context.
// --- START of copied components ---
// Attendance View Component
export const AttendanceView: React.FC = () => {
    const { attendanceRecords, users, addAttendanceRecord, updateAttendanceRecord, deleteAttendanceRecord, hasPermission } = useAppContext();
    const [mode, setMode] = useState<'list' | 'form'>('list');
    const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);

    const activeMembers = useMemo(() => users.filter(u => u.active).sort((a,b) => a.name.localeCompare(b.name)), [users]);

    const handleTakeAttendance = () => {
        setEditingRecord(null);
        setMode('form');
    };

    const handleEditRecord = (record: AttendanceRecord) => {
        setEditingRecord(record);
        setMode('form');
    };
    
    const handleCancel = () => {
        setEditingRecord(null);
        setMode('list');
    };

    const handleSave = (recordData: Omit<AttendanceRecord, 'id'> | AttendanceRecord) => {
        if ('id' in recordData) {
            updateAttendanceRecord(recordData);
        } else {
            addAttendanceRecord(recordData);
        }
        setMode('list');
        setEditingRecord(null);
    };
    
    const handleDelete = (recordId: string) => {
        deleteAttendanceRecord(recordId);
    }

    const AttendanceForm: React.FC<{ record: AttendanceRecord | null, onSave: (data: any) => void, onCancel: () => void }> = ({ record, onSave, onCancel }) => {
        const [title, setTitle] = useState(record?.title || '');
        const [date, setDate] = useState(record?.date.split('T')[0] || new Date().toISOString().split('T')[0]);
        const [presentMembers, setPresentMembers] = useState<Set<string>>(new Set(record?.presentMembers || []));
        const [guests, setGuests] = useState<string[]>(record?.guests || []);
        const [guestName, setGuestName] = useState('');

        const handleToggleMember = (memberId: string) => {
            setPresentMembers(prev => {
                const newSet = new Set(prev);
                if (newSet.has(memberId)) {
                    newSet.delete(memberId);
                } else {
                    newSet.add(memberId);
                }
                return newSet;
            });
        };

        const handleAddGuest = () => {
            if (guestName.trim()) {
                setGuests(prev => [...prev, guestName.trim()]);
                setGuestName('');
            }
        };
        
        const handleRemoveGuest = (index: number) => {
            setGuests(prev => prev.filter((_, i) => i !== index));
        };

        const handleSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            if (!title.trim() || !date) {
                alert("Please provide a title and date.");
                return;
            }
            const dataToSave = {
                title,
                date: new Date(date).toISOString(),
                presentMembers: Array.from(presentMembers),
                guests,
                eventType: 'class' as 'class' | 'special' // Assuming default for now
            };
            
            if (record) {
                onSave({ ...dataToSave, id: record.id });
            } else {
                onSave(dataToSave);
            }
        };
        
        const totalMembers = presentMembers.size;
        const totalGuests = guests.length;
        const grandTotal = totalMembers + totalGuests;
        
        return (
            <Card>
                <form onSubmit={handleSubmit}>
                    <div className="p-6 space-y-6">
                         <div className="flex justify-between items-center">
                            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">{record ? 'Edit Attendance' : 'Take Attendance'}</h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input label="Title" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., Sunday Class" required />
                            <Input label="Date" type="date" value={date} onChange={e => setDate(e.target.value)} required />
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Member List */}
                            <div className="md:col-span-2">
                                <h4 className="font-semibold mb-2 text-slate-700 dark:text-slate-200">Members</h4>
                                <div className="max-h-80 overflow-y-auto border dark:border-slate-700 rounded-md p-2 space-y-2">
                                    {activeMembers.map(member => (
                                        <div key={member.id} className="flex items-center justify-between p-2 rounded hover:bg-slate-50 dark:hover:bg-slate-700/50">
                                            <label htmlFor={`member-${member.id}`} className="flex items-center space-x-3 cursor-pointer text-slate-800 dark:text-slate-100">
                                                <img src={member.photoUrl.value} alt={member.name} className="w-8 h-8 rounded-full" />
                                                <span>{member.name}</span>
                                            </label>
                                            <input
                                                id={`member-${member.id}`}
                                                type="checkbox"
                                                className="h-5 w-5 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                                                checked={presentMembers.has(member.id)}
                                                onChange={() => handleToggleMember(member.id)}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                            
                            {/* Guests & Totals */}
                            <div>
                                <div>
                                    <h4 className="font-semibold mb-2 text-slate-700 dark:text-slate-200">Guests</h4>
                                    <div className="flex space-x-2">
                                        <Input value={guestName} onChange={e => setGuestName(e.target.value)} placeholder="Guest name..." />
                                        <Button type="button" onClick={handleAddGuest}>Add</Button>
                                    </div>
                                    <ul className="mt-2 space-y-1 text-sm max-h-32 overflow-y-auto">
                                        {guests.map((guest, i) => (
                                            <li key={i} className="flex justify-between items-center bg-slate-100 dark:bg-slate-700 p-1.5 rounded text-slate-700 dark:text-slate-200">
                                                <span>{guest}</span>
                                                <button type="button" onClick={() => handleRemoveGuest(i)} className="text-red-500 hover:text-red-700">
                                                    <XIcon className="w-4 h-4" />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <div className="mt-6 p-4 rounded-lg bg-slate-100 dark:bg-slate-700 space-y-2">
                                    <h4 className="font-bold text-lg text-center mb-2 text-slate-800 dark:text-slate-100">Totals</h4>
                                    <div className="flex justify-between text-sm text-slate-600 dark:text-slate-300"><span>Members:</span> <span className="font-bold text-slate-800 dark:text-slate-100">{totalMembers}</span></div>
                                    <div className="flex justify-between text-sm text-slate-600 dark:text-slate-300"><span>Guests:</span> <span className="font-bold text-slate-800 dark:text-slate-100">{totalGuests}</span></div>
                                    <div className="flex justify-between font-bold text-base border-t pt-2 mt-2 dark:border-slate-600 text-slate-800 dark:text-slate-100"><span>Grand Total:</span> <span>{grandTotal}</span></div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/50 px-6 py-3 flex justify-end space-x-2">
                        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
                        <Button type="submit">Save Record</Button>
                    </div>
                </form>
            </Card>
        );
    };
    
     const HistoryList = () => (
         <div>
            <div className="flex justify-between items-center mb-6">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Attendance History</h2>
                 {hasPermission('attendance', 'edit') && <Button onClick={handleTakeAttendance}>Take Attendance</Button>}
            </div>
            <Card className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-slate-700 dark:text-slate-300 uppercase bg-slate-50 dark:bg-slate-700">
                        <tr>
                            <th className="px-6 py-3">Date</th>
                            <th className="px-6 py-3">Title</th>
                            <th className="px-6 py-3 text-center">Members</th>
                            <th className="px-6 py-3 text-center">Guests</th>
                            <th className="px-6 py-3 text-center">Total</th>
                            <th className="px-6 py-3"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {[...attendanceRecords].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(record => (
                            <tr key={record.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600">
                                <td className="px-6 py-4">{new Date(record.date).toLocaleDateString()}</td>
                                <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">{record.title}</td>
                                <td className="px-6 py-4 text-center">{record.presentMembers.length}</td>
                                <td className="px-6 py-4 text-center">{record.guests.length}</td>
                                <td className="px-6 py-4 text-center font-bold">{record.presentMembers.length + record.guests.length}</td>
                                <td className="px-6 py-4 text-right space-x-2">
                                     {hasPermission('attendance', 'edit') && <Button size="sm" variant="secondary" onClick={() => handleEditRecord(record)}>Edit</Button>}
                                     {hasPermission('attendance', 'delete') && <Button size="sm" variant="secondary" onClick={() => handleDelete(record.id)}><TrashIcon className="w-4 h-4" /></Button>}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                 {attendanceRecords.length === 0 && <p className="p-8 text-center text-slate-500">No attendance records found.</p>}
            </Card>
         </div>
     );

    return mode === 'list' ? <HistoryList /> : <AttendanceForm record={editingRecord} onSave={handleSave} onCancel={handleCancel} />;
};


// Finance View Component
export const FinanceView: React.FC = () => {
    const { financialRecords, addFinancialRecord, currentClassInfo, hasPermission } = useAppContext();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
    
    const canManageFinance = hasPermission('finance', 'edit');
    const accounts = currentClassInfo?.financialAccounts || [];

    const AddRecordForm: React.FC<{onClose: () => void}> = ({onClose}) => {
        const [title, setTitle] = useState('');
        const [amount, setAmount] = useState('');
        const [type, setType] = useState<'donation' | 'expense'>('donation');
        const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
        const [accountId, setAccountId] = useState(accounts.find(a => a.isPrimary)?.id || (accounts[0]?.id || ''));
        const [notes, setNotes] = useState('');

        const handleSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            const parsedAmount = parseFloat(amount);
            if (!title.trim() || isNaN(parsedAmount) || parsedAmount <= 0 || !date || !accountId) {
                alert("Please fill out all required fields with valid values.");
                return;
            }
            addFinancialRecord({ title, amount: parsedAmount, type, date, accountId, notes });
            onClose();
        };

        return (
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input label="Title" value={title} onChange={e => setTitle(e.target.value)} required />
                <Input label="Amount" type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required />
                <Input label="Date" type="date" value={date} onChange={e => setDate(e.target.value)} required />
                <Select label="Type" value={type} onChange={e => setType(e.target.value as any)}>
                    <option value="donation">Donation</option>
                    <option value="expense">Expense</option>
                </Select>
                <Select label="Account" value={accountId} onChange={e => setAccountId(e.target.value)} required>
                    {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name}</option>)}
                </Select>
                <Textarea label="Notes (Optional)" value={notes} onChange={e => setNotes(e.target.value)} />
                <div className="pt-4 flex justify-end space-x-2">
                    <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button type="submit">Add Record</Button>
                </div>
            </form>
        )
    };
    
    const filteredRecords = useMemo(() => {
        return financialRecords
            .filter(r => selectedAccountId === 'all' || r.accountId === selectedAccountId)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [financialRecords, selectedAccountId]);
    
    const accountBalance = useMemo(() => {
        return financialRecords
            .filter(r => selectedAccountId === 'all' || r.accountId === selectedAccountId)
            .reduce((acc, record) => {
            if (record.type === 'donation') return acc + record.amount;
            if (record.type === 'expense') return acc - record.amount;
            return acc;
        }, 0);
    }, [financialRecords, selectedAccountId]);

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Finance</h2>
                {canManageFinance && <Button onClick={() => setIsModalOpen(true)}>Add Record</Button>}
            </div>
             <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Financial Record">
                <AddRecordForm onClose={() => setIsModalOpen(false)} />
            </Modal>
            <div className="flex items-center space-x-2 border-b dark:border-slate-700 mb-4">
                <button onClick={() => setSelectedAccountId('all')} className={`px-4 py-2 text-sm font-medium ${selectedAccountId === 'all' ? 'border-b-2 border-primary-600 text-primary-600' : 'text-slate-500 dark:text-slate-400'}`}>All Accounts</button>
                {accounts.map(acc => (
                     <button key={acc.id} onClick={() => setSelectedAccountId(acc.id)} className={`px-4 py-2 text-sm font-medium ${selectedAccountId === acc.id ? 'border-b-2 border-primary-600 text-primary-600' : 'text-slate-500 dark:text-slate-400'}`}>{acc.name}</button>
                ))}
            </div>
            <Card className="p-4 mb-6">
                <p className="text-sm text-slate-500 dark:text-slate-400">Current Balance</p>
                <p className={`text-3xl font-bold ${accountBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>${accountBalance.toFixed(2)}</p>
            </Card>

             <Card className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-600 dark:text-slate-300">
                    <thead className="text-xs text-slate-700 dark:text-slate-300 uppercase bg-slate-50 dark:bg-slate-700">
                        <tr>
                            <th scope="col" className="px-6 py-3">Date</th>
                            <th scope="col" className="px-6 py-3">Title</th>
                            <th scope="col" className="px-6 py-3">Account</th>
                            <th scope="col" className="px-6 py-3 text-right">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredRecords.map(record => (
                            <tr key={record.id} className="bg-white dark:bg-slate-800 border-b dark:border-slate-700">
                                <td className="px-6 py-4">{new Date(record.date).toLocaleDateString()}</td>
                                <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">{record.title}</td>
                                <td className="px-6 py-4">{accounts.find(a => a.id === record.accountId)?.name}</td>
                                <td className={`px-6 py-4 text-right font-semibold ${record.type === 'donation' ? 'text-green-600' : 'text-red-600'}`}>
                                    {record.type === 'donation' ? '+' : '-'}${record.amount.toFixed(2)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Card>
        </div>
    );
};

// News View Component
export const NewsView: React.FC = () => {
    const { newsArticles, users, addNewsArticle, updateNewsArticle, deleteNewsArticle, currentUser, hasPermission } = useAppContext();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingArticle, setEditingArticle] = useState<NewsArticle | null>(null);

    const canManageNews = hasPermission('news', 'edit');

    const sortedArticles = useMemo(() => {
        return [...newsArticles].sort((a, b) => {
            if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
    }, [newsArticles]);

    const ArticleForm: React.FC<{article: NewsArticle | null, onClose: () => void}> = ({article, onClose}) => {
        const [title, setTitle] = useState(article?.title || '');
        const [content, setContent] = useState(article?.content || '');
        const [isPinned, setIsPinned] = useState(article?.isPinned || false);

        const handleSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            if (!title.trim() || !content.trim() || !currentUser) return;
            if (article) {
                updateNewsArticle({ ...article, title, content, isPinned });
            } else {
                addNewsArticle({ authorId: currentUser.id, title, content, isPinned });
            }
            onClose();
        };

        return (
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input label="Title" value={title} onChange={e => setTitle(e.target.value)} required />
                <Textarea label="Content" value={content} onChange={e => setContent(e.target.value)} rows={10} required />
                <Toggle checked={isPinned} onChange={setIsPinned} label="Pin this article to the top" />
                <div className="pt-4 flex justify-end space-x-2">
                    <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button type="submit">{article ? 'Save Changes' : 'Publish Article'}</Button>
                </div>
            </form>
        )
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">News & Announcements</h2>
                {canManageNews && <Button onClick={() => { setEditingArticle(null); setIsModalOpen(true); }}>Add Article</Button>}
            </div>
            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingArticle ? "Edit Article" : "New Article"} size="lg">
                <ArticleForm article={editingArticle} onClose={() => setIsModalOpen(false)} />
            </Modal>
            <div className="space-y-6">
                {sortedArticles.length > 0 ? sortedArticles.map(article => {
                    const author = users.find(u => u.id === article.authorId);
                    const canEdit = canManageNews || currentUser?.id === article.authorId;
                    const canDelete = hasPermission('news', 'delete');
                    return (
                        <Card key={article.id}>
                            <div className="p-6">
                                {article.isPinned && <p className="text-sm font-bold text-primary-600 mb-2">📌 PINNED ANNOUNCEMENT</p>}
                                <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100">{article.title}</h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">By {author?.name || 'Unknown'} on {new Date(article.createdAt).toLocaleDateString()}</p>
                                <p className="text-slate-700 dark:text-slate-300 mt-4 whitespace-pre-wrap">{article.content}</p>
                            </div>
                            {(canEdit || canDelete) && (
                                <div className="bg-slate-50 dark:bg-slate-800/50 px-6 py-3 flex justify-end space-x-2">
                                    {canEdit && <Button variant="secondary" size="sm" onClick={() => { setEditingArticle(article); setIsModalOpen(true); }}><PencilIcon className="w-4 h-4 mr-1"/> Edit</Button>}
                                    {canDelete && <Button variant="secondary" size="sm" onClick={() => { if(window.confirm('Are you sure?')) deleteNewsArticle(article.id)}}><TrashIcon className="w-4 h-4 mr-1"/> Delete</Button>}
                                </div>
                            )}
                        </Card>
                    )
                }) : (
                     <Card className="p-8 text-center">
                        <p className="text-slate-500 dark:text-slate-400">No news or announcements yet.</p>
                    </Card>
                )}
            </div>
        </div>
    );
};

// Recipe View Component
export const RecipeView: React.FC = () => {
    const { recipes, addRecipe, updateRecipe, deleteRecipe, currentUser, hasPermission } = useAppContext();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
    const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const filteredRecipes = useMemo(() => {
        return recipes.filter(r => 
            r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            r.tags.some(t => t.toLowerCase().includes(searchTerm.toLowerCase()))
        ).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, [recipes, searchTerm]);

    const RecipeForm: React.FC<{recipe: Recipe | null, onClose: () => void}> = ({recipe, onClose}) => {
        const [title, setTitle] = useState(recipe?.title || '');
        const [description, setDescription] = useState(recipe?.description || '');
        const [photoUrl, setPhotoUrl] = useState(recipe?.photoUrl || '');
        const [ingredients, setIngredients] = useState(recipe?.ingredients.join('\n') || '');
        const [instructions, setInstructions] = useState(recipe?.instructions || '');
        const [prepTime, setPrepTime] = useState(recipe?.prepTime || '');
        const [cookTime, setCookTime] = useState(recipe?.cookTime || '');
        const [servings, setServings] = useState(recipe?.servings || '');
        const [tags, setTags] = useState(recipe?.tags.join(', ') || '');
        const fileInputRef = useRef<HTMLInputElement>(null);

         const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0];
            if (file) {
                const reader = new FileReader();
                reader.onloadend = () => setPhotoUrl(reader.result as string);
                reader.readAsDataURL(file);
            }
        };

        const handleSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            if (!title || !description || !ingredients || !instructions || !currentUser) return;
            
            const recipeData = {
                authorId: recipe?.authorId || currentUser.id,
                title, description, photoUrl, 
                ingredients: ingredients.split('\n').filter(Boolean), 
                instructions, prepTime, cookTime, servings, tags
            };
            
            if (recipe) {
                updateRecipe({ ...recipeData, id: recipe.id });
            } else {
                addRecipe(recipeData);
            }
            onClose();
        };

        return (
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input label="Recipe Title" value={title} onChange={e => setTitle(e.target.value)} required />
                <Textarea label="Description" value={description} onChange={e => setDescription(e.target.value)} rows={2} required />
                <div>
                     <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Photo</label>
                    <div className="flex items-center space-x-4">
                        {photoUrl && <img src={photoUrl} alt="Preview" className="w-24 h-24 object-cover rounded" />}
                         <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" ref={fileInputRef}/>
                        <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()}>Upload Photo</Button>
                    </div>
                </div>
                <Textarea label="Ingredients (one per line)" value={ingredients} onChange={e => setIngredients(e.target.value)} rows={6} required />
                <Textarea label="Instructions" value={instructions} onChange={e => setInstructions(e.target.value)} rows={8} required />
                <div className="grid grid-cols-3 gap-4">
                    <Input label="Prep Time" value={prepTime} onChange={e => setPrepTime(e.target.value)} />
                    <Input label="Cook Time" value={cookTime} onChange={e => setCookTime(e.target.value)} />
                    <Input label="Servings" value={servings} onChange={e => setServings(e.target.value)} />
                </div>
                <Input label="Tags (comma separated)" value={tags} onChange={e => setTags(e.target.value)} />
                <div className="pt-4 flex justify-end space-x-2">
                    <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button type="submit">{recipe ? 'Save Changes' : 'Add Recipe'}</Button>
                </div>
            </form>
        )
    };

    return (
        <div>
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Recipe Book</h2>
                <div className="flex items-center gap-2 w-full md:w-auto">
                    <Input placeholder="Search recipes..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="flex-grow"/>
                    {hasPermission('recipes', 'edit') && <Button onClick={() => { setEditingRecipe(null); setIsModalOpen(true); }}>Add Recipe</Button>}
                </div>
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingRecipe ? "Edit Recipe" : "New Recipe"} size="lg">
                <RecipeForm recipe={editingRecipe} onClose={() => setIsModalOpen(false)} />
            </Modal>
             <Modal isOpen={!!selectedRecipe} onClose={() => setSelectedRecipe(null)} title={selectedRecipe?.title || ''} size="lg">
                {selectedRecipe && (
                    <div className="space-y-4">
                         {selectedRecipe.photoUrl && <img src={selectedRecipe.photoUrl} alt={selectedRecipe.title} className="w-full h-64 object-cover rounded-lg" />}
                         <p className="text-slate-600 dark:text-slate-300">{selectedRecipe.description}</p>
                         <div className="grid grid-cols-3 text-center text-sm">
                            <div><p className="font-bold">Prep Time</p><p>{selectedRecipe.prepTime}</p></div>
                            <div><p className="font-bold">Cook Time</p><p>{selectedRecipe.cookTime}</p></div>
                            <div><p className="font-bold">Servings</p><p>{selectedRecipe.servings}</p></div>
                         </div>
                        <div>
                            <h4 className="font-semibold text-lg mb-2">Ingredients</h4>
                            <ul className="list-disc list-inside space-y-1">
                                {selectedRecipe.ingredients.map((ing, i) => <li key={i}>{ing}</li>)}
                            </ul>
                        </div>
                         <div>
                            <h4 className="font-semibold text-lg mb-2">Instructions</h4>
                            <p className="whitespace-pre-wrap">{selectedRecipe.instructions}</p>
                        </div>
                    </div>
                )}
            </Modal>

             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredRecipes.map(recipe => (
                    <Card key={recipe.id} onClick={() => setSelectedRecipe(recipe)}>
                        <img src={recipe.photoUrl} alt={recipe.title} className="h-48 w-full object-cover" />
                        <div className="p-4">
                            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">{recipe.title}</h3>
                             <div className="mt-2 flex flex-wrap gap-2">
                                {recipe.tags.map(tag => <span key={tag} className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200">{tag}</span>)}
                            </div>
                        </div>
                    </Card>
                ))}
            </div>
            {filteredRecipes.length === 0 && (
                <Card className="p-8 text-center">
                    <p className="text-slate-500 dark:text-slate-400">No recipes found.</p>
                </Card>
            )}
        </div>
    );
};

// Campaigns View Component
export const CampaignsView: React.FC = () => {
    const { campaigns, campaignTransactions, addCampaign, updateCampaign, deleteCampaign, addCampaignTransaction, deleteCampaignTransaction, hasPermission } = useAppContext();
    const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
    const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);

    const canManage = hasPermission('campaigns', 'edit');

    const openAddModal = () => {
        setEditingCampaign(null);
        setIsModalOpen(true);
    };

    const CampaignForm: React.FC<{campaign: Campaign | null, onClose: () => void}> = ({campaign, onClose}) => {
        const [title, setTitle] = useState(campaign?.title || '');
        const [description, setDescription] = useState(campaign?.description || '');
        const [goalAmount, setGoalAmount] = useState(campaign?.goalAmount.toString() || '');
        const [startDate, setStartDate] = useState(campaign?.startDate || '');
        const [endDate, setEndDate] = useState(campaign?.endDate || '');

        const handleSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            const parsedGoal = parseFloat(goalAmount);
            if (!title || !description || isNaN(parsedGoal) || !startDate || !endDate) return;

            const data = { title, description, goalAmount: parsedGoal, goalUnitLabel: '$', startDate, endDate };
            if (campaign) {
                updateCampaign({ ...data, id: campaign.id });
            } else {
                addCampaign(data);
            }
            onClose();
        };

        return (
             <form onSubmit={handleSubmit} className="space-y-4">
                <Input label="Title" value={title} onChange={e => setTitle(e.target.value)} required />
                <Textarea label="Description" value={description} onChange={e => setDescription(e.target.value)} required rows={4} />
                <Input label="Goal Amount ($)" type="number" value={goalAmount} onChange={e => setGoalAmount(e.target.value)} required />
                <div className="grid grid-cols-2 gap-4">
                    <Input label="Start Date" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} required />
                    <Input label="End Date" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} required />
                </div>
                 <div className="pt-4 flex justify-end space-x-2">
                    <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button type="submit">{campaign ? 'Save Changes' : 'Create Campaign'}</Button>
                </div>
             </form>
        )
    };

    const TransactionForm: React.FC<{onClose: () => void}> = ({onClose}) => {
        const [title, setTitle] = useState('');
        const [amount, setAmount] = useState('');
        const [type, setType] = useState<'donation' | 'expense'>('donation');
        const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

        const handleSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            const parsedAmount = parseFloat(amount);
            if (!title || isNaN(parsedAmount) || !selectedCampaign) return;
            addCampaignTransaction({ campaignId: selectedCampaign.id, title, amount: parsedAmount, type, date });
            onClose();
        };
        
        return (
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input label="Title (Donor Name or Expense)" value={title} onChange={e => setTitle(e.target.value)} required />
                <Input label="Amount" type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required />
                <Input label="Date" type="date" value={date} onChange={e => setDate(e.target.value)} required />
                 <Select label="Type" value={type} onChange={e => setType(e.target.value as any)}>
                    <option value="donation">Donation</option>
                    <option value="expense">Expense</option>
                </Select>
                 <div className="pt-4 flex justify-end space-x-2">
                    <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button type="submit">Add Transaction</Button>
                </div>
            </form>
        )
    }

    const renderCampaignList = () => (
         <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Campaigns</h2>
                {canManage && <Button onClick={openAddModal}>New Campaign</Button>}
            </div>
             <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingCampaign ? "Edit Campaign" : "New Campaign"}>
                <CampaignForm campaign={editingCampaign} onClose={() => setIsModalOpen(false)} />
            </Modal>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {campaigns.map(c => {
                    const transactions = campaignTransactions.filter(t => t.campaignId === c.id);
                    const net = transactions.reduce((sum, t) => sum + (t.type === 'donation' ? t.amount : -t.amount), 0);
                    return (
                        <Card key={c.id} onClick={() => setSelectedCampaign(c)}>
                            <div className="p-6">
                                <h3 className="text-xl font-bold">{c.title}</h3>
                                <p className="text-sm text-slate-500">{new Date(c.startDate).toLocaleDateString()} - {new Date(c.endDate).toLocaleDateString()}</p>
                                <p className="text-sm my-2 line-clamp-2">{c.description}</p>
                                <div className="mt-4">
                                    <div className="flex justify-between text-sm font-semibold">
                                        <span>${net.toFixed(2)}</span>
                                        <span>${c.goalAmount.toFixed(2)}</span>
                                    </div>
                                    <ProgressBar value={net} max={c.goalAmount} />
                                </div>
                            </div>
                        </Card>
                    )
                })}
            </div>
        </div>
    );
    
    const renderCampaignDetails = () => {
        if (!selectedCampaign) return null;
        const transactions = campaignTransactions.filter(t => t.campaignId === selectedCampaign.id).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        const net = transactions.reduce((sum, t) => sum + (t.type === 'donation' ? t.amount : -t.amount), 0);
        return (
            <div>
                 <Button onClick={() => setSelectedCampaign(null)} variant="secondary" className="mb-4">Back to Campaigns</Button>
                 <Modal isOpen={isTransactionModalOpen} onClose={() => setIsTransactionModalOpen(false)} title="Add Transaction">
                    <TransactionForm onClose={() => setIsTransactionModalOpen(false)} />
                 </Modal>
                 <Card>
                    <div className="p-6 border-b">
                         <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100">{selectedCampaign.title}</h2>
                         <p className="text-slate-500">{selectedCampaign.description}</p>
                         <div className="mt-4">
                            <div className="flex justify-between font-semibold">
                                <span>${net.toFixed(2)} raised</span>
                                <span>Goal: ${selectedCampaign.goalAmount.toFixed(2)}</span>
                            </div>
                            <ProgressBar value={net} max={selectedCampaign.goalAmount} />
                        </div>
                         {canManage && (
                            <div className="mt-4 flex space-x-2">
                                <Button variant="secondary" onClick={() => {setEditingCampaign(selectedCampaign); setIsModalOpen(true);}}><PencilIcon className="w-4 h-4 mr-1"/> Edit</Button>
                                {hasPermission('campaigns', 'delete') && <Button variant="secondary" onClick={() => {if(window.confirm('Sure?')) {deleteCampaign(selectedCampaign.id); setSelectedCampaign(null);}}}><TrashIcon className="w-4 h-4 mr-1"/> Delete</Button>}
                            </div>
                         )}
                    </div>
                     <div className="p-6">
                         <div className="flex justify-between items-center mb-4">
                            <h3 className="text-xl font-bold">Transactions</h3>
                            {canManage && <Button onClick={() => setIsTransactionModalOpen(true)}>Add Transaction</Button>}
                         </div>
                         <div className="space-y-2">
                            {transactions.map(t => (
                                <div key={t.id} className="flex justify-between p-3 rounded-md bg-slate-50 dark:bg-slate-700/50">
                                    <div>
                                        <p className="font-semibold">{t.title}</p>
                                        <p className="text-xs text-slate-500">{new Date(t.date).toLocaleDateString()}</p>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <p className={`font-bold ${t.type === 'donation' ? 'text-green-600' : 'text-red-600'}`}>
                                            {t.type === 'donation' ? '+' : '-'}${t.amount.toFixed(2)}
                                        </p>
                                        {canManage && (
                                            <button onClick={() => deleteCampaignTransaction(t.id)} className="text-slate-400 hover:text-red-500">
                                                <TrashIcon className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                         </div>
                     </div>
                 </Card>
            </div>
        )
    };

    return selectedCampaign ? renderCampaignDetails() : renderCampaignList();
};

// Billing View Component
export const BillingView: React.FC = () => {
    const { billingRecords, paymentRecords, users, currentUser, hasPermission, addBulkBillingRecords, deleteBillingRecord, addPaymentRecord, deletePaymentRecord, currentClassInfo } = useAppContext();
    const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    
    const isBillingAdmin = hasPermission('billing', 'edit');

    const userBalances = useMemo(() => {
        const balances = new Map<string, number>();
        users.forEach(u => {
            const billed = billingRecords.filter(b => b.userId === u.id).reduce((s, b) => s + b.amount, 0);
            const paid = paymentRecords.filter(p => p.userId === u.id).reduce((s, p) => s + p.amount, 0);
            balances.set(u.id, billed - paid);
        });
        return balances;
    }, [users, billingRecords, paymentRecords]);

    const AdminView = () => (
        <div>
            {/* ... admin view implementation ... */}
        </div>
    );

    const MemberView = () => {
        if (!currentUser) return null;
        const myBills = billingRecords.filter(b => b.userId === currentUser.id).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        const myPayments = paymentRecords.filter(p => p.userId === currentUser.id).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        const myBalance = userBalances.get(currentUser.id) || 0;
        
        return (
            <div>
                 <Card className="p-4 mb-6">
                    <p className="text-sm text-slate-500 dark:text-slate-400">Current Balance</p>
                    <p className={`text-3xl font-bold ${myBalance > 0 ? 'text-red-600' : 'text-green-600'}`}>${myBalance.toFixed(2)}</p>
                    {myBalance > 0 && <p className="text-xs text-slate-500">A positive balance indicates an amount due.</p>}
                 </Card>
                 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card>
                        <div className="p-4 border-b"><h3 className="font-bold">Billing History</h3></div>
                        <div className="p-4 space-y-2">
                           {myBills.map(b => (
                               <div key={b.id} className="flex justify-between p-2 bg-slate-50 rounded">
                                   <div>
                                       <p className="font-semibold">{b.title}</p>
                                       <p className="text-xs text-slate-500">{new Date(b.date).toLocaleDateString()}</p>
                                   </div>
                                   <p className="font-semibold">${b.amount.toFixed(2)}</p>
                               </div>
                           ))}
                        </div>
                    </Card>
                     <Card>
                        <div className="p-4 border-b"><h3 className="font-bold">Payment History</h3></div>
                        <div className="p-4 space-y-2">
                           {myPayments.map(p => (
                               <div key={p.id} className="flex justify-between p-2 bg-slate-50 rounded">
                                   <div>
                                       <p className="font-semibold">{p.method} Payment</p>
                                       <p className="text-xs text-slate-500">{new Date(p.date).toLocaleDateString()}</p>
                                   </div>
                                   <p className="font-semibold text-green-600">-${p.amount.toFixed(2)}</p>
                               </div>
                           ))}
                        </div>
                    </Card>
                 </div>
            </div>
        )
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Billing</h2>
                 {isBillingAdmin && <div className="space-x-2">
                    <Button onClick={() => setIsPaymentModalOpen(true)}>Record Payment</Button>
                    <Button onClick={() => setIsBulkModalOpen(true)}>Create Bulk Bill</Button>
                 </div>}
            </div>
            {isBillingAdmin ? <AdminView /> : <MemberView />}
        </div>
    )
};

// Class Settings View Component
export const ClassSettingsView: React.FC = () => {
    const { 
        currentClassInfo, updateClassInfo, hasPermission, addRole, updateRole, deleteRole,
        addFinancialAccount, updateFinancialAccount, deleteFinancialAccount, addBillingType, deleteBillingType
    } = useAppContext();
    const [formData, setFormData] = useState<ClassInfo | null>(currentClassInfo);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<Role | null>(null);
    const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
    const [editingAccount, setEditingAccount] = useState<FinancialAccount | null>(null);
    const [newBillingType, setNewBillingType] = useState('');

    useEffect(() => {
        setFormData(currentClassInfo);
    }, [currentClassInfo]);

    if (!hasPermission('settings', 'view')) {
        return (
            <Card className="p-8 text-center">
                <h2 className="text-xl font-bold text-red-600 mb-2">Permission Denied</h2>
                <p className="text-slate-600 dark:text-slate-300">
                    You do not have permission to access class settings.
                </p>
            </Card>
        );
    }
    
    if (!formData) return null;
    const canEdit = hasPermission('settings', 'edit');

    const handleSave = () => {
        if(formData) {
            updateClassInfo(formData);
            alert("Settings saved!");
        }
    };

    const handleFormChange = (section: keyof ClassInfo, field: any, value: any) => {
        setFormData(prev => {
            if (!prev) return null;
            const newFormData = { ...prev };
            (newFormData[section] as any)[field] = value;
            return newFormData;
        });
    };
    
    const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => setFormData(prev => prev ? ({...prev, logoUrl: reader.result as string}) : null);
            reader.readAsDataURL(file);
        }
    };

    const handleAddBillingType = (e: React.FormEvent) => {
        e.preventDefault();
        addBillingType(newBillingType);
        setNewBillingType('');
    };
    
    return (
        <div className="space-y-6">
             <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">{currentClassInfo?.name} Settings</h2>
                {canEdit && <Button onClick={handleSave}>Save All Changes</Button>}
            </div>
            
            {/* General Settings */}
            <Card>
                <div className="p-4 border-b dark:border-slate-700"><h3 className="font-bold text-lg">General</h3></div>
                <div className="p-6 space-y-4">
                    <Input label="Community Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} disabled={!canEdit} />
                    <Input label="Community Type Label" value={formData.typeLabel} onChange={e => setFormData({...formData, typeLabel: e.target.value})} placeholder="e.g., Class, Group, Team" disabled={!canEdit}/>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Community Logo</label>
                        <div className="flex items-center space-x-4">
                            <img src={formData.logoUrl} alt="Logo Preview" className="w-24 h-24 object-contain bg-slate-100 dark:bg-slate-700 rounded-md p-2" />
                             <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" ref={fileInputRef} disabled={!canEdit}/>
                            <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()} disabled={!canEdit}>Upload New Logo</Button>
                        </div>
                    </div>
                </div>
            </Card>

            {/* Dashboard Settings */}
            <Card>
                <div className="p-4 border-b dark:border-slate-700"><h3 className="font-bold text-lg">Dashboard Widgets</h3></div>
                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                    {Object.entries(formData.dashboardSettings).map(([key, settings]) => {
                        const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                        const widgetSettings = settings as DashboardWidgetSettings;
                        return (
                             <div key={key} className="flex items-center justify-between">
                                <span className="font-medium text-slate-700 dark:text-slate-200">{label}</span>
                                <div className="flex items-center space-x-4">
                                     <Select 
                                        value={widgetSettings.count} 
                                        onChange={e => handleFormChange('dashboardSettings', key, {...widgetSettings, count: Number(e.target.value)})}
                                        disabled={!canEdit || !widgetSettings.enabled}
                                     >
                                        {[...Array(8)].map((_, i) => <option key={i+3} value={i+3}>{i+3}</option>)}
                                    </Select>
                                    <Toggle 
                                        checked={widgetSettings.enabled} 
                                        onChange={checked => handleFormChange('dashboardSettings', key, {...widgetSettings, enabled: checked})}
                                        disabled={!canEdit}
                                    />
                                </div>
                            </div>
                        )
                    })}
                </div>
            </Card>
            
            {/* Role Management */}
             <Card>
                <div className="p-4 border-b dark:border-slate-700 flex justify-between items-center">
                    <h3 className="font-bold text-lg">Role Management</h3>
                    {canEdit && <Button size="sm" onClick={() => { setEditingRole(null); setIsRoleModalOpen(true); }}>Add Role</Button>}
                </div>
                <div className="divide-y dark:divide-slate-700">
                    {formData.roles.map(role => (
                        <div key={role.id} className="p-4 flex justify-between items-center">
                            <div>
                                <p className="font-semibold text-slate-800 dark:text-slate-100">{role.name}</p>
                                {role.isSystemRole && <p className="text-xs text-slate-500">System Role - Cannot be deleted.</p>}
                            </div>
                            {canEdit && <div className="flex space-x-2">
                                <Button size="sm" variant="secondary" onClick={() => { setEditingRole(role); setIsRoleModalOpen(true); }}>
                                    <PencilIcon className="w-4 h-4" />
                                </Button>
                                {!role.isSystemRole && hasPermission('settings', 'delete') && (
                                     <Button size="sm" variant="secondary" onClick={() => deleteRole(role.id)}>
                                        <TrashIcon className="w-4 h-4" />
                                    </Button>
                                )}
                            </div>}
                        </div>
                    ))}
                </div>
            </Card>

             {/* Financial Settings */}
            <Card>
                <div className="p-4 border-b dark:border-slate-700"><h3 className="font-bold text-lg">Financial Settings</h3></div>
                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <h4 className="font-semibold">Financial Accounts</h4>
                            {canEdit && <Button size="sm" onClick={() => { setEditingAccount(null); setIsAccountModalOpen(true); }}>Add Account</Button>}
                        </div>
                        <div className="space-y-2">
                           {formData.financialAccounts.map(acc => (
                               <div key={acc.id} className="p-2 flex justify-between items-center bg-slate-100 dark:bg-slate-700/50 rounded">
                                   <div className="flex items-center space-x-2">
                                       <span className="text-slate-800 dark:text-slate-100">{acc.name}</span>
                                       {acc.isPrimary && <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-200">Primary</span>}
                                   </div>
                                    {canEdit && <div className="flex space-x-1">
                                       <Button size="sm" variant="secondary" onClick={() => { setEditingAccount(acc); setIsAccountModalOpen(true); }}><PencilIcon className="w-3 h-3"/></Button>
                                       {hasPermission('settings', 'delete') && <Button size="sm" variant="secondary" onClick={() => deleteFinancialAccount(acc.id)}><TrashIcon className="w-3 h-3"/></Button>}
                                   </div>}
                               </div>
                           ))}
                        </div>
                    </div>
                     <div>
                        <h4 className="font-semibold mb-2">Billing Types</h4>
                        <div className="space-y-2 mb-4">
                           {formData.billingTypes.map(bt => (
                               <div key={bt} className="p-2 flex justify-between items-center bg-slate-100 dark:bg-slate-700/50 rounded">
                                   <span className="text-slate-800 dark:text-slate-100">{bt}</span>
                                   {hasPermission('settings', 'delete') && <Button size="sm" variant="secondary" onClick={() => deleteBillingType(bt)}><TrashIcon className="w-3 h-3"/></Button>}
                               </div>
                           ))}
                        </div>
                        {canEdit && <form onSubmit={handleAddBillingType} className="flex space-x-2">
                            <Input value={newBillingType} onChange={e => setNewBillingType(e.target.value)} placeholder="New billing type..." className="flex-grow"/>
                            <Button type="submit">Add</Button>
                        </form>}
                    </div>
                </div>
            </Card>

            {/* In a real app, modals would be separate components */}
            {isRoleModalOpen && <p>Role editor modal would go here...</p> /* Placeholder */}
            {isAccountModalOpen && <p>Account editor modal would go here...</p> /* Placeholder */}
        </div>
    );
};
// --- END of copied components ---