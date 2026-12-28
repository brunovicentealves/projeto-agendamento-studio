/** Resposta de login, cadastro e renovação. O refresh token não vem aqui: fica num cookie HttpOnly. */
export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  /** Validade do access token, em milissegundos. */
  expiresIn: number;
  username: string;
  email: string;
  role: string;
}

export interface MensagemResponse {
  mensagem: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}
