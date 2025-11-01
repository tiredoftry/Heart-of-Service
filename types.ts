



export type View = 'dashboard' | 'directory' | 'events' | 'prayer' | 'chat' | 'admin' | 'profile' | 'attendance' | 'finance' | 'news' | 'recipes' | 'settings' | 'campaigns' | 'billing';
export type Theme = 'light' | 'dark' | 'system';

export interface PermissionSet {
  view: boolean;
  edit: boolean;
  delete: boolean;
}

export interface Permissions {
  dashboard: PermissionSet; // view only
  directory: PermissionSet;
  news: PermissionSet;
  events: PermissionSet;
  prayer: PermissionSet;
  recipes: PermissionSet;
  chat: PermissionSet;
  attendance: PermissionSet;
  finance: PermissionSet;
  billing: PermissionSet;
  campaigns: PermissionSet;
  admin: PermissionSet; // User management
  settings: PermissionSet; // Class settings
}

export interface Role {
  id: string;
  name: string;
  isSystemRole: boolean; // Cannot be deleted or have its name changed
  permissions: Permissions;
}

export interface DashboardWidgetSettings {
  enabled: boolean;
  count: number;
}

export interface DashboardSettings {
  upcomingEvents: DashboardWidgetSettings;
  activePrayers: DashboardWidgetSettings;
  latestNews: DashboardWidgetSettings;
  recentPayouts: DashboardWidgetSettings;
  upcomingMilestones: DashboardWidgetSettings;
  activeCampaigns: DashboardWidgetSettings;
}

export interface FinancialAccount {
  id: string;
  name: string;
  isPrimary: boolean;
}

export interface CustomLabels {
  churchInfoSection: string;
  isChurchMember: string;
  churchJoinDate: string;
  spiritualGifts: string;
}

export interface NewsletterContentOptions {
  upcomingEvents: boolean;
  activePrayers: boolean;
  latestNews: boolean;
  upcomingMilestones: boolean;
  activeCampaigns: boolean;
}

export interface ClassInfo {
  id: string;
  name:string;
  typeLabel: string; // e.g., "Class", "Group", "Team"
  logoUrl: string; // Base64 string
  dashboardSettings: DashboardSettings;
  financialAccounts: FinancialAccount[];
  billingTypes: string[];
  roles: Role[];
  // Fix: Added 'memberships' property to align with backend data model and fix access error in data.tsx.
  memberships: Membership[];
  customLabels: CustomLabels;
  newsletterSettings: {
    availableContent: NewsletterContentOptions;
  };
}

export interface PrivacySetting<T> {
  value: T;
  shared: boolean;
}

export interface DateWithYearPreference {
  date: string; // ISO string date part: 'YYYY-MM-DD'
  showYear: boolean;
}

// Represents the global user profile, without class-specific info
export interface User {
  id: string;
  name: string;
  email: string;
  password?: string; // Only for mock login
  theme: Theme;
  defaultView: View;
  defaultClassId: string | null;
  // This top-level role is ONLY for the global admin. All other roles are class-specific.
  role?: 'global_admin'; 
  isChurchMember: PrivacySetting<boolean>;
  churchJoinDate: PrivacySetting<string>;
  photoUrl: PrivacySetting<string>;
  phone: PrivacySetting<string>;
  address: PrivacySetting<string>;
  birthday: PrivacySetting<DateWithYearPreference>;
  anniversary: PrivacySetting<DateWithYearPreference>;
  spouse: PrivacySetting<string>;
  children: PrivacySetting<string[]>;
  status: PrivacySetting<string>;
  bio: PrivacySetting<string>;
  spiritualGifts: PrivacySetting<string[]>;
  areasOfInterest: PrivacySetting<string[]>;
  chatAvailability: 'all' | 'groups_only';
  employer: PrivacySetting<string>;
  jobTitle: PrivacySetting<string>;
  employmentStatus: PrivacySetting<string>;
  defaultOnlineVisibility: 'visible' | 'invisible';
}

