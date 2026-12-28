package com.example.auth.controller;

import com.example.auth.exception.EmailIndisponivelException;
import com.example.auth.exception.ErroResponse;
import com.example.auth.exception.LinkRecuperacaoInvalidoException;
import com.example.auth.exception.TokenInvalidoException;
import com.example.auth.exception.UsuarioJaCadastradoException;
import io.jsonwebtoken.JwtException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Converte as exceções em respostas JSON com o status HTTP certo e uma mensagem
 * que o front pode mostrar (campo "mensagem").
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErroResponse> handleValidacao(MethodArgumentNotValidException ex) {
        Map<String, String> campos = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(erro -> campos.putIfAbsent(erro.getField(), erro.getDefaultMessage()));
        return resposta(HttpStatus.BAD_REQUEST, ErroResponse.of(400, "Dados inválidos", campos));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErroResponse> handleCorpoInvalido(HttpMessageNotReadableException ex) {
        return resposta(HttpStatus.BAD_REQUEST, "Corpo da requisição inválido. Confira o JSON enviado.");
    }

    @ExceptionHandler(UsuarioJaCadastradoException.class)
    public ResponseEntity<ErroResponse> handleUsuarioJaCadastrado(UsuarioJaCadastradoException ex) {
        return resposta(HttpStatus.CONFLICT, ex.getMessage());
    }

    /** Senha errada ou usuário inexistente no login. */
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ErroResponse> handleCredenciaisInvalidas(AuthenticationException ex) {
        return resposta(HttpStatus.UNAUTHORIZED, "Usuário ou senha inválidos");
    }

    @ExceptionHandler({TokenInvalidoException.class, JwtException.class})
    public ResponseEntity<ErroResponse> handleTokenInvalido(RuntimeException ex) {
        return resposta(HttpStatus.UNAUTHORIZED, "Token inválido ou expirado");
    }

    @ExceptionHandler(LinkRecuperacaoInvalidoException.class)
    public ResponseEntity<ErroResponse> handleLinkRecuperacaoInvalido(LinkRecuperacaoInvalidoException ex) {
        return resposta(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(EmailIndisponivelException.class)
    public ResponseEntity<ErroResponse> handleEmailIndisponivel(EmailIndisponivelException ex) {
        log.warn("Recuperação de senha pedida, mas o e-mail não está configurado (variáveis MAIL_*)");
        return resposta(HttpStatus.SERVICE_UNAVAILABLE, ex.getMessage());
    }

    /** Autenticado, mas sem o perfil exigido (ex.: ROLE_USER em endpoint de ADMIN). */
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErroResponse> handleAccessDenied(AccessDeniedException ex) {
        return resposta(HttpStatus.FORBIDDEN, "Acesso negado: você não tem permissão para este recurso");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErroResponse> handleInesperado(Exception ex) {
        // Erros do próprio Spring (404, 405, header obrigatório ausente...) mantêm o status original
        if (ex instanceof ErrorResponse erroSpring) {
            HttpStatus status = HttpStatus.valueOf(erroSpring.getStatusCode().value());
            return resposta(status, erroSpring.getBody().getDetail());
        }
        log.error("Erro inesperado na API de autenticação", ex);
        return resposta(HttpStatus.INTERNAL_SERVER_ERROR, "Erro interno ao processar a requisição. Tente novamente.");
    }

    private static ResponseEntity<ErroResponse> resposta(HttpStatus status, String mensagem) {
        return resposta(status, ErroResponse.of(status.value(), mensagem));
    }

    private static ResponseEntity<ErroResponse> resposta(HttpStatus status, ErroResponse corpo) {
        return ResponseEntity.status(status).body(corpo);
    }
}
