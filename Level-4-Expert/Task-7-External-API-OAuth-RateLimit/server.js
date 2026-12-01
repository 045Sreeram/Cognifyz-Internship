const path = require('node:path');
const express = require('express');
const { createRateLimiter } = require('./rateLimiter');
const { createOAuthService } = require('./oauth');
const { ValidationError, notFoundHandler, errorHandler } = require('./errors');

function createApp(options = {}) {
  const app = express();
  const oauth = createOAuthService();
  const rateLimiter = createRateLimiter({
    windowMs: options.windowMs || 60_000,
    maxRequests: options.maxRequests || 30
  });

  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));

  // Apply rate limiting across all /api routes
  app.use('/api', rateLimiter);

  // --- OAuth 2.0 + PKCE Endpoints ---
  app.get('/oauth/authorize', (req, res, next) => {
    try {
      const { client_id, redirect_uri, scope, code_challenge, state } = req.query;
      const code = oauth.issueAuthCode({
        clientId: client_id,
        redirectUri: redirect_uri,
        scope,
        codeChallenge: code_challenge
      });
      res.json({ code, state: state || null });
    } catch (err) {
      next(err);
    }
  });

  app.post('/oauth/token', (req, res, next) => {
    try {
      const { code, client_id, code_verifier } = req.body;
      const tokenPayload = oauth.exchangeCodeForToken({
        code,
        clientId: client_id,
        codeVerifier: code_verifier
      });
      res.json(tokenPayload);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/oauth/profile', oauth.authenticateBearer, (req, res) => {
    res.json({
      authenticated: true,
      scope: req.oauthScope,
      user: req.oauthUser
    });
  });

  // --- External API 1: Open-Meteo Live Weather with Offline Fallback ---
  const FALLBACK_CITIES = {
    bengaluru: { name: 'Bengaluru', country: 'India', lat: 12.97, lon: 77.59, tempC: 24.8, windKmh: 11.4 },
    london: { name: 'London', country: 'United Kingdom', lat: 51.51, lon: -0.13, tempC: 12.1, windKmh: 16.2 },
    tokyo: { name: 'Tokyo', country: 'Japan', lat: 35.68, lon: 139.69, tempC: 17.5, windKmh: 9.8 }
  };

  app.get('/api/external/weather', async (req, res, next) => {
    const city = String(req.query.city || 'Bengaluru').trim();
    if (city.length < 2) {
      return next(new ValidationError('Query parameter "city" must be at least 2 characters.'));
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    try {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`,
        { signal: controller.signal }
      );
      if (!geoRes.ok) throw new Error(`Geocoding HTTP ${geoRes.status}`);
      const geoData = await geoRes.json();
      if (!geoData.results || geoData.results.length === 0) {
        return next(new ValidationError(`City "${city}" not found.`));
      }

      const loc = geoData.results[0];
      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,wind_speed_10m`,
        { signal: controller.signal }
      );
      if (!weatherRes.ok) throw new Error(`Weather HTTP ${weatherRes.status}`);
      const weatherData = await weatherRes.json();

      return res.json({
        source: 'live:open-meteo',
        city: loc.name,
        country: loc.country,
        temperatureC: weatherData.current?.temperature_2m,
        windSpeedKmh: weatherData.current?.wind_speed_10m,
        fetchedAt: new Date().toISOString()
      });
    } catch (err) {
      const fallback = FALLBACK_CITIES[city.toLowerCase()] || {
        name: city,
        country: 'Cached/Offline Demo',
        tempC: 22.5,
        windKmh: 10.0
      };
      return res.json({
        source: 'fallback:offline-resilient',
        note: `Live API unavailable (${err.message}); returning deterministic fallback data.`,
        city: fallback.name,
        country: fallback.country,
        temperatureC: fallback.tempC,
        windSpeedKmh: fallback.windKmh,
        fetchedAt: new Date().toISOString()
      });
    } finally {
      clearTimeout(timer);
    }
  });

  // --- External API 2: GitHub Public Profile with Offline Fallback ---
  app.get('/api/external/github/:username', async (req, res, next) => {
    const username = String(req.params.username || '').trim();
    if (!/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
      return next(new ValidationError('Invalid GitHub username format.'));
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    try {
      const ghRes = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers: { 'User-Agent': 'Cognifyz-Task7-Client' },
        signal: controller.signal
      });
      if (!ghRes.ok) throw new Error(`GitHub HTTP ${ghRes.status}`);
      const profile = await ghRes.json();

      return res.json({
        source: 'live:github-rest-api',
        login: profile.login,
        name: profile.name || profile.login,
        publicRepos: profile.public_repos,
        followers: profile.followers,
        htmlUrl: profile.html_url
      });
    } catch (err) {
      return res.json({
        source: 'fallback:offline-resilient',
        note: `GitHub API unavailable (${err.message}); returning fallback snapshot.`,
        login: username,
        name: username,
        publicRepos: 12,
        followers: 48,
        htmlUrl: `https://github.com/${username}`
      });
    } finally {
      clearTimeout(timer);
    }
  });

  // Route to intentionally test centralized error handler
  app.get('/api/debug/error', (_req, _res, next) => {
    next(new ValidationError('Simulated validation failure from centralized error handler.'));
  });

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 3007;
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Task 7 External API + OAuth + Rate Limiter running at http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
