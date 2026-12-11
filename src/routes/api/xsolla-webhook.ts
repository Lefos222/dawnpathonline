import { createFileRoute } from '@tanstack/react-router';

/**
 * Public Xsolla webhook: Xsolla calls it directly, so it carries no user
 * session and authenticates the caller with the signed raw body instead.
 */
export const Route = createFileRoute('/api/xsolla-webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleXsollaWebhook } = await import('@/lib/xsolla-webhook.server');
        return handleXsollaWebhook(request);
      },
    },
  },
});
