/* GVC Vault install helper (Dec 10 2026): lets Chrome offer "Install" for the web version.
   It caches nothing - every request goes straight to the network as before, so the app is never stuck on an old copy. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
