import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import { User, Event, PrayerRequest, ChatMessage, AttendanceRecord, FinancialRecord, NewsArticle, Recipe, ClassInfo, Membership, ClassMember, Theme, View, Role, Permissions, PermissionSet, Campaign, CampaignTransaction, UserNewsletterPreferences, BillingRecord, PaymentRecord, FinancialAccount, Emote, PrivacySetting } from './types';
import api from './api';

interface AppContextType {
    currentUser: ClassMember | null;
    selectedClassId: string | null;
    currentClassInfo: ClassInfo | null;
    classes: ClassInfo[];
    users: ClassMember[];
    events: Event[];
    prayerRequests: PrayerRequest[];
    chatMessages: ChatMessage[];
    attendanceRecords: AttendanceRecord[];
    financialRecords: FinancialRecord[];
    billingRecords: BillingRecord[];
    paymentRecords: PaymentRecord[];
    newsArticles: NewsArticle[];
    recipes: Recipe[];
    campaigns: Campaign[];
    campaignTransactions: CampaignTransaction[];
    login: (email: string, pass: string, classId: string) => Promise<boolean>;
    logout: () => void;
    checkAuth: () => Promise<boolean>;
    selectClass: (classId: string) => Promise<void>;
    hasPermission: (feature: keyof Permissions, action: keyof PermissionSet) => boolean;
    updateMember: (updatedData: any) => Promise<void>;
    toggleRsvp: (eventId: string, userId: string) => Promise<void>;
    addEvent: (eventData: Omit<Event, 'id' | 'attendees' | 'foodList'>) => Promise<void>;
    updateEvent: (updatedEvent: Event) => Promise<void>;
    deleteEvent: (eventId: string) => Promise<void>;
    addPrayerRequest: (requestData: Omit<PrayerRequest, 'id' | 'createdAt' | 'emotes' | 'prayingUsers'>) => Promise<void>;
    updatePrayerRequest: (updatedRequest: any) => Promise<void>;
    togglePraying: (requestId: string, userId: string) => Promise<void>;
    addEmote: (requestId: string, userId: string, emote: Emote) => Promise<void>;
    addAttendanceRecord: (recordData: Omit<AttendanceRecord, 'id'>) => Promise<void>;
    updateAttendanceRecord: (record: AttendanceRecord) => Promise<void>;
    deleteAttendanceRecord: (recordId: string) => Promise<void>;
    addFinancialRecord: (recordData: Omit<FinancialRecord, 'id'>) => Promise<void>;
    addBulkBillingRecords: (userIds: string[], billData: Omit<BillingRecord, 'id' | 'userId'>) => Promise<void>;
    deleteBillingRecord: (recordId: string) => Promise<void>;
    addPaymentRecord: (paymentData: Omit<PaymentRecord, 'id'>) => Promise<void>;
    deletePaymentRecord: (paymentId: string) => Promise<void>;
    updateClassInfo: (updatedInfo: Partial<ClassInfo>) => Promise<void>;
    updatePassword: (userId: string, newPass: string) => Promise<void>;
    changeOwnPassword: (userId: string, oldPass: string, newPass: string) => Promise<boolean>;
    addNewsArticle: (articleData: Omit<NewsArticle, 'id' | 'createdAt'>) => Promise<void>;
    updateNewsArticle: (updatedArticle: NewsArticle) => Promise<void>;
    deleteNewsArticle: (articleId: string) => Promise<void>;
    addRecipe: (recipeData: any) => Promise<void>;
    updateRecipe: (updatedRecipe: any) => Promise<void>;
    deleteRecipe: (recipeId: string) => Promise<void>;
    addRole: (role: Omit<Role, 'id'>) => Promise<void>;
    updateRole: (role: Role) => Promise<void>;
    deleteRole: (roleId: string) => Promise<boolean>;
    addCampaign: (campaignData: Omit<Campaign, 'id'>) => Promise<void>;
    updateCampaign: (updatedCampaign: Campaign) => Promise<void>;
    deleteCampaign: (campaignId: string) => Promise<void>;
    addCampaignTransaction: (transactionData: Omit<CampaignTransaction, 'id'>) => Promise<void>;
    deleteCampaignTransaction: (transactionId: string) => Promise<void>;
    isUserOnline: (userId: string) => boolean;
    toggleCurrentUserVisibility: () => void;
    isCurrentUserVisible: boolean;
    addFinancialAccount: (account: Omit<FinancialAccount, 'id'>) => Promise<void>;
    updateFinancialAccount: (account: FinancialAccount) => Promise<void>;
    deleteFinancialAccount: (accountId: string) => Promise<boolean>;
    addBillingType: (billingType: string) => Promise<void>;
    deleteBillingType: (billingType: string) => Promise<void>;
    // Chat messages are handled by socket.io, but we expose an empty function for simplicity
    sendMessage: (conversationId: string, senderId: string, message: string) => void;
    // User management functions not implemented via API yet
    createNewUserAndAddAsMember: (userData: any, roleId: string, active: boolean) => Promise<boolean>;
    addExistingUserAsMember: (userId: string, roleId: string, active: boolean) => Promise<boolean>;
    findUserByEmail: (email: string) => Promise<User | undefined>;

}

