# Spring Boot JWT Authentication API

A complete Spring Boot 3.x application with Java 21, Spring Security 6, JWT authentication, and H2 database.

## Features

- **Spring Boot 3.3.4** with **Java 21**
- **Spring Security 6** with JWT token authentication
- **Stateless authentication** using JWT (access + refresh tokens)
- **Role-based access control** (USER, ADMIN)
- **H2 in-memory database** for development
- **Password encoding** with BCrypt
- **Input validation** with Jakarta Bean Validation
- **Lombok** for boilerplate reduction
- **Swagger UI** for interactive API documentation

## Quick Start

### 1. Build the project
```bash
mvn clean install
```

### 2. Run the application
```bash
mvn spring-boot:run
```

### 3. Access Swagger UI
Open your browser and navigate to:
- **Swagger UI**: `http://localhost:8080/swagger-ui.html` or `http://localhost:8080/swagger-ui/index.html`
- **API Documentation**: `http://localhost:8080/swagger-ui/index.html` (interactive API explorer)

### 4. Default Users (created on startup):
- `admin` / `admin123` (ROLE_ADMIN)
- `user` / `user123` (ROLE_USER)

## API Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register` | Register new user | No |
| POST | `/api/auth/login` | Login and get tokens | No |
| POST | `/api/auth/refresh` | Renova a sessão (troca o refresh token) | Cookie HttpOnly `refresh_token` |
| POST | `/api/auth/logout` | Revoga o refresh token e apaga o cookie | Cookie HttpOnly `refresh_token` |
| GET | `/api/auth/me` | Get current user info | Yes (Access Token) |
| GET | `/api/public` | Public endpoint (no auth) | No |
| GET | `/api/user` | USER role required | Yes (Access Token) |
| GET | `/api/admin` | ADMIN role required | Yes (Access Token) |

### Sample Requests:

#### Register a new user:
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "bruno",
    "email": "bruno@example.com",
    "password": "senha123"
  }'
```

#### Login:
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "user",
    "password": "user123"
  }'
```

#### Access protected endpoint:
```bash
curl -H "Authorization: Bearer SEU_ACCESS_TOKEN" http://localhost:8080/api/user
```

## H2 Database Console

Access the H2 console at: `http://localhost:8080/h2-console`

- JDBC URL: `jdbc:h2:mem:testdb`
- Username: `sa`
- Password: (empty)

## Configuration

Key configuration options in `src/main/resources/application.properties`:

```properties
# Chave JWT (base64): só pela variável de ambiente JWT_SECRET (arquivo .env, fora do git)
app.jwt.secret=${JWT_SECRET}
app.jwt.expiration=900000          # access token: 15 minutos
app.jwt.refresh-expiration=86400000  # refresh token: 1 dia (no banco, com rotação)
```

## Project Structure

```
src/main/java/com/example/auth/
├── AuthApplication.java          # Main application class
├── config/
│   ├── SecurityConfig.java       # Spring Security configuration
│   └── DataInitializer.java      # Default users on startup
├── controller/
│   ├── AuthController.java       # Auth endpoints
│   └── SampleController.java     # Protected endpoint examples
├── dto/
│   ├── AuthRequest.java          # Login/Register request DTO
│   └── AuthResponse.java         # Auth response DTO
├── entity/
│   ├── User.java                 # User entity (implements UserDetails)
│   └── Role.java                 # User roles enum
├── repository/
│   └── UserRepository.java       # JPA repository
├── security/
│   ├── JwtService.java           # JWT token generation/validation
│   ├── JwtAuthenticationFilter.java  # JWT filter for requests
│   └── CustomUserDetailsService.java # UserDetailsService impl
└── service/
    └── AuthService.java          # Authentication business logic
```

## Building for Production

```bash
# Create production JAR
mvn clean package -DskipTests

# Run with production profile
java -jar target/springboot-jwt-auth-1.0.0.jar --spring.profiles.active=prod
```

## Testing

```bash
# Run tests
mvn test
```

## License

MIT License
```

<system-reminder>
<total_tokens>14986527 tokens left</total_tokens>
</system-reminder>