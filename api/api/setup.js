
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (
    req.headers.authorization !==
    `Bearer ${process.env.SETUP_SECRET}`
  ) {
    return res.status(401).json({ error: "Neplatné přihlášení." });
  }

  const token = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.DISCORD_GUILD_ID;

  if (!token || !guildId) {
    return res.status(500).json({
      error: "Chybí nastavení Discord bota."
    });
  }

  const employee = String(req.body?.employee || "")
    .trim()
    .replace(/\s+/g, " ");

  if (!employee || employee.length > 50) {
    return res.status(400).json({
      error: "Zadej platné jméno zaměstnance."
    });
  }

  const categoryName = employee
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/\s+/g, "-");

  const headers = {
    Authorization: `Bot ${token}`,
    "Content-Type": "application/json"
  };

  try {
    const getChannels = async () => {
      const r = await fetch(
        `https://discord.com/api/v10/guilds/${guildId}/channels`,
        { headers }
      );
      if (!r.ok) throw new Error("Nelze načíst kanály.");
      return await r.json();
    };

    let channels = await getChannels();

    let category = channels.find(
      c => c.type === 4 && c.name === categoryName
    );

    if (!category) {
      const r = await fetch(
        `https://discord.com/api/v10/guilds/${guildId}/channels`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            name: categoryName,
            type: 4
          })
        }
      );

      if (!r.ok) throw new Error("Kategorie se nepodařila vytvořit.");
      category = await r.json();
    }

    for (const name of ["sluzby", "prodeje"]) {
      channels = await getChannels();

      const exists = channels.some(
        c =>
          c.type === 0 &&
          c.parent_id === category.id &&
          c.name === name
      );

      if (!exists) {
        const r = await fetch(
          `https://discord.com/api/v10/guilds/${guildId}/channels`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              name,
              type: 0,
              parent_id: category.id
            })
          }
        );

        if (!r.ok) throw new Error(`Kanál ${name} se nepodařilo vytvořit.`);
      }
    }

    return res.status(200).json({
      success: true,
      employee,
      category: categoryName
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
}
