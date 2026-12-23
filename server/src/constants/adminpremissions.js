export const ROLE_PERMISSIONS = {
  super_admin: ["tests:edit", "people:manage", "admins:toggle"],
  admin: ["tests:edit", "people:manage"],
  content_manager: ["tests:edit"],
  reviewer: [],
};