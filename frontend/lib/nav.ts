import type { LucideIcon } from "lucide-react";
import {
  Building2,
  FileSignature,
  FileWarning,
  FolderLock,
  LayoutGrid,
  MessageCircle,
  Scale,
  ShieldCheck,
  Siren,
  UserRound,
  Wallet,
} from "lucide-react";

export type NavItem = {
  href: string;
  bn: string;
  en: string;
  descBn: string;
  descEn: string;
  icon: LucideIcon;
  grad: string;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/hub", bn: "হোম", en: "Home", descBn: "সব সেবা", descEn: "All services", icon: LayoutGrid, grad: "from-emerald-500 to-teal-600" },
  { href: "/chat", bn: "AI চ্যাট", en: "AI chat", descBn: "বাংলায় প্রশ্ন করুন", descEn: "Ask in Bangla", icon: MessageCircle, grad: "from-emerald-500 to-teal-600" },
  { href: "/laws", bn: "আইন ও নিয়ম", en: "Laws", descBn: "BMET · OEP ধারা", descEn: "BMET · OEP sections", icon: Scale, grad: "from-teal-500 to-cyan-600" },
  { href: "/complaint", bn: "অভিযোগ", en: "Complaints", descBn: "টেমপ্লেট + এনজিও", descEn: "Templates + NGO", icon: FileWarning, grad: "from-sky-500 to-blue-600" },
  { href: "/check", bn: "এজেন্সি ও খরচ যাচাই", en: "Agency & fee check", descBn: "RL নম্বর · সরকারি খরচ", descEn: "RL licence · govt cost cap", icon: ShieldCheck, grad: "from-indigo-500 to-blue-700" },
  { href: "/evidence", bn: "প্রমাণ ভল্ট", en: "Evidence", descBn: "এনক্রিপ্টেড ফাইল", descEn: "Encrypted files", icon: FolderLock, grad: "from-violet-500 to-purple-600" },
  { href: "/contract", bn: "চুক্তি যাচাই", en: "Contract", descBn: "আপলোড ও স্ক্রিন", descEn: "Upload & screen", icon: FileSignature, grad: "from-slate-500 to-slate-700" },
  { href: "/wage", bn: "মজুরি হিসাব", en: "Wages", descBn: "বকেয়া ট্র্যাক", descEn: "Track unpaid pay", icon: Wallet, grad: "from-amber-500 to-orange-600" },
  { href: "/emergency", bn: "জরুরি", en: "Emergency", descBn: "৯৯৯ · ১৬১৩৫", descEn: "999 · 16135", icon: Siren, grad: "from-red-500 to-rose-600" },
  { href: "/account", bn: "অ্যাকাউন্ট", en: "Account", descBn: "UID ও টেলিগ্রাম", descEn: "UID & Telegram", icon: UserRound, grad: "from-emerald-700 to-emerald-900" },
  { href: "/ngo", bn: "এনজিও পোর্টাল", en: "NGO portal", descBn: "কেস ড্যাশবোর্ড", descEn: "Case dashboard", icon: Building2, grad: "from-slate-700 to-slate-900" },
];

export const MOBILE_NAV = ["/hub", "/chat", "/complaint", "/emergency", "/account"];
