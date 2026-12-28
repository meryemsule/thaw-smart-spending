// Opt in via a project DSN. Never collect form fields, breadcrumbs or request bodies.
export function startMonitoring() {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (!dsn) return;
  const Sentry =
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- avoid loading native SDK without a DSN
    require("@sentry/react-native") as typeof import("@sentry/react-native");
  Sentry.init({
    dsn,
    sendDefaultPii: false,
    attachScreenshot: false,
    attachViewHierarchy: false,
    tracesSampleRate: 0,
    maxBreadcrumbs: 0,
    beforeSend(event) {
      delete event.user;
      delete event.request;
      delete event.extra;
      delete event.breadcrumbs;
      delete event.contexts;
      if (event.message) event.message = "THAW runtime error";
      for (const ex of event.exception?.values ?? [])
        ex.value = "THAW exception";
      return event;
    },
  });
}
