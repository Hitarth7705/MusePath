import { auth, admin } from "./auth.js";

// ========================================
// Combined Admin Authentication
// ========================================

export const adminAuth = (req, res, next) => {
  return auth(req, res, () => {
    admin(req, res, next);
  });
};

export default adminAuth;