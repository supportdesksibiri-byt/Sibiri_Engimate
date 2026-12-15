import StudentProfileSettings from "@/portals/student/StudentProfileSettings";
import { AccountForm } from "./AccountForm";
import { PasswordForm } from "./PasswordForm";
import { PhotoCard } from "./PhotoCard";

export default function SettingsPage() {
  return (
    <div className="animate-rise">
      <AccountForm />
      <StudentProfileSettings />
      <div className="mt-6">
        <PhotoCard />
      </div>
      <PasswordForm />
    </div>
  );
}
