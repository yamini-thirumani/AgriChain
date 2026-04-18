const requireRole = (...roles) => {
  return async (req, res, next) => {
    try {
      if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({ message: "Forbidden: insufficient role" });
      }

      return next();
    } catch (error) {
      return res.status(403).json({ message: "Forbidden: authorization failed" });
    }
  };
};

module.exports = requireRole;
