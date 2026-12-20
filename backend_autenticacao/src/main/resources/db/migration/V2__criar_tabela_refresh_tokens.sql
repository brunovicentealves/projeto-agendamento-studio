-- Refresh tokens do login (entidade com.example.auth.entity.RefreshToken).
-- Só o hash SHA-256 do token fica no banco. Cada renovação revoga o token usado (revoked_at)
-- e cria outro; o logout revoga o atual. Os vencidos são apagados uma vez por dia.
CREATE TABLE refresh_tokens (
    id          BIGSERIAL                PRIMARY KEY,
    token_hash  VARCHAR(64)              NOT NULL,
    user_id     BIGINT                   NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    expires_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked_at  TIMESTAMP WITH TIME ZONE,
    CONSTRAINT uk_refresh_tokens_hash UNIQUE (token_hash),
    CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX ix_refresh_tokens_user ON refresh_tokens (user_id);
CREATE INDEX ix_refresh_tokens_expires ON refresh_tokens (expires_at);