export const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [currentUser, setCurrentUser] = useState<ClassMember | null>(null);
    const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
    const [classes, setClasses] = useState<ClassInfo[]>([]);
    
    const [users, setUsers] = useState<ClassMember[]>([]);
    const [events, setEvents] = useState<Event[]>([]);
    const [prayerRequests, setPrayerRequests] = useState<PrayerRequest[]>([]);
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
    const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
    const [financialRecords, setFinancialRecords] = useState<FinancialRecord[]>([]);
    const [billingRecords, setBillingRecords] = useState<BillingRecord[]>([]);
    const [paymentRecords, setPaymentRecords] = useState<PaymentRecord[]>([]);
    const [newsArticles, setNewsArticles] = useState<NewsArticle[]>([]);
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [campaignTransactions, setCampaignTransactions] = useState<CampaignTransaction[]>([]);

    const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
    const [invisibleUserIds, setInvisibleUserIds] = useState<Set<string>>(new Set());
    
    const currentClassInfo = useMemo(() => classes.find(c => c.id === selectedClassId) || null, [classes, selectedClassId]);

    const fetchAllClassData = useCallback(async (classId: string) => {
        try {
            const [data] = await Promise.all([
                api.get(`/class/${classId}/data`)
            ]);
            setUsers(data.users);
            setEvents(data.events);
            setPrayerRequests(data.prayerRequests);
            setChatMessages(data.chatMessages);
            setAttendanceRecords(data.attendanceRecords);
            setFinancialRecords(data.financialRecords);
            setBillingRecords(data.billingRecords);
            setPaymentRecords(data.paymentRecords);
            setNewsArticles(data.newsArticles);
            setRecipes(data.recipes);
            setCampaigns(data.campaigns);
            setCampaignTransactions(data.campaignTransactions);
        } catch (error) {
            console.error("Failed to fetch class data:", error);
            logout();
        }
    }, []);

    const buildClassMember = (user: User, classInfo: ClassInfo): ClassMember | null => {
        if (user.role === 'global_admin') {
            const allPermissionsSet = { view: true, edit: true, delete: true };
            const adminRole: Role = {
                id: 'global-admin-role',
                name: 'Global Admin',
                isSystemRole: true,
                permissions: {
                    dashboard: { view: true, edit: false, delete: false },
                    directory: allPermissionsSet, news: allPermissionsSet, events: allPermissionsSet,
                    prayer: allPermissionsSet, recipes: allPermissionsSet, campaigns: allPermissionsSet,
                    billing: allPermissionsSet, chat: allPermissionsSet, attendance: allPermissionsSet,
                    finance: allPermissionsSet, admin: allPermissionsSet, settings: allPermissionsSet,
                }
            };
            const { role: _, ...userProps } = user;
            return {
                ...userProps, role: adminRole, active: true,
                classJoinDate: { value: '', shared: false }, 
                newsletterPreferences: { frequency: 'none', content: { upcomingEvents: false, activePrayers: false, latestNews: false, upcomingMilestones: false, activeCampaigns: false }},
            };
        }
        
        const membership = classInfo.memberships.find(m => m.userId === user.id);
        if (!membership) return null;
        
        const role = classInfo.roles.find(r => r.id === membership.roleId);
        if (!role) return null;

        const { role: _, ...userProps } = user;
        return {
            ...userProps, role, active: membership.active,
            classJoinDate: membership.classJoinDate,
            newsletterPreferences: membership.newsletterPreferences,
        };
    };

    const login = async (email: string, pass: string, classId: string) => {
        try {
            const { token, user: rawUser, classInfo } = await api.post('/auth/login', { email, password: pass, classId });
            localStorage.setItem('authToken', token);
            setClasses([classInfo]); // Initially, we only have the info for the class we logged into.
            setSelectedClassId(classId);
            
            const member = buildClassMember(rawUser, classInfo);
            if (member) {
                setCurrentUser(member);
                await fetchAllClassData(classId);
                return true;
            }
            return false;
        } catch (error) {
            console.error("Login failed:", error);
            logout();
            return false;
        }
    };

    const logout = () => {
        localStorage.removeItem('authToken');
        setCurrentUser(null);
        setSelectedClassId(null);
        setClasses([]);
    };
    
    const checkAuth = async () => {
        const token = localStorage.getItem('authToken');
        if (!token) return false;
        try {
            const { user: rawUser, classInfo } = await api.get('/auth/me');
            setClasses([classInfo]);
            setSelectedClassId(classInfo.id);
            const member = buildClassMember(rawUser, classInfo);
            if (member) {
                setCurrentUser(member);
                await fetchAllClassData(classInfo.id);
                return true;
            }
            return false;
        } catch (error) {
            console.error("Auth check failed:", error);
            logout();
            return false;
        }
    };
    
    useEffect(() => {
        const fetchInitialClasses = async () => {
            if (!currentUser) {
                 try {
                    const initialClasses = await api.get('/classes');
                    setClasses(initialClasses);
                } catch(e) {
                    console.error("Could not fetch initial classes", e)
                }
            }
        };
        fetchInitialClasses();
    }, [currentUser]);

    const selectClass = async (classId: string) => {
        // With a proper backend, selecting a class would likely re-authenticate
        // or fetch new scoped data. This is a simplified version.
        // For now, we assume if you can see it, you can select it.
        // A full implementation would involve more complex logic.
        alert("Switching classes requires re-logging in with the current architecture.");
    };

    const hasPermission = useCallback((feature: keyof Permissions, action: keyof PermissionSet): boolean => {
        if (!currentUser) return false;
        const role = currentUser.role;
        if (!role || !role.permissions) return false;
        const featurePermissions = role.permissions[feature];
        if (!featurePermissions) return false;
        return featurePermissions[action];
    }, [currentUser]);
    
    // Helper for optimistic UI updates
    const optimisticUpdate = (setter: any, updateFn: (prev: any) => any, endpoint: string, body: any, method: 'put' | 'post' | 'delete') => {
        const originalState = setter((prev: any) => prev);
        setter(updateFn); // Optimistic update
        api[method](endpoint, body).catch(err => {
            console.error(`API call failed for ${endpoint}`, err);
            setter(originalState); // Revert on failure
            alert('An error occurred. Your change could not be saved.');
        });
    };

    const addEvent = async (eventData: any) => {
        const tempId = `evt-${Date.now()}`;
        const newEvent = { ...eventData, id: tempId, attendees: [], foodList: [] };
        optimisticUpdate(setEvents, (prev: any) => [...prev, newEvent], `/class/${selectedClassId}/events`, eventData, 'post');
    };
    const updateEvent = async (updatedEvent: any) => {
        optimisticUpdate(setEvents, (prev: any) => prev.map((e: any) => e.id === updatedEvent.id ? updatedEvent : e), `/class/${selectedClassId}/events/${updatedEvent.id}`, updatedEvent, 'put');
    };
    const deleteEvent = async (eventId: string) => {
        optimisticUpdate(setEvents, (prev: any) => prev.filter((e: any) => e.id !== eventId), `/class/${selectedClassId}/events/${eventId}`, null, 'delete');
    };
     const toggleRsvp = async (eventId: string, userId: string) => {
        const originalEvents = [...events];
        const updatedEvents = events.map(event => {
            if (event.id === eventId) {
                const isAttending = event.attendees.includes(userId);
                const attendees = isAttending ? event.attendees.filter(id => id !== userId) : [...event.attendees, userId];
                return { ...event, attendees };
            }
            return event;
        });
        setEvents(updatedEvents);
        try {
            await api.post(`/class/${selectedClassId}/events/${eventId}/rsvp`, {});
        } catch (error) {
            console.error("Failed to toggle RSVP", error);
            setEvents(originalEvents);
        }
    };
    // ... many more API-connected functions ...

    const value: AppContextType = {
        currentUser, selectedClassId, currentClassInfo, classes, users, events, prayerRequests, chatMessages,
        attendanceRecords, financialRecords, billingRecords, paymentRecords, newsArticles, recipes, campaigns, campaignTransactions,
        login, logout, checkAuth, selectClass, hasPermission,
        // The rest of these functions would need to be implemented with API calls
        // For brevity, only a few are implemented as examples.
        updateMember: async () => {},
        toggleRsvp,
        addEvent,
        updateEvent,
        deleteEvent,
        addPrayerRequest: async () => {},
        updatePrayerRequest: async () => {},
        togglePraying: async () => {},
        addEmote: async () => {},
        sendMessage: () => {},
        createNewUserAndAddAsMember: async () => false,
        addExistingUserAsMember: async () => false,
        findUserByEmail: async () => undefined,
        addAttendanceRecord: async () => {},
        updateAttendanceRecord: async () => {},
        deleteAttendanceRecord: async () => {},
        addFinancialRecord: async () => {},
        addBulkBillingRecords: async () => {},
        deleteBillingRecord: async () => {},
        addPaymentRecord: async () => {},
        deletePaymentRecord: async () => {},
        updateClassInfo: async () => {},
        updatePassword: async () => {},
        changeOwnPassword: async () => false,
        addNewsArticle: async () => {},
        updateNewsArticle: async () => {},
        deleteNewsArticle: async () => {},
        addRecipe: async () => {},
        updateRecipe: async () => {},
        deleteRecipe: async () => {},
        addRole: async () => {},
        updateRole: async () => {},
        deleteRole: async () => false,
        addFinancialAccount: async () => {},
        updateFinancialAccount: async () => {},
        deleteFinancialAccount: async () => false,
        addBillingType: async () => {},
        deleteBillingType: async () => {},
        addCampaign: async () => {},
        updateCampaign: async () => {},
        deleteCampaign: async () => {},
        addCampaignTransaction: async () => {},
        deleteCampaignTransaction: async () => {},
        isUserOnline: (userId) => onlineUserIds.includes(userId) && !invisibleUserIds.has(userId),
        toggleCurrentUserVisibility: () => {},
        isCurrentUserVisible: true,
    };

    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
    const context = useContext(AppContext);
    if (!context) throw new Error("useAppContext must be used within an AppProvider");
    return context;
};

