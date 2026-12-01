const crypto = require('node:crypto');
const { UnauthorizedError, ValidationError } = require('./errors');

/**
 * Self-contained OAuth 2.0 Authorization Code + PKCE (S256) provider
 * for local demonstration and automated testing without third-party secrets.
 */
function createOAuthService() {
  const authCodes = new Map();
  const accessTokens = new Map();

  function verifyPkceS256(codeVerifier, expectedChallenge) {
    const computed = crypto
      .createHash('sha256')
      .update(String(codeVerifier))
      .digest('base64url');
    return computed === expectedChallenge;
  }

  function issueAuthCode({ clientId, redirectUri, scope, codeChallenge, user }) {
    if (!clientId || !codeChallenge) {
      throw new ValidationError('client_id and code_challenge are required for OAuth PKCE.');
    }
    const code = crypto.randomBytes(16).toString('hex');
    authCodes.set(code, {
      clientId,
      redirectUri,
      scope: scope || 'read:profile read:external',
      codeChallenge,
      user: user || {
        id: 'oauth-user-101',
        name: 'Cognifyz Intern',
        email: 'intern@cognifyz-oauth.local',
        provider: 'Cognifyz OAuth 2.0 PKCE'
      },
      expiresAt: Date.now() + 5 * 60_000
    });
    return code;
  }

  function exchangeCodeForToken({ code, clientId, codeVerifier }) {
    const entry = authCodes.get(code);
    if (!entry || entry.expiresAt < Date.now()) {
      throw new UnauthorizedError('Authorization code is invalid or expired.');
    }
    if (entry.clientId !== clientId) {
      throw new UnauthorizedError('client_id mismatch.');
    }
    if (!verifyPkceS256(codeVerifier, entry.codeChallenge)) {
      throw new UnauthorizedError('PKCE code_verifier verification failed.');
    }

    authCodes.delete(code);

    const accessToken = crypto.randomBytes(24).toString('hex');
    const tokenRecord = {
      accessToken,
      tokenType: 'Bearer',
      scope: entry.scope,
      user: entry.user,
      expiresAt: Date.now() + 3600_000
    };
    accessTokens.set(accessToken, tokenRecord);
    return {
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: 3600,
      scope: entry.scope,
      user: entry.user
    };
  }

  function authenticateBearer(req, _res, next) {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return next(new UnauthorizedError('OAuth Bearer access token required.'));
    }
    const token = header.slice(7).trim();
    const record = accessTokens.get(token);
    if (!record || record.expiresAt < Date.now()) {
      return next(new UnauthorizedError('OAuth access token is invalid or expired.'));
    }
    req.oauthUser = record.user;
    req.oauthScope = record.scope;
    return next();
  }

  return {
    issueAuthCode,
    exchangeCodeForToken,
    authenticateBearer
  };
}

module.exports = { createOAuthService };
