import { PortalWelcome } from "@/portals/PortalWelcome";

export default function CollegeAdminDashboard() {
  return (
    <PortalWelcome
      portal="College admin portal"
      planned={["Licence seats", "Placement drives", "College analytics"]}
    />
  );
}
