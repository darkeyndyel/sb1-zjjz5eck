import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables. Please check your .env.local file.');
  console.error('Required variables: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY');
}

export const supabase: SupabaseClient = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
);

// Types
export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  address?: string;
  is_admin: boolean;
  referrer_id?: string;
  total_earnings: number;
  available_balance: number;
  total_withdrawn: number;
  created_at: string;
  updated_at: string;
}

export interface Slot {
  id: string;
  user_id: string;
  slot_name: string;
  slot_number: number;
  is_active: boolean;
  activation_date?: string;
  left_count: number;
  right_count: number;
  unilevel_earnings: number;
  pairing_earnings: number;
  is_matured: boolean;
  matured_date?: string;
  left_points: number;
  right_points: number;
  created_at: string;
  updated_at: string;
}

export interface SlotGenealogy {
  id: string;
  parent_slot_id?: string;
  child_slot_id: string;
  position: 'left' | 'right';
  level: number;
  created_at: string;
}

export interface Earning {
  id: string;
  user_id: string;
  slot_id: string;
  earning_type: 'unilevel' | 'pairing';
  amount: number;
  description?: string;
  date_earned: string;
  payout_request_id?: string;
  created_at: string;
}

export interface PayoutRequest {
  id: string;
  user_id: string;
  amount: number;
  payment_method: any;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  request_date: string;
  cutoff_date: string;
  processed_date?: string;
  processed_by?: string;
  notes?: string;
  created_at: string;
}

export interface SystemSetting {
  id: string;
  setting_key: string;
  setting_value: any;
  description?: string;
  updated_by?: string;
  updated_at: string;
}

export interface GlobalMessage {
  id: string;
  title: string;
  message: string;
  message_type: 'info' | 'warning' | 'error' | 'success';
  is_active: boolean;
  show_as_banner: boolean;
  show_as_popup: boolean;
  start_date: string;
  end_date?: string;
  created_by?: string;
  created_at: string;
}

// Auth helpers
export const getCurrentUser = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
};

export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();
  
  if (error) {
    console.error('Error fetching user profile:', error);
    return null;
  }
  
  return data;
};

export const getUserSlots = async (userId: string): Promise<Slot[]> => {
  const { data, error } = await supabase
    .from('slots')
    .select('*')
    .eq('user_id', userId)
    .order('slot_number');
  
  if (error) {
    console.error('Error fetching user slots:', error);
    return [];
  }
  
  return data || [];
};

export const createUserProfile = async (userId: string, profileData: Partial<UserProfile>) => {
  const { data, error } = await supabase
    .from('user_profiles')
    .insert([{ id: userId, ...profileData }])
    .select()
    .single();
  
  if (error) {
    console.error('Error creating user profile:', error);
    throw error;
  }
  
  return data;
};

export const purchaseSlot = async (userId: string, slotCount: number = 1) => {
  try {
    // Get existing slots count
    const { data: existingSlots } = await supabase
      .from('slots')
      .select('slot_number')
      .eq('user_id', userId)
      .order('slot_number', { ascending: false });
    
    const lastSlotNumber = existingSlots?.[0]?.slot_number || 0;
    
    // Get user profile for name
    const profile = await getUserProfile(userId);
    if (!profile) throw new Error('User profile not found');
    
    const slots = [];
    for (let i = 1; i <= slotCount; i++) {
      const slotNumber = lastSlotNumber + i;
      const slotName = slotNumber === 1 ? profile.full_name : `${profile.full_name} ${slotNumber}`;
      
      slots.push({
        user_id: userId,
        slot_name: slotName,
        slot_number: slotNumber
      });
    }
    
    const { data, error } = await supabase
      .from('slots')
      .insert(slots)
      .select();
    
    if (error) throw error;
    
    return data;
  } catch (error) {
    console.error('Error purchasing slot:', error);
    throw error;
  }
};

export const getSystemSettings = async (): Promise<Record<string, any>> => {
  const { data, error } = await supabase
    .from('system_settings')
    .select('setting_key, setting_value');
  
  if (error) {
    console.error('Error fetching system settings:', error);
    return {};
  }
  
  const settings: Record<string, any> = {};
  data?.forEach(setting => {
    settings[setting.setting_key] = setting.setting_value;
  });
  
  return settings;
};

export const updateSystemSetting = async (key: string, value: any) => {
  const { error } = await supabase
    .from('system_settings')
    .upsert({
      setting_key: key,
      setting_value: value,
      updated_at: new Date().toISOString()
    });
  
  if (error) {
    console.error('Error updating system setting:', error);
    throw error;
  }
};