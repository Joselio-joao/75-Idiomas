CREATE TABLE IF NOT EXISTS languages (
 code text PRIMARY KEY, name text NOT NULL,
 lang_group text NOT NULL CHECK (lang_group IN ('base','national')),
 identifier_type text NOT NULL CHECK (identifier_type IN ('iso-639-1','internal')),
 iso639 text, validation_status text NOT NULL, validation_label text, scope text, notes text,
 CHECK (identifier_type = 'iso-639-1' OR iso639 IS NULL)
);
CREATE TABLE IF NOT EXISTS language_aliases (
 language_code text NOT NULL REFERENCES languages(code) ON DELETE CASCADE,
 alias text NOT NULL, PRIMARY KEY (language_code, alias)
);
CREATE TABLE IF NOT EXISTS entries (
 id text PRIMARY KEY, context text NOT NULL DEFAULT '', variant text,
 source_type text, source_reference text,
 status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed','reviewed','validated')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK (status <> 'validated' OR (source_reference IS NOT NULL AND length(trim(source_reference)) > 0))
);
CREATE TABLE IF NOT EXISTS entry_translations (
 entry_id text NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
 language_code text NOT NULL REFERENCES languages(code), text text NOT NULL, text_norm text NOT NULL,
 PRIMARY KEY (entry_id, language_code)
);
CREATE INDEX IF NOT EXISTS entry_translations_lookup ON entry_translations (language_code, text_norm);
CREATE TABLE IF NOT EXISTS entry_reviews (
 id bigserial PRIMARY KEY, entry_id text NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
 reviewer text NOT NULL, from_status text, to_status text NOT NULL, notes text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS proposals (
 id bigserial PRIMARY KEY, from_language text NOT NULL REFERENCES languages(code),
 to_language text NOT NULL REFERENCES languages(code), source_text text NOT NULL, target_text text NOT NULL,
 context text NOT NULL DEFAULT '', variant text, source_reference text, contact text,
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected')),
 resolved_by text, resolved_notes text, resolved_entry_id text REFERENCES entries(id),
 created_at timestamptz NOT NULL DEFAULT now(), resolved_at timestamptz
);
CREATE INDEX IF NOT EXISTS proposals_status ON proposals (status, created_at DESC);


-- Contas, sessões e recuperação de acesso.
CREATE TABLE IF NOT EXISTS users (
 id bigserial PRIMARY KEY,
 email text NOT NULL UNIQUE,
 password_hash text NOT NULL,
 role text NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
 is_active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 last_login_at timestamptz
);
CREATE TABLE IF NOT EXISTS user_sessions (
 id bigserial PRIMARY KEY,
 user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 token_hash text NOT NULL UNIQUE,
 csrf_hash text NOT NULL,
 expires_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 last_seen_at timestamptz NOT NULL DEFAULT now(),
 ip_hash text,
 user_agent text
);
CREATE INDEX IF NOT EXISTS user_sessions_expiry ON user_sessions(expires_at);
CREATE INDEX IF NOT EXISTS user_sessions_user ON user_sessions(user_id);
CREATE TABLE IF NOT EXISTS password_reset_tokens (
 id bigserial PRIMARY KEY,
 user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 token_hash text NOT NULL UNIQUE,
 expires_at timestamptz NOT NULL,
 used_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS password_reset_expiry ON password_reset_tokens(expires_at);
CREATE TABLE IF NOT EXISTS security_events (
 id bigserial PRIMARY KEY,
 event_type text NOT NULL,
 user_id bigint REFERENCES users(id) ON DELETE SET NULL,
 ip_hash text,
 details jsonb NOT NULL DEFAULT '{}'::jsonb,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS security_events_created ON security_events(created_at DESC);


-- Índice próprio de páginas públicas recolhidas pelo crawler do 75 Línguas.
CREATE TABLE IF NOT EXISTS search_documents (
 id bigserial PRIMARY KEY,
 url text NOT NULL UNIQUE,
 host text NOT NULL,
 title text NOT NULL DEFAULT '',
 body_text text NOT NULL,
 indexed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS search_documents_host ON search_documents(host);
CREATE INDEX IF NOT EXISTS search_documents_indexed ON search_documents(indexed_at DESC);
