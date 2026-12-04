import * as Sentry from "@sentry/nextjs";

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;
const ENV = process.env.NEXT_PUBLIC_ENVIRONMENT || "development";

Sentry.init({
  dsn: SENTRY_DSN,
  environment: ENV,
  
  // Adjust this value in production, or use tracesSampler for greater control
  tracesSampleRate: ENV === "production" ? 0.1 : 1.0,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,
  
  beforeSend(event) {
    if (event.request && event.request.headers) {
      const headers = event.request.headers;
      ['authorization', 'cookie', 'x-api-key'].forEach(key => {
        if (headers[key]) {
          headers[key] = '[Filtered]';
        }
      });
    }
    return event;
  },
});