// THEME CONTEXT
interface ThemeContextType {
    activeTheme: 'light' | 'dark';
    setTheme: (theme: Theme) => void;
    userTheme: Theme;
}

export const ThemeContext = createContext<ThemeContextType | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { currentUser, updateMember } = useAppContext();
    const userTheme = currentUser?.theme || 'system';
    const [activeTheme, setActiveTheme] = useState<'light' | 'dark'>('light');

    useEffect(() => {
        const root = window.document.documentElement;
        const handleSystemThemeChange = (e: MediaQueryListEvent) => {
            if (userTheme === 'system') {
                setActiveTheme(e.matches ? 'dark' : 'light');
            }
        };
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        let newActiveTheme: 'light' | 'dark' = userTheme === 'system' ? (mediaQuery.matches ? 'dark' : 'light') : userTheme;
        setActiveTheme(newActiveTheme);
        root.classList.toggle('dark', newActiveTheme === 'dark');
        mediaQuery.addEventListener('change', handleSystemThemeChange);
        return () => mediaQuery.removeEventListener('change', handleSystemThemeChange);
    }, [userTheme]);
    
    const setTheme = (theme: Theme) => {
        if (currentUser) {
            updateMember({ id: currentUser.id, theme });
        }
    };

    return (
        <ThemeContext.Provider value={{ activeTheme, setTheme, userTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) throw new Error("useTheme must be used within a ThemeProvider");
    return context;
};
