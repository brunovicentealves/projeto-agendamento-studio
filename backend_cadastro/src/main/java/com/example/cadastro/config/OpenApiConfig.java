package com.example.cadastro.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI customOpenAPI() {
        return new OpenAPI()
                .servers(List.of(
                        new Server().url("http://localhost:8081").description("Servidor Local - Cadastro de Clientes")
                ))
                .info(new Info()
                        .title("Api cadastro Clientes")
                        .version("1.0.0")
                        .description("API NoSQL (MongoDB) para gerenciamento e cadastro de clientes e endereços."));
    }
}