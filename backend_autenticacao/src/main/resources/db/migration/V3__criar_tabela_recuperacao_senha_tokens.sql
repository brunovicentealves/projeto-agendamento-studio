-- Links de recuperação de senha (entidade com.example.auth.entity.RecuperacaoSenhaToken).
-- Só o hash SHA-256 do token fica no banco. Quando a senha é trocada, todos os links do usuário
-- são apagados (uso único). Os vencidos são apagados uma vez por dia.
CREATE TABLE recuperacao_senha_tokens (
    id          BIGSERIAL                PRIMARY KEY,
    token_hash  VARCHAR(64)              NOT NULL,
    user_id     BIGINT                   NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    expires_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_recuperacao_senha_tokens_hash UNIQUE (token_hash),
    CONSTRAINT fk_recuperacao_senha_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX ix_recuperacao_senha_tokens_user ON recuperacao_senha_tokens (user_id);
CREATE INDEX ix_recuperacao_senha_tokens_expires ON recuperacao_senha_tokens (expires_at);
