const TOKEN_KEY = 'fyers_access_token';
const TOKEN_EXPIRY_KEY = 'fyers_token_expiry';
const CLIENT_ID_KEY = 'fyers_client_id';

/**
 * Generate the Fyers OAuth2 authorization URL.
 */
export function generateAuthUrl(clientId: string, redirectUri: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    state: 'fyers-auth-' + Date.now(),
  });
  return `https://api-t1.fyers.in/api/v3/generate-authcode?${params.toString()}`;
}

/**
 * Exchange authorization code for access token.
 */
export async function exchangeToken(
  authCode: string,
  clientId: string,
  secret: string
): Promise<string> {
  const response = await fetch('/fyers-api/api/v3/validate-authcode', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      appIdHash: await generateAppIdHash(clientId, secret),
      code: authCode,
    }),
  });

  if (!response.ok) {
    throw new Error(`Token exchange failed: ${response.status}`);
  }

  const data = await response.json();
  if (data.s !== 'ok' || !data.access_token) {
    throw new Error(data.message || 'Token exchange failed');
  }

  setStoredToken(data.access_token);
  setStoredClientId(clientId);
  return data.access_token;
}

/**
 * Generate SHA-256 hash of appId:secretKey as required by Fyers API.
 */
async function generateAppIdHash(clientId: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${clientId}:${secret}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Get access token from localStorage.
 */
export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Store access token in localStorage with 24h expiry.
 */
export function setStoredToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(TOKEN_EXPIRY_KEY, String(Date.now() + 24 * 60 * 60 * 1000));
}

/**
 * Get stored client ID.
 */
export function getStoredClientId(): string | null {
  return localStorage.getItem(CLIENT_ID_KEY);
}

/**
 * Store client ID.
 */
export function setStoredClientId(clientId: string): void {
  localStorage.setItem(CLIENT_ID_KEY, clientId);
}

/**
 * Check if the stored token is still valid (not expired).
 */
export function isTokenValid(): boolean {
  const token = getStoredToken();
  const expiry = localStorage.getItem(TOKEN_EXPIRY_KEY);
  if (!token || !expiry) return false;
  return Date.now() < parseInt(expiry, 10);
}

/**
 * Clear all auth data from localStorage.
 */
export function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_EXPIRY_KEY);
  localStorage.removeItem(CLIENT_ID_KEY);
}

/**
 * Extract auth code from URL callback params.
 */
export function extractAuthCodeFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  return params.get('auth_code') || params.get('code');
}
