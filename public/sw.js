// Shows notifications while the site is closed. Nothing else: pages are not kept here.
addEventListener("install", () => skipWaiting());
addEventListener("activate", (event) => event.waitUntil(clients.claim()));

addEventListener("push", (event) => {
  const message = event.data.json();
  event.waitUntil(
    registration.showNotification(message.title, {
      body: message.body,
      lang: message.lang,
      // A correction replaces the first message, and is announced again.
      tag: message.tag,
      renotify: true,
      icon: "/icon-192.png",
      badge: "/badge.png",
      data: message.path,
    }),
  );
});

addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data, location.origin).href;
  event.waitUntil(
    (async () => {
      const [open] = await clients.matchAll({ type: "window" });
      if (!open) return clients.openWindow(url);
      await open.focus();
      await open.navigate(url).catch(() => clients.openWindow(url));
    })(),
  );
});
