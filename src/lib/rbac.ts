export type AdminRole = "super_admin" | "manager" | "support_admin";

export type AdminPermission =
  | "dashboard"
  | "analytics"
  | "projects"
  | "products"
  | "orders"
  | "services"
  | "inquiries"
  | "coupons"
  | "customers"
  | "chat"
  | "youtube"
  | "content"
  | "team"
  | "settings"
  | "security";

export const ADMIN_ROLES: AdminRole[] = ["super_admin", "manager", "support_admin"];

export const ROLE_META: Record<
  AdminRole,
  { label: string; description: string; badge: string }
> = {
  super_admin: {
    label: "Super Admin",
    description:
      "Full platform access: catalog, commerce, content, settings, admin team & security.",
    badge: "border-violet-500/40 bg-violet-600/20 text-violet-200",
  },
  manager: {
    label: "Manager",
    description:
      "Manage content, products, orders, coupons, services and inquiries. No settings or team access.",
    badge: "border-blue-500/40 bg-blue-600/20 text-blue-200",
  },
  support_admin: {
    label: "Support Admin",
    description:
      "Manage customers, inquiries and support conversations. Read-only dashboard access.",
    badge: "border-emerald-500/40 bg-emerald-600/20 text-emerald-200",
  },
};

const MANAGER_PERMISSIONS: AdminPermission[] = [
  "dashboard",
  "analytics",
  "projects",
  "products",
  "orders",
  "services",
  "inquiries",
  "coupons",
  "customers",
  "chat",
  "youtube",
  "content",
  "security",
];

const SUPPORT_PERMISSIONS: AdminPermission[] = [
  "dashboard",
  "inquiries",
  "customers",
  "chat",
  "security",
];

const SUPER_PERMISSIONS: AdminPermission[] = [
  ...MANAGER_PERMISSIONS,
  "team",
  "settings",
];

export function normalizeAdminRole(role?: string | null): AdminRole {
  if (role === "super_admin") return "super_admin";
  if (role === "support_admin") return "support_admin";
  if (role === "manager") return "manager";
  // Legacy / unknown admin role defaults to the least-privileged role that can
  // still operate content management, never super admin.
  return "manager";
}

export function permissionsForRole(role?: string | null): AdminPermission[] {
  const normalized = normalizeAdminRole(role);
  if (normalized === "super_admin") return SUPER_PERMISSIONS;
  if (normalized === "support_admin") return SUPPORT_PERMISSIONS;
  return MANAGER_PERMISSIONS;
}

export function hasPermission(
  role: string | null | undefined,
  permission: AdminPermission
): boolean {
  if (!role) return false;
  return permissionsForRole(role).includes(permission);
}
