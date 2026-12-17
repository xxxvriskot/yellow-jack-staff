
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const token = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.DISCORD_GUILD_ID;

  if (!token || !guildId) {
    return res.status(500).json({
      error: "Chybí nastavení Discord bota."
    });
  }

  const employees = [
    "Mateo Silva",
    "Daniel Collins",
    "John Nulse"
  ];

  const headers = {
    Authorization: `Bot ${token}`,
    "Content-Type": "application/json"
  };

  try {
    const existing = await fetch(
      `https://discord.com/api/v10/guilds/${guildId}/channels`,
      { headers }
    );

    if (!existing.ok) {
      return res.status(502).json({
        error: "Nelze načíst Discord kanály."
      });
    }

    const channels = await existing.json();
    const results = [];

    for (const employee of employees) {
      let category = channels.find(
        c => c.type === 4 && c.name === employee.toLowerCase().replaceAll(" ", "-")
      );

      if (!category) {
        const response = await fetch(
          `https://discord.com/api/v10/guilds/${guildId}/channels`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              name: employee.toLowerCase().replaceAll(" ", "-"),
              type: 4
            })
          }
        );

        if (!response.ok) throw new Error("Kategorie se nepodařila vytvořit.");
        category = await response.json();
      }

      for (const name of ["sluzby", "prodeje"]) {
        const exists = channels.some(
          c => c.type === 0 &&
          c.parent_id === category.id &&
          c.name === name
        );

        if (!exists) {
          const response = await fetch(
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

          if (!response.ok) throw new Error("Kanál se nepodařilo vytvořit.");
        }
      }

      results.push(employee);
    }

    return res.status(200).json({
      success: true,
      created: results
    });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
