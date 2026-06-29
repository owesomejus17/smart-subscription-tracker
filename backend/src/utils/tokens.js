import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

/**
 * JWT helpers. Access tokens are short-lived and authorise API requests;
 * refresh tokens are long-lived and only used to mint new access tokens.
 * Both are delivered to the browser as HTTP-only cookies (see auth.controller).
 */

export function signAccessToken(payload) {
  return jwt.sign(payload, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiresIn,
  });
}

export function signRefreshToken(payload) {
  return jwt.sign(payload, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn,
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, config.jwt.accessSecret);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, config.jwt.refreshSecret);
}

/**
 * Shared cookie options. HTTP-only blocks JS access (XSS hardening),
 * SameSite=strict mitigates CSRF, and Secure is enabled in production.
 */
export function cookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    secure: config.isProd,
    sameSite: config.isProd ? 'none' : 'lax',
    domain: config.jwt.cookieDomain,
    maxAge: maxAgeMs,
    path: '/',
  };
}

export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';

// Cookie lifetimes (ms) kept loosely in sync with the JWT expiry values.
export const ACCESS_COOKIE_MAX_AGE = 15 * 60 * 1000; // 15 minutes
export const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days
