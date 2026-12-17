
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Nepovolená metoda." });
  }

  const { employee, start, end } = req.body || {};

  if (!employee || !start || !end) {
    return res.status(400).json({ error: "Chybí údaje služby." });
  }

  const webhook = process.env.DISCORD_WEBHOOK;

  if (!webhook) {
    return res.status(500).json({ error: "Webhook není nastaven." });
  }

  try {
    const discord = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content:
          "🔴 UKONČENÍ SLUŽBY\n" +
          "👤 Zaměstnanec: " + employee + "\n" +
          "🟢 Začátek: " + start + "\n" +
          "🔴 Konec: " + end
      })
    });

    if (!discord.ok) {
      return res.status(502).json({ error: "Discord odmítl zprávu." });
    }

    return res.status(200).json({ success: true });

  } catch (error) {
    return res.status(500).json({ error: "Chyba odesílání." });
  }
}
