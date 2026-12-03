BEGIN;

CREATE TABLE regional_risk_assessments (
  assessment_date date PRIMARY KEY,
  assessment jsonb NOT NULL,
  generated_at timestamptz NOT NULL DEFAULT now()
);

COMMIT;
