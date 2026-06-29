import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { User } from '../models/user.model.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  cookieOptions,
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  ACCESS_COOKIE_MAX_AGE,
  REFRESH_COOKIE_MAX_AGE,
} from '../utils/tokens.js';

/** Issue fresh access + refresh cookies for an authenticated user. */
function issueSession(res, user) {
  const accessToken = signAccessToken({ sub: user.id });
  const refreshToken = signRefreshToken({ sub: user.id, ver: user.tokenVersion });

  res.cookie(ACCESS_COOKIE, accessToken, cookieOptions(ACCESS_COOKIE_MAX_AGE));
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions(REFRESH_COOKIE_MAX_AGE));
}

function clearSession(res) {
  const opts = { ...cookieOptions(0) };
  delete opts.maxAge;
  res.clearCookie(ACCESS_COOKIE, opts);
  res.clearCookie(REFRESH_COOKIE, opts);
}

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, currency } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw ApiError.conflict('An account with that email already exists');
  }

  const user = await User.create({ name, email, password, currency });
  issueSession(res, user);

  res.status(201).json({ success: true, data: { user: user.toJSON() } });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Password is `select: false`, so opt it back in for the comparison.
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    // Identical message for both cases to avoid user enumeration.
    throw ApiError.unauthorized('Invalid email or password');
  }

  issueSession(res, user);
  res.json({ success: true, data: { user: user.toJSON() } });
});

// POST /api/auth/refresh
export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) throw ApiError.unauthorized('No refresh token provided');

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw ApiError.unauthorized('Invalid refresh token');
  }

  const user = await User.findById(payload.sub);
  // tokenVersion mismatch means the token was revoked (logout / password change).
  if (!user || user.tokenVersion !== payload.ver) {
    throw ApiError.unauthorized('Refresh token has been revoked');
  }

  issueSession(res, user);
  res.json({ success: true, data: { user: user.toJSON() } });
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  // Bumping tokenVersion invalidates every outstanding refresh token.
  if (req.user) {
    req.user.tokenVersion += 1;
    await req.user.save();
  }
  clearSession(res);
  res.json({ success: true, message: 'Logged out' });
});

// GET /api/auth/me
export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user.toJSON() } });
});
