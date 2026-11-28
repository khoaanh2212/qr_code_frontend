import type { Locale } from "./config";

/**
 * Texts of the global 404 page. Kept apart from the message catalogs: that page has no route
 * (and so no locale on the server) and picks the language from the URL in the browser, so it
 * ships all of these, and only these.
 */
export interface NotFoundMessages {
  /** The document title. */
  title: string;
  heading: string;
  lead: string;
  create: string;
  codes: string;
  /** The illustration's text alternative. */
  art: string;
  home: string;
  login: string;
  signup: string;
  report: string;
}

export const NOT_FOUND_MESSAGES: Record<Locale, NotFoundMessages> = {
  en: {
    title: "Page not found",
    heading: "Hmm, nothing is filed under this address",
    lead: "The link may be mistyped. Need a QR code instead? Make one free, no account needed.",
    create: "Get started",
    codes: "Go to my codes",
    art: "An open file drawer marked 404",
    home: "ProofQR home",
    login: "Log in",
    signup: "Sign up",
    report: "Report a ProofQR link",
  },
  vi: {
    title: "Không tìm thấy trang",
    heading: "Hmm, địa chỉ này không có gì cả",
    lead: "Đường dẫn có thể bị gõ sai. Bạn cần tạo mã QR? Tạo miễn phí, không cần tài khoản.",
    create: "Bắt đầu",
    codes: "Đến mã QR của tôi",
    art: "Ngăn tủ hồ sơ mở ra, đánh dấu 404",
    home: "Trang chủ ProofQR",
    login: "Đăng nhập",
    signup: "Đăng ký",
    report: "Báo cáo liên kết ProofQR",
  },
  es: {
    title: "Página no encontrada",
    heading: "Mmm, no hay nada archivado en esta dirección",
    lead: "Puede que el enlace esté mal escrito. ¿Necesitas un código QR? Créalo gratis, sin cuenta.",
    create: "Empezar",
    codes: "Ir a mis códigos",
    art: "Un cajón de archivo abierto, marcado 404",
    home: "Inicio de ProofQR",
    login: "Iniciar sesión",
    signup: "Registrarse",
    report: "Denunciar un enlace de ProofQR",
  },
  de: {
    title: "Seite nicht gefunden",
    heading: "Hm, unter dieser Adresse ist nichts abgelegt",
    lead: "Vielleicht ist der Link vertippt. Brauchst du stattdessen einen QR-Code? Erstell ihn kostenlos, ohne Konto.",
    create: "Loslegen",
    codes: "Zu meinen Codes",
    art: "Eine offene Aktenschublade mit der Markierung 404",
    home: "ProofQR-Startseite",
    login: "Anmelden",
    signup: "Registrieren",
    report: "ProofQR-Link melden",
  },
  fr: {
    title: "Page introuvable",
    heading: "Hum, rien n’est classé à cette adresse",
    lead: "Le lien est peut-être mal saisi. Besoin d’un QR code ? Créez-le gratuitement, sans compte.",
    create: "Commencer",
    codes: "Aller à mes codes",
    art: "Un tiroir de classement ouvert, marqué 404",
    home: "Accueil ProofQR",
    login: "Se connecter",
    signup: "S’inscrire",
    report: "Signaler un lien ProofQR",
  },
  pt: {
    title: "Página não encontrada",
    heading: "Hmm, não há nada arquivado neste endereço",
    lead: "O link pode estar digitado errado. Precisa de um QR Code? Crie um grátis, sem conta.",
    create: "Começar",
    codes: "Ir para meus códigos",
    art: "Uma gaveta de arquivo aberta, marcada 404",
    home: "Início do ProofQR",
    login: "Entrar",
    signup: "Cadastrar-se",
    report: "Denunciar um link do ProofQR",
  },
};
