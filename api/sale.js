
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const webhook = process.env.DISCORD_WEBHOOK_URL;

  if (!webhook) {
    return res.status(500).json({ error: "Webhook není nastavený." });
  }

  try {
    const { employee, product, price, time } = req.body || {};

    if (
      typeof employee !== "string" ||
      typeof product !== "string" ||
      typeof price !== "number" ||
      typeof time !== "string"
    ) {
      return res.status(400).json({ error: "Neplatná data." });
    }

    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "YELLOW JACK",
        embeds: [{
          title: "Nový záznam z prodeje",
          color: 16766720,
          fields: [
            { name: "Zaměstnanec", value: employee.slice(0, 100) },
            { name: "Produkt", value: product.slice(0, 100) },
            { name: "Cena", value: `${price} $` },
            { name: "Čas", value: time.slice(0, 100) }
          ]
        }],
        allowed_mentions: { parse: [] }
      })
    });

    if (!response.ok) {
      return res.status(502).json({ error: "Discord zprávu nepřijal." });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: "Chyba serveru." });
  }
}
