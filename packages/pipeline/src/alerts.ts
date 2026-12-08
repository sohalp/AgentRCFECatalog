export interface AlertPayload {
  severity: "info" | "warning" | "error";
  title: string;
  details: Record<string, unknown>;
}

/**
 * Sends optional free webhook alerts (compatible with both Slack and Discord incoming webhooks).
 * Never throws so alerting issues cannot mask or crash pipeline completion.
 */
export async function sendAlert(
  webhookUrl: string | undefined,
  payload: AlertPayload,
): Promise<void> {
  if (!webhookUrl) return;

  const prefix =
    payload.severity === "error"
      ? "[ERROR]"
      : payload.severity === "warning"
        ? "[WARN]"
        : "[INFO]";

  const summaryLines = Object.entries(payload.details).map(
    ([k, v]) => `- ${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`,
  );

  const text = `${prefix} AgentRCFECatalog — ${payload.title}\n${summaryLines.join("\n")}`;

  // Discord expects `content`, Slack expects `text` — send both cleanly or detect Discord URL
  const isDiscord = webhookUrl.includes("discord.com/api/webhooks");
  const body = isDiscord ? { content: text } : { text };

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      console.error(`Alert webhook returned HTTP ${res.status}`);
    }
  } catch (err) {
    console.error("Failed to send alert webhook:", err);
  }
}
