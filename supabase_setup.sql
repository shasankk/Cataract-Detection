-- ==============================================================================
-- Cataract Detection - Supabase Database & Storage Setup Script
-- Run this script in the Supabase SQL Editor (https://supabase.com/dashboard)
-- ==============================================================================

-- 1. Create the scans table
create table if not exists public.scans (
    id uuid default gen_random_uuid() primary key,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    patient_name text default 'Anonymous Patient',
    patient_id text,
    diagnosis text not null,          -- 'Cataract' or 'Normal'
    confidence numeric(5, 2) not null, -- e.g. 98.45
    severity text,                    -- 'Mild', 'Moderate', 'Severe', or 'Normal'
    image_url text,                   -- URL of uploaded eye scan
    report_url text,                  -- URL of generated PDF report
    notes text
);

-- 2. Enable Row Level Security (RLS)
alter table public.scans enable row level security;

-- 3. Create RLS Policies for scans table (Allow read & insert from frontend)
drop policy if exists "Allow public read access on scans" on public.scans;
create policy "Allow public read access on scans"
    on public.scans for select
    using (true);

drop policy if exists "Allow public insert access on scans" on public.scans;
create policy "Allow public insert access on scans"
    on public.scans for insert
    with check (true);

drop policy if exists "Allow public delete access on scans" on public.scans;
create policy "Allow public delete access on scans"
    on public.scans for delete
    using (true);

-- 4. Create Storage Buckets for Images and PDF Reports
insert into storage.buckets (id, name, public)
values ('eye-scans', 'eye-scans', true)
on conflict (id) do update set public = true;

insert into storage.buckets (id, name, public)
values ('reports', 'reports', true)
on conflict (id) do update set public = true;

-- 5. Storage Policies (Allow public upload and download)
drop policy if exists "Public Access for eye-scans bucket" on storage.objects;
create policy "Public Access for eye-scans bucket"
    on storage.objects for select
    using (bucket_id in ('eye-scans', 'reports'));

drop policy if exists "Public Upload for eye-scans bucket" on storage.objects;
create policy "Public Upload for eye-scans bucket"
    on storage.objects for insert
    with check (bucket_id in ('eye-scans', 'reports'));
