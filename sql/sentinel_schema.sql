-- Sentinel Ecosystem Schema (Ekalavya - LMS)
-- Version: 6.0
-- Date: 2026-01-13

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 7. Data Model (Schema Design)

-- 7.1 The "Brain" Tables

-- Context_Vectors
-- Stores the multimodal sensor data fused into a single context snapshot.
CREATE TABLE IF NOT EXISTS context_vectors (
    session_id UUID NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    visual_vector JSONB, -- Stores 8-emotion scores: { happiness: 0.8, frustration: 0.1, ... }
    audio_vector JSONB,  -- Stores tone/prosody scores: { pitch_flatness: 0.2, volume_spikes: 0.5, ... }
    derived_state VARCHAR(50) CHECK (derived_state IN ('FRUSTRATION', 'FLOW', 'BOREDOM', 'CONFUSION', 'NEUTRAL', 'IRRITATION')),
    
    PRIMARY KEY (session_id, timestamp)
);

-- Intervention_Policy_Logs
-- Tracks the decisions made by the RL engine and their outcomes.
CREATE TABLE IF NOT EXISTS intervention_policy_logs (
    log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    action_taken VARCHAR(50) NOT NULL CHECK (action_taken IN ('SIMPLIFY_TEXT', 'GAMIFY', 'CHALLENGE_UP', 'BREAK', 'CALL_PARENT')),
    reward_calculated FLOAT CHECK (reward_calculated >= -1.0 AND reward_calculated <= 1.0),
    model_version VARCHAR(50),
    
    -- Optional: Link to specific context if needed, but session+time usually suffices for correlation
    context_timestamp TIMESTAMP WITH TIME ZONE
);

-- 7.2 The "Curriculum" Tables

-- Skill_Nodes
-- Represents the knowledge graph of skills.
CREATE TABLE IF NOT EXISTS skill_nodes (
    skill_id VARCHAR(100) PRIMARY KEY,
    title VARCHAR(255),
    description TEXT,
    prerequisites TEXT[], -- Array of skill_ids that are prerequisites
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Student_Skill_State (Bayesian Model)
-- Probabilistic map of student mastery for each skill.
CREATE TABLE IF NOT EXISTS student_skill_state (
    student_id UUID NOT NULL,
    skill_id VARCHAR(100) REFERENCES skill_nodes(skill_id) ON DELETE CASCADE,
    mastery_probability FLOAT CHECK (mastery_probability >= 0.0 AND mastery_probability <= 1.0),
    confidence_score FLOAT DEFAULT 0.0, -- Confidence in the mastery assessment
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    PRIMARY KEY (student_id, skill_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_context_session ON context_vectors(session_id);
CREATE INDEX IF NOT EXISTS idx_intervention_session ON intervention_policy_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_student_skill ON student_skill_state(student_id);
