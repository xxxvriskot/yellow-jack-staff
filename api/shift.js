
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const webhooks = JSON.parse(
      process.env.DISCORD_WEBHOOKS_JSON || "{}"
    );

    const { employee, start, end } = req.body || {};

    if (
      typeof employee !== "string" ||
      typeof start !== "string" ||
      typeof end !== "string"
    ) {
      return res.status(400).json({ error: "Neplatná data." });
    }

    const startDate = new Date(start);
    const endDate = new Date(end);

    if (
      !Number.isFinite(startDate.getTime()) ||
      !Number.isFinite(endDate.getTime()) ||
      endDate <= startDate
    ) {
      return res.status(400).json({ error: "Neplatný čas služby." });
    }

    const entry = Object.entries(webhooks).find(
      ([key]) => key.trim().toLowerCase() === employee.trim().toLowerCase()
    );

    if (!entry) {
      return res.status(404).json({
        error: "Zaměstnanec nemá nastavený Discord kanál."
      });
    }

    const webhook = entry[1];
    const url = new URL(webhook);

    if (
      url.protocol !== "https:" ||
      url.hostname !== "discord.com" ||
      !url.pathname.startsWith("/api/webhooks/")
    ) {
      return res.status(400).json({ error: "Neplatný webhook." });
    }

    const totalMinutes = Math.floor(
      (endDate.getTime() - startDate.getTime()) / 60000
    );

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "YELLOW JACK",
        embeds: [{
          title: "⏱️ Ukončení pracovní služby",
          color: 16766720,
          fields: [
            { name: "Zaměstnanec", value: employee.slice(0, 100) },
            { name: "Začátek", value: startDate.toLocaleString("cs-CZ", { timeZone: "Europe/Prague" }) },
            { name: "Konec", value: endDate.toLocaleString("cs-CZ", { timeZone: "Europe/Prague" }) },
            { name: "Celková doba", value: `${hours} hodin ${minutes} minut` }
          ]
        }],
        allowed_mentions: { parse: [] }
      })
    });

    if (!response.ok) {
      return res.status(502).json({
        error: "Discord zprávu nepřijal."
      });
    }

    return res.status(200).json({ success: true });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Chyba serveru." });
  }
}
