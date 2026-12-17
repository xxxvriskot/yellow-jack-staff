
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { employee, start, end } = req.body || {};

  if (!employee || !start || !end) {
    return res.status(400).json({ error: "Chybí údaje služby." });
  }

  const webhooks = {
    "Mateo Silva": process.env.WEBHOOK_MATEO_SILVA,
    "Daniel Collins": process.env.WEBHOOK_DANIEL_COLLINS,
    "John Nulse": process.env.WEBHOOK_JOHN_NULSE
  };

  const webhook = webhooks[employee];

  if (!webhook) {
    return res.status(400).json({ error: "Neznámý zaměstnanec." });
  }

  try {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: `🔴 **UKONČENÍ SLUŽBY**\nZaměstnanec: ${employee}\nZačátek: ${start}\nKonec: ${end}`
      })
    });

    if (!response.ok) {
      return res.status(502).json({ error: "Discord odmítl zprávu." });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: "Chyba při odesílání." });
  }
}

