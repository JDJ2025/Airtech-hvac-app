"use strict";

(function () {
  const config = window.AIRTECH_CONFIG;

  if (!config || !window.supabase) {
    throw new Error("Supabase configuration or library missing.");
  }

  window.airtechSupabase = window.supabase.createClient(
    config.supabaseUrl,
    config.supabasePublishableKey,
    {
      auth: {
        persistSession: true,
        storage: window.sessionStorage,
        storageKey: "airtech-supabase-auth",
        autoRefreshToken: true,
        detectSessionInUrl: false
      }
    }
  );
})();
