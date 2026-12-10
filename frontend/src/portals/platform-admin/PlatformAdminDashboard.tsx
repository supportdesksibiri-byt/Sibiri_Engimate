import { PortalWelcome } from "@/portals/PortalWelcome";

export default function PlatformAdminDashboard() {
  return (
    <PortalWelcome
      portal="Platform admin portal"
      planned={[
        "Universities and regulations",
        "Content packs",
        "Moderation queue",
        "Feature flags",
      ]}
    />
  );
}
