export const SITE_URL = import.meta.env.VITE_SITE_URL || "https://dalil-binnish.netlify.app";
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY;

export const CACHE_DURATION = 5 * 60 * 1000;

export const ONESIGNAL_APP_ID = import.meta.env.VITE_ONESIGNAL_APP_ID;
export const ONESIGNAL_API_KEY = import.meta.env.VITE_ONESIGNAL_API_KEY;

export const MOCK_CATEGORIES = [
  { id: 1, name: "الطوارئ والإسعاف" },
  { id: 2, name: "المشافي والعيادات" },
  { id: 3, name: "الصيدليات" },
  { id: 4, name: "خدمات البلدية" },
];

export const MOCK_CONTACTS = [
  { id: 1, name: " ", phone: "", category_id: 1 },
  { id: 2, name: "", phone: "", category_id: 1 },
  { id: 3, name: "  ", phone: "", category_id: 2 },
  { id: 4, name: " ", phone: "", category_id: 2 },
  { id: 5, name: " =", phone: "", category_id: 3 },
  { id: 6, name: " ", phone: "", category_id: 4 },
];

export const MOCK_TICKER = "تأكد من إتصالك بالإنترن";

export const DEFAULT_PERMS = {
  contacts: true,
  news: true,
  obituary: true,
  ads: true,
  lost: true,
  links: true,
  transport: true,
  mosques: true,
  electricity: true,
  water: true,
  events: true,
  gallery: true,
  poll: true,
  ticker: false,
  realestate: true,
  pharmacy: true,
};

export const SECTIONS = Object.keys(DEFAULT_PERMS);
