-- Run this script in the Supabase SQL Editor for the LeadCRM database

-- 1. Create the clients table to manage SaaS tenants
CREATE TABLE IF NOT EXISTS public.clients (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    company_name TEXT NOT NULL,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 1.1 Create the crm_users table to manage team members / callers / agents under a client
CREATE TABLE IF NOT EXISTS public.crm_users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'agent' CHECK (role IN ('admin', 'manager', 'agent', 'caller')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Note: Because this is a new database, we need to recreate the existing tables with a client_id column.
-- Alternatively, if tables exist, we would ADD COLUMN client_id UUID REFERENCES clients(id) ON DELETE CASCADE;

-- 2. Create the leads table (Multi-Tenant)
CREATE TABLE IF NOT EXISTS public.leads (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    client_name TEXT NOT NULL,
    contact TEXT NOT NULL,
    admission_date DATE,
    calling_date DATE,
    sr_no TEXT,
    lead_type TEXT,
    lead_existing_plan TEXT,
    lead_status TEXT DEFAULT 'Select Option',
    remark TEXT,
    assigned_to TEXT,
    follow_up_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Create lead_history table (Multi-Tenant via lead_id cascade, but good to have client_id for easy querying)
CREATE TABLE IF NOT EXISTS public.lead_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    action_type TEXT NOT NULL,
    description TEXT,
    created_by TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Create chat_messages table (Multi-Tenant)
CREATE TABLE IF NOT EXISTS public.chat_messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    user_phone TEXT NOT NULL,
    user_name TEXT,
    message TEXT NOT NULL,
    sender_type TEXT NOT NULL CHECK (sender_type IN ('user', 'admin')),
    is_read BOOLEAN DEFAULT false,
    attachment_url TEXT,
    attachment_type TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Create whatsapp_flows table (Multi-Tenant)
CREATE TABLE IF NOT EXISTS public.whatsapp_flows (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    trigger_keyword TEXT,
    is_active BOOLEAN DEFAULT true,
    nodes JSONB NOT NULL DEFAULT '[]',
    edges JSONB NOT NULL DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Optional: Enable Row Level Security (RLS)
-- If relying purely on frontend JS logic, you don't *strictly* need RLS, 
-- but it's best practice if you use Supabase Auth.
-- Since the frontend uses a custom session login, we will enforce multi-tenancy strictly in the frontend queries.

-- Create an initial test client
INSERT INTO public.clients (company_name, username, password)
VALUES ('Sneha Yoga HQ', 'admin', 'admin123')
ON CONFLICT DO NOTHING;
