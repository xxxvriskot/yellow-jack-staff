
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  const token = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.DISCORD_GUILD_ID;
  const setupSecret = process.env.SETUP_SECRET;

  if (!token || !guildId || !setupSecret) {
    return res.status(500).json({
      error: "Chybí nastavení Discord nebo SETUP_SECRET."
    });
  }

  const authorization = req.headers.authorization;

  if (authorization !== `Bearer ${setupSecret}`) {
    return res.status(401).json({
      error: "Neplatný administrační klíč."
    });
  }

  const employee = String(req.body?.employee || "")
    .trim()
    .replace(/[^\p{L}\p{N} _-]/gu, "")
    .slice(0, 60);

  if (!employee) {
    return res.status(400).json({
      error: "Chybí jméno zaměstnance."
    });
  }

  const headers = {
    Authorization: `Bot ${token}`,
    "Content-Type": "application/json"
  };

  const api = "https://discord.com/api/v10";

  try {
    const channelsResponse = await fetch(
      `${api}/guilds/${guildId}/channels`,
      { headers }
    );

    const channels = await channelsResponse.json();

    if (!channelsResponse.ok) {
      throw new Error("Nepodařilo se načíst Discord kanály.");
    }

    const categoryName = employee.toLowerCase() + "-sluzba";

    let category = channels.find(
      c => c.type === 4 && c.name === categoryName
    );

    if (!category) {
      const createCategory = await fetch(
        `${api}/guilds/${guildId}/channels`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            name: categoryName,
            type: 4
          })
        }
      );

      category = await createCategory.json();

      if (!createCategory.ok) {
        throw new Error("Kategorie se nepodařila vytvořit.");
      }
    }

    const createTextChannel = async (name) => {
      const latestResponse = await fetch(
        `${api}/guilds/${guildId}/channels`,
        { headers }
      );

      const latestChannels = await latestResponse.json();

      const existing = latestChannels.find(
        c => c.parent_id === category.id &&
             c.name === name
      );

      if (existing) return existing;

      const response = await fetch(
        `${api}/guilds/${guildId}/channels`,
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

      const result = await response.json();

      if (!response.ok) {
        throw new Error(`Nepodařilo se vytvořit kanál ${name}.`);
      }

      return result;
    };

    await createTextChannel("sluzby");
    await createTextChannel("prodeje");

    return res.status(200).json({
      success: true,
      message: "Kategorie zaměstnance byla připravena.",
      category: category.name
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
}
