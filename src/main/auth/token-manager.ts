/**
 * Token Manager
 * 
 * Handles secure storage and retrieval of OAuth tokens using OS keychain.
 */

import * as keytar from 'keytar';

const SERVICE_NAME = 'LemonChat Capture Helper';
const REFRESH_TOKEN_KEY = 'refreshToken';
const ACCESS_TOKEN_KEY = 'accessToken';
const TOKEN_EXPIRY_KEY = 'tokenExpiry';

interface TokenData {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

/**
 * Manages secure token storage and retrieval
 */
export class TokenManager {
  private memoryCache: {
    accessToken?: string;
    expiresAt?: number;
  } = {};

  /**
   * Save tokens securely
   */
  async saveTokens(tokens: {
    access_token: string;
    refresh_token: string;
    expires_in: number;
  }): Promise<void> {
    const expiresAt = Date.now() + tokens.expires_in * 1000;

    // Save refresh token to OS keychain (persistent)
    await keytar.setPassword(SERVICE_NAME, REFRESH_TOKEN_KEY, tokens.refresh_token);

    // Save access token to keychain for recovery after restart
    await keytar.setPassword(SERVICE_NAME, ACCESS_TOKEN_KEY, tokens.access_token);
    await keytar.setPassword(SERVICE_NAME, TOKEN_EXPIRY_KEY, expiresAt.toString());

    // Cache in memory for quick access
    this.memoryCache = {
      accessToken: tokens.access_token,
      expiresAt,
    };
  }

  /**
   * Get current access token
   */
  async getAccessToken(): Promise<string | null> {
    // Check memory cache first
    if (this.memoryCache.accessToken && this.memoryCache.expiresAt) {
      // Check if token is still valid (with 5 min buffer)
      if (Date.now() < this.memoryCache.expiresAt - 5 * 60 * 1000) {
        return this.memoryCache.accessToken;
      }
    }

    // Try to load from keychain
    const accessToken = await keytar.getPassword(SERVICE_NAME, ACCESS_TOKEN_KEY);
    const expiryStr = await keytar.getPassword(SERVICE_NAME, TOKEN_EXPIRY_KEY);

    if (accessToken && expiryStr) {
      const expiresAt = parseInt(expiryStr, 10);

      // Check if still valid
      if (Date.now() < expiresAt - 5 * 60 * 1000) {
        this.memoryCache = { accessToken, expiresAt };
        return accessToken;
      }
    }

    // Token expired or not found
    return null;
  }

  /**
   * Get refresh token
   */
  async getRefreshToken(): Promise<string | null> {
    return await keytar.getPassword(SERVICE_NAME, REFRESH_TOKEN_KEY);
  }

  /**
   * Check if user is authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    const refreshToken = await this.getRefreshToken();
    return refreshToken !== null;
  }

  /**
   * Clear all tokens (sign out)
   */
  async clearTokens(): Promise<void> {
    await keytar.deletePassword(SERVICE_NAME, REFRESH_TOKEN_KEY);
    await keytar.deletePassword(SERVICE_NAME, ACCESS_TOKEN_KEY);
    await keytar.deletePassword(SERVICE_NAME, TOKEN_EXPIRY_KEY);
    this.memoryCache = {};
  }

  /**
   * Get all token data (for debugging)
   */
  async getAllTokenData(): Promise<TokenData | null> {
    const accessToken = await keytar.getPassword(SERVICE_NAME, ACCESS_TOKEN_KEY);
    const refreshToken = await keytar.getPassword(SERVICE_NAME, REFRESH_TOKEN_KEY);
    const expiryStr = await keytar.getPassword(SERVICE_NAME, TOKEN_EXPIRY_KEY);

    if (!accessToken || !refreshToken || !expiryStr) {
      return null;
    }

    return {
      accessToken,
      refreshToken,
      expiresAt: parseInt(expiryStr, 10),
    };
  }
}

