"use client";

import * as Sentry from "@sentry/nextjs";
import Error from "next/error";
import { useEffect } from "react";

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  useEffect(() => {
    Sentry.captureException(error, {
      tags: {
        error_category: "frontend_error",
      },
    });
  }, [error]);

  return (
    <html>
      <body>
        <Error statusCode={500} title="A critical error occurred" />
      </body>
    </html>
  );
}
