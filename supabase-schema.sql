-- BioTracker Database Schema
-- Run this in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Studies table
CREATE TABLE studies (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    study_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Biomarkers table
CREATE TABLE biomarkers (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    study_id UUID NOT NULL REFERENCES studies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    normalized_name TEXT NOT NULL,
    value DECIMAL NOT NULL,
    unit TEXT NOT NULL DEFAULT '',
    ref_min DECIMAL,
    ref_max DECIMAL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User settings table (for storing encrypted API keys)
CREATE TABLE user_settings (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    openai_api_key_encrypted TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_studies_user_id ON studies(user_id);
CREATE INDEX idx_studies_study_date ON studies(study_date DESC);
CREATE INDEX idx_biomarkers_study_id ON biomarkers(study_id);
CREATE INDEX idx_biomarkers_user_id ON biomarkers(user_id);
CREATE INDEX idx_biomarkers_normalized_name ON biomarkers(normalized_name);

-- Row Level Security (RLS) - CRITICAL FOR DATA PRIVACY

-- Enable RLS on all tables
ALTER TABLE studies ENABLE ROW LEVEL SECURITY;
ALTER TABLE biomarkers ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- Studies policies: Users can only see/modify their own studies
CREATE POLICY "Users can view their own studies"
    ON studies FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own studies"
    ON studies FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own studies"
    ON studies FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own studies"
    ON studies FOR DELETE
    USING (auth.uid() = user_id);

-- Biomarkers policies: Users can only see/modify their own biomarkers
CREATE POLICY "Users can view their own biomarkers"
    ON biomarkers FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own biomarkers"
    ON biomarkers FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own biomarkers"
    ON biomarkers FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own biomarkers"
    ON biomarkers FOR DELETE
    USING (auth.uid() = user_id);

-- User settings policies
CREATE POLICY "Users can view their own settings"
    ON user_settings FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own settings"
    ON user_settings FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own settings"
    ON user_settings FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Function to automatically update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_studies_updated_at
    BEFORE UPDATE ON studies
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_settings_updated_at
    BEFORE UPDATE ON user_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
