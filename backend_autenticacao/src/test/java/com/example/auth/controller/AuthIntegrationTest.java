package com.example.auth.controller;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import jakarta.servlet.http.Cookie;
import org.springframework.test.web.servlet.MvcResult;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Sobe a aplicação completa (segurança, JWT e banco H2 em memória, perfil "test")
 * e testa os endpoints como o front chama. Os usuários admin/user
 * são criados pelo DataInitializer na subida.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    // ---------- login ----------

    @Test
    void loginComCredenciaisCorretasDevolveTokens() throws Exception {
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin\",\"password\":\"admin123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").doesNotExist())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresIn").isNumber())
                .andExpect(jsonPath("$.username").value("admin"))
                .andExpect(jsonPath("$.role").value("ROLE_ADMIN"));
    }

    @Test
    void loginComSenhaErradaDevolve401ComMensagem() throws Exception {
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin\",\"password\":\"errada\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.mensagem").value("Usuário ou senha inválidos"))
                .andExpect(jsonPath("$.accessToken").doesNotExist());
    }

    @Test
    void loginDeUsuarioInexistenteDevolve401() throws Exception {
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"ninguem\",\"password\":\"qualquer\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.mensagem").value("Usuário ou senha inválidos"));
    }

    @Test
    void loginSemCamposDevolve400ComMensagens() throws Exception {
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensagem").value("Dados inválidos"))
                .andExpect(jsonPath("$.campos.username").value("Informe o nome de usuário"))
                .andExpect(jsonPath("$.campos.password").value("Informe a senha"));
    }

    // ---------- cadastro de usuário ----------

    @Test
    void registerCriaUsuarioQueConsegueFazerLogin() throws Exception {
        String username = "teste_" + UUID.randomUUID().toString().substring(0, 8);

        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json(username, username + "@email.com", "senha123")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(username))
                .andExpect(jsonPath("$.role").value("ROLE_USER"))
                .andExpect(jsonPath("$.accessToken").isNotEmpty());

        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"senha123\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void registerComUsernameRepetidoDevolve409ComMensagem() throws Exception {
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json("admin", "novo_admin@email.com", "senha123")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensagem").value("Este nome de usuário já está em uso"));
    }

    @Test
    void registerComEmailRepetidoDevolve409ComMensagem() throws Exception {
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json("outro_nome", "admin@example.com", "senha123")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensagem").value("Este e-mail já está cadastrado"));
    }

    @Test
    void registerComDadosInvalidosDevolve400ComMensagens() throws Exception {
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json("ab", "email-invalido", "123")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.username").value("O nome de usuário deve ter entre 3 e 50 caracteres"))
                .andExpect(jsonPath("$.campos.email").value("E-mail inválido"))
                .andExpect(jsonPath("$.campos.password").value("A senha deve ter entre 6 e 100 caracteres"));
    }

    // ---------- acesso com token ----------

    @Test
    void endpointPublicoNaoPedeToken() throws Exception {
        mockMvc.perform(get("/api/public")).andExpect(status().isOk());
    }

    @Test
    void endpointProtegidoSemTokenDevolve401() throws Exception {
        mockMvc.perform(get("/api/user"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.mensagem").value("Token ausente, inválido ou expirado"));
    }

    @Test
    void tokenMalFormadoDevolve401EmVezDeErroInterno() throws Exception {
        mockMvc.perform(get("/api/user").header(HttpHeaders.AUTHORIZATION, "Bearer isso-nao-e-um-jwt"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tokenDeOutraAssinaturaDevolve401() throws Exception {
        String tokenFalso = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhZG1pbiJ9.assinatura-falsa-qualquer";
        mockMvc.perform(get("/api/admin").header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenFalso))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void meDevolveOUsuarioDoToken() throws Exception {
        mockMvc.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, bearer("user", "user123")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("user"));
    }

    @Test
    void userAcessaEndpointDeUserMasNaoODeAdmin() throws Exception {
        String token = bearer("user", "user123");

        mockMvc.perform(get("/api/user").header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("user"));

        mockMvc.perform(get("/api/admin").header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.mensagem").value("Acesso negado: você não tem permissão para este recurso"));
    }

    @Test
    void adminAcessaEndpointDeAdmin() throws Exception {
        mockMvc.perform(get("/api/admin").header(HttpHeaders.AUTHORIZATION, bearer("admin", "admin123")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("admin"));
    }

    @Test
    void meSemTokenDevolve401EmVezDeErroInterno() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    // ---------- refresh token: cookie HttpOnly, rotação e logout ----------

    @Test
    void loginColocaORefreshTokenEmCookieHttpOnlyENaoNoCorpo() throws Exception {
        MvcResult resultado = login("user", "user123");

        String setCookie = resultado.getResponse().getHeader(HttpHeaders.SET_COOKIE);
        assertThat(setCookie)
                .startsWith("refresh_token=")
                .contains("HttpOnly", "SameSite=Strict", "Path=/api/auth", "Max-Age=86400");
        assertThat(resultado.getResponse().getContentAsString()).doesNotContain("refreshToken");
    }

    @Test
    void refreshDevolveNovoAccessTokenETrocaOCookie() throws Exception {
        Cookie antigo = login("user", "user123").getResponse().getCookie("refresh_token");

        MvcResult renovado = mockMvc.perform(post("/api/auth/refresh").cookie(antigo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.username").value("user"))
                .andReturn();

        Cookie novo = renovado.getResponse().getCookie("refresh_token");
        assertThat(novo).isNotNull();
        assertThat(novo.getValue()).isNotEqualTo(antigo.getValue());
        String access = JsonPath.read(renovado.getResponse().getContentAsString(), "$.accessToken");
        mockMvc.perform(get("/api/user").header(HttpHeaders.AUTHORIZATION, "Bearer " + access))
                .andExpect(status().isOk());
    }

    @Test
    void refreshTokenJaUsadoEncerraTodasAsSessoesDoUsuario() throws Exception {
        Cookie antigo = login("user", "user123").getResponse().getCookie("refresh_token");
        Cookie novo = mockMvc.perform(post("/api/auth/refresh").cookie(antigo))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie("refresh_token");

        // alguém reaproveita o token antigo (ex.: foi roubado)
        mockMvc.perform(post("/api/auth/refresh").cookie(antigo))
                .andExpect(status().isUnauthorized());

        // por segurança, o token novo também deixou de valer
        mockMvc.perform(post("/api/auth/refresh").cookie(novo))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logoutRevogaORefreshTokenEApagaOCookie() throws Exception {
        Cookie cookie = login("user", "user123").getResponse().getCookie("refresh_token");

        MvcResult saida = mockMvc.perform(post("/api/auth/logout").cookie(cookie))
                .andExpect(status().isNoContent())
                .andReturn();
        assertThat(saida.getResponse().getHeader(HttpHeaders.SET_COOKIE)).contains("refresh_token=", "Max-Age=0");

        mockMvc.perform(post("/api/auth/refresh").cookie(cookie))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logoutSemCookieDevolve204() throws Exception {
        mockMvc.perform(post("/api/auth/logout")).andExpect(status().isNoContent());
    }

    @Test
    void accessTokenNoCookieNaoRenovaSessao() throws Exception {
        String access = tokenDeAcesso("user", "user123");

        mockMvc.perform(post("/api/auth/refresh").cookie(new Cookie("refresh_token", access)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.mensagem").value("Token inválido ou expirado"));
    }

    @Test
    void refreshTokenNaoAbreEndpointProtegido() throws Exception {
        String refresh = login("user", "user123").getResponse().getCookie("refresh_token").getValue();

        mockMvc.perform(get("/api/user").header(HttpHeaders.AUTHORIZATION, "Bearer " + refresh))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void refreshSemCookieDevolve401() throws Exception {
        mockMvc.perform(post("/api/auth/refresh"))
                .andExpect(status().isUnauthorized());
    }

    // ---------- apoio ----------

    private MvcResult login(String username, String senha) throws Exception {
        return mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + senha + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
    }

    private String tokenDeAcesso(String username, String senha) throws Exception {
        return JsonPath.read(login(username, senha).getResponse().getContentAsString(), "$.accessToken");
    }

    private String bearer(String username, String senha) throws Exception {
        return "Bearer " + tokenDeAcesso(username, senha);
    }

    private static String json(String username, String email, String senha) {
        return "{\"username\":\"" + username + "\",\"email\":\"" + email + "\",\"password\":\"" + senha + "\"}";
    }
}