export type NewsletterFrequency = 'none' | 'daily' | 'weekly' | 'urgent_only';

export interface UserNewsletterPreferences {
  frequency: NewsletterFrequency;
  content: NewsletterContentOptions;
}


// Represents a user's link to a specific class, with their role and status in that class
export interface Membership {
  userId: string;
  classId: string;
  roleId: string;
  active: boolean;
  classJoinDate: PrivacySetting<string>;
  newsletterPreferences: UserNewsletterPreferences;
}

// A combined type representing a user within the context of a specific class
// Fix: Use Omit<User, 'role'> to prevent a type conflict between User['role'] ('global_admin') and the class-specific 'role' (Role object).
export type ClassMember = Omit<User, 'role'> & {
  role: Role;
  active: boolean;
  classJoinDate: PrivacySetting<string>;
  newsletterPreferences: UserNewsletterPreferences;
};


export interface FoodListItem {
  item: string;
  broughtBy: string | null; // User ID
}

export interface Event {
  id: string;
  title: string;
  description: string;
  date: string; // ISO string for simplicity
  attendees: string[]; // Array of user IDs
  foodList: FoodListItem[];
  eventType: 'class' | 'special';
  photoUrl?: string; // Base64 string
}

export enum PrayerStatus {
  Active = 'active',
  Ongoing = 'ongoing',
  Closed = 'closed',
}

export type Emote = '🙏' | '❤️' | '🙌';

export interface PrayerRequest {
  id: string;
  submittedBy: string; // User ID
  title: string;
  isPraise: boolean;
  request: string;
  status: PrayerStatus;
  createdAt: string; // ISO string
  emotes: { userId: string; emote: Emote }[];
  prayingUsers: string[]; // User IDs
  linkedPrayerId?: string; // ID of the prayer request this praise is linked to
  isUrgent: boolean;
}

export interface ChatMessage {
  id: string;
  conversationId: string; // e.g., 'group-admins' or 'user-1_user-2'
  senderId: string;
  message: string;
  timestamp: string; // ISO string
}


export interface AttendanceRecord {
    id: string;
    date: string; // ISO string
    title: string;
    presentMembers: string[]; // Array of User IDs
    guests: string[]; // Array of guest names
    eventType: 'class' | 'special';
}

export interface FinancialRecord {
    id: string;
    accountId: string;
    type: 'donation' | 'expense';
    date: string; // ISO string
    title: string;
    amount: number;
    notes?: string;
}

export interface BillingRecord {
  id: string;
  userId: string;
  title: string;
  description?: string;
  type: string; // e.g., 'Dues', 'Event Fee'
  amount: number;
  date: string; // ISO string
  dueDate?: string; // ISO string
}

export interface PaymentRecord {
  id: string;
  userId: string;
  amount: number;
  date: string; // ISO string
  method: 'Cash' | 'Check' | 'Online' | 'Other';
  notes?: string;
}

export interface NewsArticle {
  id: string;
  authorId: string;
  title: string;
  content: string;
  createdAt: string; // ISO string
  isPinned: boolean;
}

export interface Recipe {
  id:string;
  authorId: string;
  title: string;
  description: string;
  photoUrl: string; // Base64 string
  ingredients: string[];
  instructions: string;
  prepTime: string; // e.g., "15 mins"
  cookTime: string; // e.g., "30 mins"
  servings: string; // e.g., "4-6"
  createdAt: string; // ISO string
  tags: string[];
}

export interface CampaignTransaction {
  id: string;
  campaignId: string;
  type: 'donation' | 'expense';
  title: string; // Donor name or expense title
  date: string; // ISO string
  amount: number;
}

export interface Campaign {
  id: string;
  title: string;
  description: string;
  goalAmount: number;
  goalUnitLabel: string; // e.g. $, shoes, items
  startDate: string; // ISO string
  endDate: string; // ISO string
}