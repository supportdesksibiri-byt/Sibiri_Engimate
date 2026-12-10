import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Logo } from "@/components/brand/Logo";
import { buttonStyles } from "@/components/ui";

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <main className="grid min-h-screen place-items-center bg-hero p-6 text-center">
      <div className="flex flex-col items-center gap-4">
        <Logo />
        <div className="font-display text-[88px] leading-none font-extrabold text-amb">404</div>
        <p className="text-lg text-mute">{t("common.notFound")}</p>
        <Link to="/" className={buttonStyles("primary")}>
          {t("common.home")}
        </Link>
      </div>
    </main>
  );
}
