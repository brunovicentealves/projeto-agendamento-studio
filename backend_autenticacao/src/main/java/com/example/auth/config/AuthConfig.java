package com.example.auth.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

import java.time.Clock;

@Configuration
@EnableAsync
@EnableScheduling
public class AuthConfig {

    /** Relógio injetável: nos testes dá para controlar a data de expiração dos refresh tokens. */
    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }
}
