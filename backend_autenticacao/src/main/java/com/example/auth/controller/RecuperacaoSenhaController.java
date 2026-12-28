package com.example.auth.controller;

import com.example.auth.dto.MensagemResponse;
import com.example.auth.dto.RecuperarSenhaRequest;
import com.example.auth.dto.RedefinirSenhaRequest;
import com.example.auth.service.RecuperacaoSenhaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth/senha")
@RequiredArgsConstructor
@Tag(name = "Recuperação de senha", description = "Envio do link por e-mail e troca da senha")
public class RecuperacaoSenhaController {

    private static final MensagemResponse PEDIDO_RECEBIDO = new MensagemResponse(
            "Se este e-mail estiver cadastrado, você vai receber um link para criar uma nova senha.");

    private final RecuperacaoSenhaService recuperacaoSenhaService;

    @Operation(summary = "Pedir o link de recuperação",
            description = "Envia um link de uso único, válido por 30 minutos. A resposta é a mesma para e-mail "
                    + "cadastrado ou não, para ninguém descobrir quem tem conta.")
    @ApiResponses({
            @ApiResponse(responseCode = "202", description = "Pedido recebido"),
            @ApiResponse(responseCode = "400", description = "E-mail inválido"),
            @ApiResponse(responseCode = "503", description = "Conta de e-mail do sistema não configurada")
    })
    @PostMapping("/recuperar")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public MensagemResponse recuperar(@Valid @RequestBody RecuperarSenhaRequest request) {
        recuperacaoSenhaService.solicitar(request.email());
        return PEDIDO_RECEBIDO;
    }

    @Operation(summary = "Criar a nova senha",
            description = "Usa o token do link, troca a senha e encerra as sessões abertas do usuário.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Senha trocada"),
            @ApiResponse(responseCode = "400", description = "Senha inválida, ou link vencido ou já usado")
    })
    @PostMapping("/redefinir")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void redefinir(@Valid @RequestBody RedefinirSenhaRequest request) {
        recuperacaoSenhaService.redefinir(request.token(), request.novaSenha());
    }
}
