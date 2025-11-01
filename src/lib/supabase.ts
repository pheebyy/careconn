import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database types
export interface User {
  id: string;
  email: string;
  full_name?: string;
  role: 'client' | 'caregiver' | 'admin';
  phone?: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

export interface CaregiverProfile {
  id: string;
  user_id: string;
  bio?: string;
  experience_years: number;
  specialties: string[];
  hourly_rate?: number;
  availability_status: 'available' | 'busy' | 'offline';
  verified: boolean;
  rating: number;
  total_reviews: number;
  location?: string;
  created_at: string;
  updated_at: string;
  users?: User;
}

export interface CareRequest {
  id: string;
  client_id: string;
  caregiver_id?: string;
  service_type: string;
  preferred_date?: string;
  preferred_time?: string;
  duration_hours?: number;
  notes?: string;
  status: 'pending' | 'accepted' | 'declined' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  client_id: string;
  caregiver_id: string;
  care_request_id: string;
  rating: number;
  comment?: string;
  created_at: string;
}

export interface Appointment {
  id: string;
  care_request_id: string;
  client_id: string;
  caregiver_id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  notes?: string;
  created_at: string;
  updated_at: string;
}