export interface EmailConfigStatus {
  isConfigured: boolean;
  provider: "resend" | "unconfigured";
  fromEmail: string;
}

export function getEmailConfigStatus(): EmailConfigStatus {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.EMAIL_FROM?.trim() || "Brixon7 <orders@brixon7.com>";
  return {
    isConfigured: Boolean(apiKey),
    provider: apiKey ? "resend" : "unconfigured",
    fromEmail,
  };
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: boolean; provider: string; note?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "Brixon7 <orders@brixon7.com>";

  if (!apiKey) {
    return {
      sent: false,
      provider: "unconfigured",
      note: "RESEND_API_KEY is not configured; email recorded for setup activation.",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
    });

    if (!res.ok) {
      return {
        sent: false,
        provider: "resend",
        note: `Email provider returned HTTP ${res.status}`,
      };
    }

    return { sent: true, provider: "resend" };
  } catch (err) {
    return {
      sent: false,
      provider: "resend",
      note: err instanceof Error ? err.message : "Email dispatch failed",
    };
  }
}
