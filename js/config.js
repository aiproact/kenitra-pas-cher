/* ===================== KENITRA PAS CHER – configuration ===================== */
window.KPC = {
  name: "Kenitra pas cher",
  slogan: "Les bons plans de Kenitra, en un clic",
  siteUrl: "",            // adresse publique du site, ex. "https://compte.github.io/kenitra-pas-cher/"
  adminWhatsapp: "",      // WhatsApp de l'admin, ex. "2126XXXXXXXX" (sinon : réglage numero_admin du Sheet)
  submitUrl: "",          // adresse du script Google Apps Script (voir ADMIN.md) : active le bouton « Je veux vendre »
  maxPhotos: 10,
  seedUrl: "data/seed.json",
  // Liens CSV des onglets du Google Sheet PUBLIC (Fichier > Partager > Publier sur le web). Vide = données de data/seed.json
  sheets: { articles: "https://docs.google.com/spreadsheets/d/e/2PACX-1vR7pv4lXbuHy3N3B1dGjlybf-3lPsvb8-9lmj8UbSYMR_0YJB4O2Ktr3cT6sanNtw/pub?output=csv", vendeurs: "https://docs.google.com/spreadsheets/d/e/2PACX-1vR7pv4lXbuHy3N3B1dGjlybf-3lPsvb8-9lmj8UbSYMR_0YJB4O2Ktr3cT6sanNtw/pub?output=csv", categories: "https://docs.google.com/spreadsheets/d/e/2PACX-1vR7pv4lXbuHy3N3B1dGjlybf-3lPsvb8-9lmj8UbSYMR_0YJB4O2Ktr3cT6sanNtw/pub?output=csv", bannieres: "https://docs.google.com/spreadsheets/d/e/2PACX-1vR7pv4lXbuHy3N3B1dGjlybf-3lPsvb8-9lmj8UbSYMR_0YJB4O2Ktr3cT6sanNtw/pub?output=csv", promos: "https://docs.google.com/spreadsheets/d/e/2PACX-1vR7pv4lXbuHy3N3B1dGjlybf-3lPsvb8-9lmj8UbSYMR_0YJB4O2Ktr3cT6sanNtw/pub?output=csv", annonces: "https://docs.google.com/spreadsheets/d/e/2PACX-1vR7pv4lXbuHy3N3B1dGjlybf-3lPsvb8-9lmj8UbSYMR_0YJB4O2Ktr3cT6sanNtw/pub?output=csv", reglages: "https://docs.google.com/spreadsheets/d/e/2PACX-1vR7pv4lXbuHy3N3B1dGjlybf-3lPsvb8-9lmj8UbSYMR_0YJB4O2Ktr3cT6sanNtw/pub?output=csv" },
  push: { onesignalAppId: "7afeeee8-130e-43e2-b37e-a06208131a4d" }   // App ID OneSignal (voir NOTIFICATIONS.md)
};
