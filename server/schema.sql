-- ============================================================================
-- CRMS — Supabase (PostgreSQL) schema
-- Run this in the Supabase SQL Editor to create the tables the server uses.
-- Replaces the previous MongoDB / Mongoose models.
-- ============================================================================

create extension if not exists pgcrypto;

-- Staff accounts (separate from administrators)
create table if not exists staffs (
    id uuid default gen_random_uuid() primary key,
    "accountType" text not null,
    "organizationName" text not null,
    email text unique not null,
    "passwordHash" text not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Administrator accounts
create table if not exists admins (
    id uuid default gen_random_uuid() primary key,
    name text not null,
    "organizationName" text not null,
    email text unique not null,
    "passwordHash" text not null,
    role text default 'Administrator',
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Faculty members
create table if not exists faculty (
    id uuid default gen_random_uuid() primary key,
    name text not null,
    email text not null,
    department text not null,
    role text default 'Professor',
    "assignedBuilding" text default 'Main Campus',
    "assignedRoom" text default '',
    phone text default '',
    status text default 'Active' check (status in ('Active','On leave','Inactive')),
    "passwordHash" text,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Rooms
create table if not exists rooms (
    id uuid default gen_random_uuid() primary key,
    name text not null,
    building text not null,
    type text default 'Single room',
    floor integer default 1 check (floor >= 1),
    capacity integer default 1,
    status text default 'Available' check (status in ('Available','Occupied','Reserved','Under maintenance')),
    "assignedTo" text default '',
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Calendar events
create table if not exists events (
    id uuid default gen_random_uuid() primary key,
    title text not null,
    category text default 'Event' check (category in ('Inspection','Maintenance','Move-in','Reservation','Event')),
    date text not null,
    "startTime" text default '09:00',
    "endTime" text default '10:00',
    room text default '',
    "assignedTo" text default '',
    status text default 'Scheduled' check (status in ('Scheduled','In progress','Completed','Cancelled')),
    notes text default '',
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Room history logs
create table if not exists history (
    id uuid default gen_random_uuid() primary key,
    room text not null,
    building text not null,
    person text not null,
    action text default 'Room Reserved' check (action in ('Room Reserved','Room Assigned','Key Card Issued','Inspection Completed','Room Checked Out','Maintenance Logged','Room Status Changed')),
    status text default 'Completed' check (status in ('Completed','Active','Returned','Cancelled')),
    staff text default 'Staff Admin',
    notes text default '',
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Department-scoped / two-way messages
create table if not exists messages (
    id uuid default gen_random_uuid() primary key,
    "facultyId" text default '',
    department text default '',
    sender text not null check (sender in ('admin','faculty','bot','system')),
    "senderName" text default '',
    "senderEmail" text default '',
    text text not null,
    room text default '',
    "emailDispatched" boolean default false,
    "emailRecipient" text default '',
    "emailPreviewUrl" text default '',
    "readByAdmin" boolean default false,
    "readByFaculty" boolean default false,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Helpful indexes
create index if not exists idx_staffs_email on staffs(email);
create index if not exists idx_admins_email on admins(email);
create index if not exists idx_faculty_email on faculty(email);
create index if not exists idx_messages_department on messages(department);
create index if not exists idx_messages_facultyId on messages("facultyId");
