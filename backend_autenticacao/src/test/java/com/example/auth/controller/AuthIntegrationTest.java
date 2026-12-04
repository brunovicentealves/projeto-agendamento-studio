package com.example.auth.controller;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Sobe a aplicação completa (segurança, JWT e banco H2 em memória)
 * e testa os endpoints como o front chama. Os usuários admin/user
 * são criados pelo DataInitializer na subida.
 */
@SpringBootTest
@AutoConfigureMockMvc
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
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.username").value("admin"))
                .andExpect(jsonPath("$.role").value("ROLE_ADMIN"));
    }

    @Test
    void loginComSenhaErradaEhRecusado() throws Exception {
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin\",\"password\":\"errada\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.accessToken").doesNotExist());
    }

    @Test
    void loginSemCamposDevolve400ComMensagens() throws Exception {
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.username").value("Username is required"))
                .andExpect(jsonPath("$.password").value("Password is required"));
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
    void registerComUsernameRepetidoEhRecusado() throws Exception {
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json("admin", "novo_admin@email.com", "senha123")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void registerComDadosInvalidosDevolve400ComMensagens() throws Exception {
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json("ab", "email-invalido", "123")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.username").value("Username must be between 3 and 50 characters"))
                .andExpect(jsonPath("$.email").value("Email should be valid"))
                .andExpect(jsonPath("$.password").value("Password must be between 6 and 100 characters"));
    }

    // ---------- acesso com token ----------

    @Test
    void endpointPublicoNaoPedeToken() throws Exception {
        mockMvc.perform(get("/api/public")).andExpect(status().isOk());
    }

    @Test
    void endpointProtegidoSemTokenEhNegado() throws Exception {
        mockMvc.perform(get("/api/user")).andExpect(status().is4xxClientError());
        mockMvc.perform(get("/api/auth/me")).andExpect(status().is4xxClientError());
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
                .andExpect(status().isForbidden());
    }

    @Test
    void adminAcessaEndpointDeAdmin() throws Exception {
        mockMvc.perform(get("/api/admin").header(HttpHeaders.AUTHORIZATION, bearer("admin", "admin123")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("admin"));
    }

    @Test
    void refreshTokenGeraNovoAccessToken() throws Exception {
        String refresh = tokens("user", "user123").refreshToken();

        mockMvc.perform(post("/api/auth/refresh").header(HttpHeaders.AUTHORIZATION, "Bearer " + refresh))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.username").value("user"));
    }

    // ---------- apoio ----------

    private record Tokens(String accessToken, String refreshToken) {
    }

    private Tokens tokens(String username, String senha) throws Exception {
        String corpo = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + senha + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return new Tokens(JsonPath.read(corpo, "$.accessToken"), JsonPath.read(corpo, "$.refreshToken"));
    }

    private String bearer(String username, String senha) throws Exception {
        return "Bearer " + tokens(username, senha).accessToken();
    }

    private static String json(String username, String email, String senha) {
        return "{\"username\":\"" + username + "\",\"email\":\"" + email + "\",\"password\":\"" + senha + "\"}";
    }
}
