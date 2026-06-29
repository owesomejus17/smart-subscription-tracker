import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ACCESS_COOKIE, verifyAccessToken } from '../utils/tokens.js';
import { User } from '../models/user.model.js';

/**
 * Protects routes by validating the access-token cookie. On success the
 * authenticated user document is attached to `req.user` for downstream
 * handlers. Any malformed/expired/missing token results in a 401.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[ACCESS_COOKIE];
  if (!token) {
    throw ApiError.unauthorized('Authentication required');
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw ApiError.unauthorized('Session expired or invalid');
  }

  // Confirm the user still exists (handles deleted accounts mid-session).
  const user = await User.findById(payload.sub);
  if (!user) {
    throw ApiError.unauthorized('User no longer exists');
  }

  req.user = user;
  next();
});
