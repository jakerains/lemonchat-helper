/**
 * OAuth/PKCE authentication manager
 * 
 * Handles the OAuth 2.0 flow with PKCE for secure device authentication.
 */

import { shell } from 'electron';
import crypto from 'crypto';

interface OAuthConfig {
  clientId: string;
  authUrl: string;
  redirectUri: string;
  scope?: string;
  onOpenAuthorizePage?: (url: string) => void;
  onComplete?: () => void;
}

interface PKCEChallenge {
  code_verifier: string;
  code_challenge: string;
}

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

/**
 * Manages OAuth/PKCE authentication flow
 */
export class OAuthManager {
  private config: OAuthConfig;
  private currentChallenge: PKCEChallenge | null = null;
  private currentState: string | null = null;

  constructor(config: OAuthConfig) {
    this.config = {
      ...config,
      scope: config.scope || 'meetings:write device:register',
    };
  }

  /**
   * Generate a PKCE challenge for secure OAuth
   */
  private async generatePKCEChallenge(): Promise<PKCEChallenge> {
    // Generate a random code verifier
    const code_verifier = crypto.randomBytes(32).toString('base64url');
    
    // Create SHA256 hash of the verifier
    const hash = crypto.createHash('sha256').update(code_verifier).digest();
    
    // Base64 URL encode the hash for the challenge
    const code_challenge = hash.toString('base64url');
    
    return {
      code_verifier,
      code_challenge,
    };
  }

  /**
   * Generate a random state parameter for CSRF protection
   */
  private generateState(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Start the OAuth flow by opening the browser
   */
  async startAuthFlow(): Promise<void> {
    this.currentChallenge = await this.generatePKCEChallenge();
    this.currentState = this.generateState();

    const params = new URLSearchParams({
      client_id: this.config.clientId,
      response_type: 'code',
      redirect_uri: this.config.redirectUri,
      scope: this.config.scope || '',
      code_challenge: this.currentChallenge.code_challenge,
      code_challenge_method: 'S256',
      state: this.currentState,
    });

    const authorizeUrl = new URL('/api/oauth/authorize', this.config.authUrl);
    authorizeUrl.search = params.toString();

    await shell.openExternal(authorizeUrl.toString());
    this.config.onOpenAuthorizePage?.(authorizeUrl.toString());
  }

  /**
   * Handle the OAuth callback and exchange code for tokens
   */
  async handleCallback(code: string, state: string): Promise<TokenResponse> {
    // Verify state to prevent CSRF
    if (state !== this.currentState) {
      throw new Error('Invalid state parameter - possible CSRF attack');
    }

    if (!this.currentChallenge) {
      throw new Error('No active PKCE challenge found');
    }

    // Exchange authorization code for tokens
    const tokenResponse = await this.exchangeCodeForTokens(
      code,
      this.currentChallenge.code_verifier
    );

    // Clear challenge and state
    this.currentChallenge = null;
    this.currentState = null;

    this.config.onComplete?.();

    return tokenResponse;
  }

  /**
   * Exchange authorization code for access/refresh tokens
   */
  private async exchangeCodeForTokens(
    code: string,
    codeVerifier: string
  ): Promise<TokenResponse> {
    const tokenUrl = new URL('/api/oauth/token', this.config.authUrl);

    const response = await fetch(tokenUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        client_id: this.config.clientId,
        code,
        code_verifier: codeVerifier,
        redirect_uri: this.config.redirectUri,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token exchange failed: ${error}`);
    }

    return response.json();
  }

  /**
   * Refresh an access token using a refresh token
   */
  async refreshAccessToken(refreshToken: string): Promise<TokenResponse> {
    const tokenUrl = new URL('/api/oauth/token', this.config.authUrl);

    const response = await fetch(tokenUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        grant_type: 'refresh_token',
        client_id: this.config.clientId,
        refresh_token: refreshToken,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Token refresh failed: ${error}`);
    }

    return response.json();
  }

  /**
   * Revoke tokens (sign out)
   */
  async revokeTokens(refreshToken: string): Promise<void> {
    const revokeUrl = new URL('/api/oauth/revoke', this.config.authUrl);

    await fetch(revokeUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        token: refreshToken,
        client_id: this.config.clientId,
      }),
    });
  }
}

