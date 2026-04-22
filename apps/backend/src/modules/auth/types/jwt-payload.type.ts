export interface JwtAccessPayload {
  sub: string;
  email: string;
}

export interface JwtRefreshPayload extends JwtAccessPayload {
  tokenId: string;
}
