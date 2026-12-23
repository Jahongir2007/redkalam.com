export const requirePermission = (permission) => (req, res, next) =>
  req.admin.permissions.includes(permission)
    ? next()
    : res.status(403).json({ message: "You don't have permission for this action", data: { success: false } });