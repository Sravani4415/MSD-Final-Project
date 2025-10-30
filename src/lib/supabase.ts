import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Property = {
  id: string;
  title: string;
  description: string;
  address: string;
  city: string;
  state: string;
  image_url: string;
  total_value: number;
  total_tokens: number;
  available_tokens: number;
  price_per_token: number;
  annual_yield: number;
  property_type: string;
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  created_at: string;
  updated_at: string;
};

export type UserToken = {
  id: string;
  user_id: string;
  property_id: string;
  tokens_owned: number;
  average_purchase_price: number;
  created_at: string;
  updated_at: string;
};

export type Transaction = {
  id: string;
  user_id: string;
  property_id: string;
  transaction_type: 'buy' | 'sell';
  tokens: number;
  price_per_token: number;
  total_amount: number;
  created_at: string;
};

export type UserProfile = {
  id: string;
  email: string;
  full_name: string;
  balance: number;
  created_at: string;
  updated_at: string;
};
