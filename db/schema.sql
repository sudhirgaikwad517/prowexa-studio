-- Prowexa Technologies database schema (PostgreSQL 13+)
-- Run with: npm run db:migrate   (uses DATABASE_URL)
-- Safe to re-run: every statement is idempotent.

-- 1. Contact inquiries, academy enquiries and job applications
CREATE TABLE IF NOT EXISTS leads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  service TEXT NOT NULL DEFAULT 'custom-software',
  budget TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS leads_created_at_idx ON leads (created_at DESC);

-- 2. Case studies
CREATE TABLE IF NOT EXISTS case_studies (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  client TEXT NOT NULL,
  industry TEXT NOT NULL,
  summary TEXT NOT NULL,
  challenge TEXT NOT NULL,
  solution TEXT NOT NULL,
  results TEXT[] NOT NULL DEFAULT '{}',
  tech_stack TEXT[] NOT NULL DEFAULT '{}',
  metrics JSONB NOT NULL DEFAULT '{}',
  cover_image TEXT,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Testimonials (submissions stay hidden until an admin approves them)
CREATE TABLE IF NOT EXISTS testimonials (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'client' CHECK (type IN ('client', 'academy')),
  quote TEXT NOT NULL,
  company_or_course TEXT,
  rating INT NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  avatar_url TEXT,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Blogs (submissions stay hidden until an admin approves them)
CREATE TABLE IF NOT EXISTS blogs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  content TEXT NOT NULL,
  cover_image TEXT,
  author TEXT NOT NULL DEFAULT 'Prowexa Engineering Team',
  is_published BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Admin email OTPs (only a SHA-256 hash of the code is stored)
CREATE TABLE IF NOT EXISTS admin_otps (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_email TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  is_used BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS admin_otps_email_idx ON admin_otps (admin_email, created_at DESC);

-- 6. Admin sessions (cookie holds a random token; only its SHA-256 hash is stored)
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  admin_email TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Key/value settings (email senders and signatures, one-time migration flags)
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Job openings shown on /careers (managed from the admin panel)
CREATE TABLE IF NOT EXISTS jobs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT 'Engineering',
  location TEXT NOT NULL DEFAULT 'Pune',
  employment_type TEXT NOT NULL DEFAULT 'Full-time',
  experience TEXT,
  salary_range TEXT,
  summary TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  responsibilities TEXT[] NOT NULL DEFAULT '{}',
  requirements TEXT[] NOT NULL DEFAULT '{}',
  is_open BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Job applications and their hiring pipeline
CREATE TABLE IF NOT EXISTS applications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  job_title TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  experience TEXT,
  current_company TEXT,
  current_location TEXT,
  notice_period TEXT,
  expected_ctc TEXT,
  portfolio_url TEXT,
  cover_note TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  rating INT CHECK (rating BETWEEN 1 AND 5),
  notes TEXT NOT NULL DEFAULT '',
  interview_at TIMESTAMPTZ,
  interview_mode TEXT,
  interview_location TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE applications DROP CONSTRAINT IF EXISTS applications_status_check;
ALTER TABLE applications ADD CONSTRAINT applications_status_check CHECK (status IN
  ('new', 'screening', 'shortlisted', 'interview', 'on_hold', 'offered', 'hired', 'rejected', 'withdrawn'));
CREATE INDEX IF NOT EXISTS applications_created_at_idx ON applications (created_at DESC);
CREATE INDEX IF NOT EXISTS applications_job_idx ON applications (job_id);

-- 10. Uploaded resumes (kept out of the applications table so lists stay light)
CREATE TABLE IF NOT EXISTS application_files (
  application_id UUID PRIMARY KEY REFERENCES applications(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INT NOT NULL,
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Activity timeline for applications and leads (status changes, emails, notes)
CREATE TABLE IF NOT EXISTS activity (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('application', 'lead')),
  entity_id UUID NOT NULL,
  kind TEXT NOT NULL,
  summary TEXT NOT NULL,
  detail JSONB NOT NULL DEFAULT '{}',
  actor TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS activity_entity_idx ON activity (entity_type, entity_id, created_at DESC);

-- 12. Leads: phone, internal notes and a fuller sales pipeline
ALTER TABLE leads ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS notes TEXT NOT NULL DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_status_check;
ALTER TABLE leads ADD CONSTRAINT leads_status_check CHECK (status IN
  ('new', 'contacted', 'qualified', 'proposal', 'won', 'lost', 'archived'));

-- One-time: the openings that used to be hard-coded on /careers.
WITH flag AS (
  INSERT INTO settings (key, value) VALUES ('jobs_seeded', 'true') ON CONFLICT (key) DO NOTHING RETURNING 1
)
INSERT INTO jobs (title, department, location, employment_type, summary, sort_order)
SELECT v.title, v.department, v.location, 'Full-time', v.summary, v.sort_order
FROM flag CROSS JOIN (VALUES
  ('Senior Full Stack Engineer', 'Engineering', 'Pune / Remote', 'Join our core team to build scalable digital products using modern tech stacks.', 1),
  ('Product Designer (UI/UX)', 'Design', 'Pune', 'Craft beautiful, intuitive user experiences for web and mobile applications.', 2),
  ('AI / ML Engineer', 'Engineering', 'Remote', 'Implement cutting-edge AI features and LLM integrations for our product portfolio.', 3)
) AS v(title, department, location, summary, sort_order);

-- One-time: move job applications that were stored as leads into applications.
WITH flag AS (
  INSERT INTO settings (key, value) VALUES ('applications_migrated', 'true') ON CONFLICT (key) DO NOTHING RETURNING 1
), moved AS (
  INSERT INTO applications (id, job_id, job_title, name, email, phone, experience, portfolio_url, cover_note, status, created_at)
  SELECT l.id,
         (SELECT j.id FROM jobs j WHERE j.title = trim(substring(l.service FROM 17)) LIMIT 1),
         trim(substring(l.service FROM 17)),
         l.name, l.email,
         NULLIF(trim(substring(l.company FROM 'Phone:\s*([^|]*)')), ''),
         NULLIF(trim(substring(l.company FROM 'Exp:\s*(.*)$')), ''),
         CASE WHEN trim(substring(l.budget FROM 'Portfolio:\s*(.*)$')) ~* '^https?://' THEN trim(substring(l.budget FROM 'Portfolio:\s*(.*)$')) END,
         l.message,
         CASE WHEN l.status = 'contacted' THEN 'interview' WHEN l.status = 'archived' THEN 'rejected' ELSE 'new' END,
         l.created_at
  FROM leads l CROSS JOIN flag
  WHERE l.service LIKE 'job-application:%'
  RETURNING id
)
DELETE FROM leads WHERE id IN (SELECT id FROM moved);

-- 12. Each opening gets a permanent shareable URL: /careers/<title>-<4 chars of id>
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS slug TEXT;
UPDATE jobs
   SET slug = trim(both '-' from regexp_replace(lower(title), '[^a-z0-9]+', '-', 'g')) || '-' || left(id::text, 4)
 WHERE slug IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS jobs_slug_key ON jobs (slug);

-- 13. SEO blog agent. Drafts live in their own table: nothing here is public until an admin approves
--     the draft, which copies it into blogs.
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS article JSONB;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE blogs ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS blog_drafts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'rewriting', 'approved', 'rejected')),
  category TEXT NOT NULL,
  search_query TEXT NOT NULL,
  title TEXT NOT NULL,
  article JSONB NOT NULL,
  questions TEXT[] NOT NULL DEFAULT '{}',
  warnings TEXT[] NOT NULL DEFAULT '{}',
  research TEXT NOT NULL DEFAULT '',
  allowed_sources JSONB NOT NULL DEFAULT '[]',
  notes JSONB NOT NULL DEFAULT '[]',
  version INT NOT NULL DEFAULT 1,
  blog_id UUID REFERENCES blogs(id) ON DELETE SET NULL,
  decided_by TEXT,
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS blog_drafts_created_idx ON blog_drafts (created_at DESC);

CREATE TABLE IF NOT EXISTS blog_runs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  trigger TEXT NOT NULL CHECK (trigger IN ('schedule', 'manual', 'rewrite', 'dry-run')),
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'succeeded', 'skipped', 'failed')),
  category TEXT,
  model TEXT,
  draft_id UUID REFERENCES blog_drafts(id) ON DELETE SET NULL,
  input_tokens INT NOT NULL DEFAULT 0,
  output_tokens INT NOT NULL DEFAULT 0,
  searches INT NOT NULL DEFAULT 0,
  cost_usd NUMERIC(10, 4) NOT NULL DEFAULT 0,
  message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS blog_runs_started_idx ON blog_runs (started_at DESC);
-- At most one run at a time, whatever starts it.
CREATE UNIQUE INDEX IF NOT EXISTS blog_runs_one_running ON blog_runs (status) WHERE status = 'running';

ALTER TABLE blog_runs DROP CONSTRAINT IF EXISTS blog_runs_status_check;
ALTER TABLE blog_runs ADD CONSTRAINT blog_runs_status_check CHECK (status IN
  ('running', 'succeeded', 'skipped', 'failed', 'cancelled'));

-- Daily totals only; nothing about the visitor is stored.
CREATE TABLE IF NOT EXISTS blog_stats (
  slug TEXT NOT NULL,
  day DATE NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('view', 'cta')),
  total INT NOT NULL DEFAULT 0,
  PRIMARY KEY (slug, day, kind)
);

-- The article (or page) a lead was reading before sending an enquiry.
ALTER TABLE leads ADD COLUMN IF NOT EXISTS source TEXT;
