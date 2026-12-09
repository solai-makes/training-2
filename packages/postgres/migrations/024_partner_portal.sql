ALTER TABLE store_delivery_people ADD COLUMN vehicle_type text NOT NULL DEFAULT 'Bicycle' CHECK(vehicle_type IN ('Bicycle','Motorcycle','Car','Van','Walking'));
WITH ranked AS (SELECT id,row_number() OVER(ORDER BY code) AS n FROM store_delivery_people WHERE sample) UPDATE store_delivery_people p SET vehicle_type=(ARRAY['Bicycle','Motorcycle','Car','Van'])[((r.n-1)%4+1)::int] FROM ranked r WHERE p.id=r.id;
CREATE TABLE store_partner_sessions(token_hash text PRIMARY KEY,person_id uuid NOT NULL REFERENCES store_delivery_people(id) ON DELETE CASCADE,expires_at timestamptz NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX partner_session_person ON store_partner_sessions(person_id);
CREATE TABLE store_partner_login_limits(identity_hash text PRIMARY KEY,attempts integer NOT NULL,window_started timestamptz NOT NULL DEFAULT now());
