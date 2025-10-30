/*
  # Real Estate Tokenization Platform Schema

  1. New Tables
    - `properties`
      - `id` (uuid, primary key)
      - `title` (text) - Property name
      - `description` (text) - Property description
      - `address` (text) - Property address
      - `city` (text) - City location
      - `state` (text) - State location
      - `image_url` (text) - Property image
      - `total_value` (numeric) - Total property value in USD
      - `total_tokens` (integer) - Total tokens available
      - `available_tokens` (integer) - Tokens available for purchase
      - `price_per_token` (numeric) - Price per token
      - `annual_yield` (numeric) - Expected annual yield percentage
      - `property_type` (text) - apartment/house/commercial
      - `bedrooms` (integer) - Number of bedrooms
      - `bathrooms` (integer) - Number of bathrooms
      - `sqft` (integer) - Square footage
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `user_tokens`
      - `id` (uuid, primary key)
      - `user_id` (uuid) - Reference to auth.users
      - `property_id` (uuid) - Reference to properties
      - `tokens_owned` (integer) - Number of tokens owned
      - `average_purchase_price` (numeric) - Average price paid per token
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `transactions`
      - `id` (uuid, primary key)
      - `user_id` (uuid) - Reference to auth.users
      - `property_id` (uuid) - Reference to properties
      - `transaction_type` (text) - buy/sell
      - `tokens` (integer) - Number of tokens
      - `price_per_token` (numeric) - Price per token at transaction
      - `total_amount` (numeric) - Total transaction amount
      - `created_at` (timestamptz)

    - `user_profiles`
      - `id` (uuid, primary key) - References auth.users
      - `email` (text)
      - `full_name` (text)
      - `balance` (numeric) - Available balance for trading
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Policies for authenticated users to:
      - View all properties
      - View their own tokens and transactions
      - Create transactions when buying/selling
      - View and update their own profile
*/

-- Create properties table
CREATE TABLE IF NOT EXISTS properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  address text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  image_url text NOT NULL,
  total_value numeric NOT NULL,
  total_tokens integer NOT NULL,
  available_tokens integer NOT NULL,
  price_per_token numeric NOT NULL,
  annual_yield numeric DEFAULT 0,
  property_type text NOT NULL,
  bedrooms integer DEFAULT 0,
  bathrooms integer DEFAULT 0,
  sqft integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create user_profiles table
CREATE TABLE IF NOT EXISTS user_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text DEFAULT '',
  balance numeric DEFAULT 100000,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create user_tokens table
CREATE TABLE IF NOT EXISTS user_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id uuid NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  tokens_owned integer NOT NULL DEFAULT 0,
  average_purchase_price numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, property_id)
);

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id uuid NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  transaction_type text NOT NULL,
  tokens integer NOT NULL,
  price_per_token numeric NOT NULL,
  total_amount numeric NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- Properties policies (public read)
CREATE POLICY "Anyone can view properties"
  ON properties FOR SELECT
  USING (true);

-- User profiles policies
CREATE POLICY "Users can view own profile"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- User tokens policies
CREATE POLICY "Users can view own tokens"
  ON user_tokens FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own tokens"
  ON user_tokens FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own tokens"
  ON user_tokens FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Transactions policies
CREATE POLICY "Users can view own transactions"
  ON transactions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own transactions"
  ON transactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Insert sample properties
INSERT INTO properties (title, description, address, city, state, image_url, total_value, total_tokens, available_tokens, price_per_token, annual_yield, property_type, bedrooms, bathrooms, sqft)
VALUES
  ('Luxury Downtown Apartment', 'Modern high-rise apartment with stunning city views, premium amenities, and smart home features.', '123 Main St, Unit 1501', 'New York', 'NY', 'https://images.pexels.com/photos/323780/pexels-photo-323780.jpeg', 1500000, 1000, 1000, 1500, 6.5, 'apartment', 3, 2, 2100),
  ('Beachfront Villa', 'Stunning oceanfront property with private beach access, infinity pool, and panoramic views.', '456 Ocean Drive', 'Miami', 'FL', 'https://images.pexels.com/photos/1732414/pexels-photo-1732414.jpeg', 3200000, 2000, 2000, 1600, 5.8, 'house', 5, 4, 4500),
  ('Silicon Valley Modern Home', 'Contemporary smart home in the heart of tech country with solar panels and EV charging.', '789 Innovation Blvd', 'Palo Alto', 'CA', 'https://images.pexels.com/photos/106399/pexels-photo-106399.jpeg', 2800000, 1500, 1500, 1866.67, 7.2, 'house', 4, 3, 3200),
  ('Historic Brownstone', 'Beautifully restored historic brownstone with original details and modern upgrades.', '321 Heritage Lane', 'Boston', 'MA', 'https://images.pexels.com/photos/1396122/pexels-photo-1396122.jpeg', 1200000, 800, 800, 1500, 6.0, 'house', 3, 2, 2400),
  ('Mountain View Condo', 'Ski-in/ski-out luxury condo with breathtaking mountain views and resort amenities.', '555 Alpine Way, Unit 203', 'Aspen', 'CO', 'https://images.pexels.com/photos/259588/pexels-photo-259588.jpeg', 1800000, 1200, 1200, 1500, 5.5, 'apartment', 2, 2, 1800),
  ('Urban Loft Space', 'Industrial-chic loft in converted warehouse with exposed brick and soaring ceilings.', '888 Factory St, Loft 4B', 'Austin', 'TX', 'https://images.pexels.com/photos/2631746/pexels-photo-2631746.jpeg', 850000, 600, 600, 1416.67, 8.0, 'apartment', 2, 1, 1500),
  ('Suburban Family Home', 'Spacious family home in top-rated school district with large backyard and modern kitchen.', '777 Maple Drive', 'Portland', 'OR', 'https://images.pexels.com/photos/186077/pexels-photo-186077.jpeg', 950000, 700, 700, 1357.14, 6.8, 'house', 4, 3, 2800),
  ('Waterfront Penthouse', 'Exclusive penthouse with 360-degree views, private terrace, and luxury finishes.', '999 Harbor Point, PH1', 'Seattle', 'WA', 'https://images.pexels.com/photos/1457842/pexels-photo-1457842.jpeg', 4500000, 3000, 3000, 1500, 5.2, 'apartment', 4, 3, 3800);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_tokens_user_id ON user_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_user_tokens_property_id ON user_tokens(property_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_property_id ON transactions(property_id);
CREATE INDEX IF NOT EXISTS idx_properties_city ON properties(city);
CREATE INDEX IF NOT EXISTS idx_properties_property_type ON properties(property_type);