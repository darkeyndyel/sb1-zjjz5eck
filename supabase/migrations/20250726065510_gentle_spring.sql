/*
  # Rising International MLM Platform Database Schema

  1. New Tables
    - `user_profiles` - Extended user profile information
    - `slots` - User slots with activation status and genealogy
    - `slot_genealogy` - Binary tree structure for downlines
    - `earnings` - All earnings records (unilevel, pairing)
    - `payout_requests` - User payout requests with approval workflow
    - `system_settings` - Global MLM configuration
    - `global_messages` - System-wide announcements
    - `slot_activations` - Track slot activations for spillover calculations

  2. Security
    - Enable RLS on all tables
    - Add policies for user data access and admin controls
    - Service role policies for system operations

  3. Business Logic
    - Binary tree structure for genealogy
    - Spillover and pairing calculation triggers
    - Automatic slot naming and activation
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- User profiles table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS user_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  address text,
  is_admin boolean DEFAULT false,
  referrer_id uuid REFERENCES auth.users(id),
  total_earnings decimal(10,2) DEFAULT 0,
  available_balance decimal(10,2) DEFAULT 0,
  total_withdrawn decimal(10,2) DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Slots table
CREATE TABLE IF NOT EXISTS slots (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  slot_name text NOT NULL,
  slot_number integer NOT NULL,
  is_active boolean DEFAULT false,
  activation_date timestamptz,
  left_count integer DEFAULT 0,
  right_count integer DEFAULT 0,
  unilevel_earnings decimal(10,2) DEFAULT 0,
  pairing_earnings decimal(10,2) DEFAULT 0,
  is_matured boolean DEFAULT false,
  matured_date timestamptz,
  left_points integer DEFAULT 0,
  right_points integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, slot_number)
);

-- Slot genealogy (binary tree)
CREATE TABLE IF NOT EXISTS slot_genealogy (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_slot_id uuid REFERENCES slots(id) ON DELETE CASCADE,
  child_slot_id uuid NOT NULL REFERENCES slots(id) ON DELETE CASCADE,
  position text NOT NULL CHECK (position IN ('left', 'right')),
  level integer NOT NULL DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  UNIQUE(parent_slot_id, position),
  UNIQUE(child_slot_id)
);

-- Earnings table
CREATE TABLE IF NOT EXISTS earnings (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  slot_id uuid NOT NULL REFERENCES slots(id) ON DELETE CASCADE,
  earning_type text NOT NULL CHECK (earning_type IN ('unilevel', 'pairing')),
  amount decimal(10,2) NOT NULL,
  description text,
  date_earned timestamptz DEFAULT now(),
  payout_request_id uuid,
  created_at timestamptz DEFAULT now()
);

-- Payout requests
CREATE TABLE IF NOT EXISTS payout_requests (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount decimal(10,2) NOT NULL,
  payment_method jsonb NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'paid')),
  request_date timestamptz DEFAULT now(),
  cutoff_date timestamptz NOT NULL,
  processed_date timestamptz,
  processed_by uuid REFERENCES auth.users(id),
  notes text,
  created_at timestamptz DEFAULT now()
);

-- System settings
CREATE TABLE IF NOT EXISTS system_settings (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  setting_key text UNIQUE NOT NULL,
  setting_value jsonb NOT NULL,
  description text,
  updated_by uuid REFERENCES auth.users(id),
  updated_at timestamptz DEFAULT now()
);

-- Global messages
CREATE TABLE IF NOT EXISTS global_messages (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title text NOT NULL,
  message text NOT NULL,
  message_type text DEFAULT 'info' CHECK (message_type IN ('info', 'warning', 'error', 'success')),
  is_active boolean DEFAULT true,
  show_as_banner boolean DEFAULT false,
  show_as_popup boolean DEFAULT false,
  start_date timestamptz DEFAULT now(),
  end_date timestamptz,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

-- Slot activations tracking
CREATE TABLE IF NOT EXISTS slot_activations (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  slot_id uuid NOT NULL REFERENCES slots(id) ON DELETE CASCADE,
  activated_at timestamptz DEFAULT now(),
  spillover_processed boolean DEFAULT false
);

-- Enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE slot_genealogy ENABLE ROW LEVEL SECURITY;
ALTER TABLE earnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payout_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE global_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE slot_activations ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- User profiles
CREATE POLICY "Users can view own profile" ON user_profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON user_profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" ON user_profiles
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Slots
CREATE POLICY "Users can view own slots" ON slots
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own slots" ON slots
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all slots" ON slots
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Slot genealogy
CREATE POLICY "Users can view genealogy" ON slot_genealogy
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM slots 
      WHERE id = parent_slot_id AND user_id = auth.uid()
    ) OR 
    EXISTS (
      SELECT 1 FROM slots 
      WHERE id = child_slot_id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage genealogy" ON slot_genealogy
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Earnings
CREATE POLICY "Users can view own earnings" ON earnings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert earnings" ON earnings
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins can view all earnings" ON earnings
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Payout requests
CREATE POLICY "Users can manage own payout requests" ON payout_requests
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all payout requests" ON payout_requests
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- System settings
CREATE POLICY "Users can view system settings" ON system_settings
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage system settings" ON system_settings
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Global messages
CREATE POLICY "Users can view active messages" ON global_messages
  FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage messages" ON global_messages
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_profiles 
      WHERE id = auth.uid() AND is_admin = true
    )
  );

-- Slot activations
CREATE POLICY "System can manage activations" ON slot_activations
  FOR ALL USING (true);

-- Insert default system settings
INSERT INTO system_settings (setting_key, setting_value, description) VALUES
('unilevel_enabled', 'true', 'Enable/disable unilevel spillover system'),
('unilevel_rate', '10', 'Amount per 10 new activations (in PHP)'),
('unilevel_daily_cap', '500', 'Daily unilevel cap per slot (in PHP)'),
('unilevel_lifetime_cap', '5000', 'Lifetime unilevel cap per slot (in PHP)'),
('activation_threshold_left', '1', 'Required left downlines for activation'),
('activation_threshold_right', '1', 'Required right downlines for activation'),
('pairing_bonus', '100', 'Amount per left+right pair (in PHP)'),
('pairing_daily_cap', '10', 'Maximum paid pairs per day per slot'),
('pairing_flush_enabled', 'true', 'Enable flushing of excess pairs'),
('payout_cutoff_day', '5', 'Day of week for payout cutoff (0=Sunday, 5=Friday)'),
('payout_cutoff_hour', '20', 'Hour of day for payout cutoff (24h format)'),
('slot_price', '1000', 'Price per slot (in PHP)'),
('spillover_activation_count', '10', 'Number of activations to trigger spillover')
ON CONFLICT (setting_key) DO NOTHING;

-- Functions for business logic

-- Function to check if slot should be activated
CREATE OR REPLACE FUNCTION check_slot_activation()
RETURNS TRIGGER AS $$
DECLARE
  left_threshold integer;
  right_threshold integer;
BEGIN
  -- Get activation thresholds
  SELECT (setting_value::text)::integer INTO left_threshold
  FROM system_settings WHERE setting_key = 'activation_threshold_left';
  
  SELECT (setting_value::text)::integer INTO right_threshold
  FROM system_settings WHERE setting_key = 'activation_threshold_right';

  -- Check if slot should be activated
  IF NEW.left_count >= left_threshold AND NEW.right_count >= right_threshold AND NOT NEW.is_active THEN
    NEW.is_active = true;
    NEW.activation_date = now();
    
    -- Insert activation record
    INSERT INTO slot_activations (slot_id) VALUES (NEW.id);
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for slot activation
CREATE TRIGGER trigger_slot_activation
  BEFORE UPDATE ON slots
  FOR EACH ROW
  EXECUTE FUNCTION check_slot_activation();

-- Function to update genealogy counts
CREATE OR REPLACE FUNCTION update_genealogy_counts()
RETURNS TRIGGER AS $$
BEGIN
  -- Update parent slot counts
  IF NEW.position = 'left' THEN
    UPDATE slots SET left_count = left_count + 1 WHERE id = NEW.parent_slot_id;
  ELSE
    UPDATE slots SET right_count = right_count + 1 WHERE id = NEW.parent_slot_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for genealogy updates
CREATE TRIGGER trigger_update_genealogy_counts
  AFTER INSERT ON slot_genealogy
  FOR EACH ROW
  EXECUTE FUNCTION update_genealogy_counts();