import {
  AppWindow,
  AtSign,
  Barcode,
  Briefcase,
  CalendarDays,
  Contact,
  FileText,
  IdCard,
  Images,
  Link,
  ListTree,
  Mail,
  MessageSquare,
  MessageSquareText,
  Music,
  Phone,
  Share2,
  Star,
  Ticket,
  Type,
  UtensilsCrossed,
  Video,
  Wifi,
  type LucideIcon,
} from "lucide-react";

/**
 * The one icon of each QR type, wherever types are listed (the generator's type row, the new
 * code's "opens" grid, the home page): static types by their API name, hosted page types by
 * theirs. No two types share an icon, since both kinds can sit in one grid.
 */
export const STATIC_TYPE_ICONS: Readonly<Record<string, LucideIcon>> = {
  url: Link,
  text: Type,
  wifi: Wifi,
  vcard: Contact,
  email: Mail,
  sms: MessageSquare,
  phone: Phone,
  social: AtSign,
  gs1: Barcode,
};

export const PAGE_TYPE_ICONS: Readonly<Record<string, LucideIcon>> = {
  pdf: FileText,
  menu: UtensilsCrossed,
  app: AppWindow,
  contact: IdCard,
  links: ListTree,
  social: Share2,
  coupon: Ticket,
  event: CalendarDays,
  images: Images,
  audio: Music,
  video: Video,
  business: Briefcase,
  feedback: MessageSquareText,
  rating: Star,
};
