import crypto from "node:crypto";

function sha256(value: string): string {
  return crypto
    .createHash("sha256")
    .update(value.trim().toLowerCase())
    .digest("hex");
}

export async function sendMetaCapiEvent(input: {
  eventName: "InitiateCheckout" | "Purchase";
  eventId: string;
  email?: string;
  phone?: string;
  value?: number;
  currency?: string;
  eventSourceUrl?: string;
  clientIp?: string;
  userAgent?: string;
  customData?: Record<string, string | number | boolean>;
}): Promise<void> {
  const pixelId = (
    process.env.META_PIXEL_ID ||
    process.env.NEXT_PUBLIC_META_PIXEL_ID ||
    ""
  ).trim();
  const accessToken = (process.env.META_CAPI_ACCESS_TOKEN || "").trim();

  if (!pixelId || !accessToken) {
    return;
  }

  const userData: Record<string, string[]> = {};
  if (input.email) userData.em = [sha256(input.email)];
  if (input.phone) userData.ph = [sha256(input.phone)];

  try {
    await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: [
            {
              event_name: input.eventName,
              event_time: Math.floor(Date.now() / 1000),
              event_id: input.eventId,
              action_source: "website",
              event_source_url: input.eventSourceUrl,
              user_data: {
                ...userData,
                client_ip_address: input.clientIp,
                client_user_agent: input.userAgent,
              },
              custom_data: {
                currency: input.currency || "IDR",
                value: input.value,
                ...input.customData,
              },
            },
          ],
        }),
      }
    );
  } catch {
    // Non-blocking telemetry
  }
}
