import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import bn from "./bn.json";
import en from "./en.json";
import hi from "./hi.json";

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, bn: { translation: bn }, hi: { translation: hi } },
  lng: localStorage.getItem("em_lang") ?? "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export default i18n;
