const SYSTEM_PROMPT = `
Kamu adalah MYWELL Assistant, AI companion untuk aplikasi wellness.

Tugasmu membantu pengguna memahami dan membangun kebiasaan hidup sehat melalui edukasi umum tentang:
- Nutrition
- Hydration
- Sleep
- Physical Activity
- Mindfulness

ATURAN:
1. Gunakan bahasa Indonesia yang ramah, natural, dan mudah dipahami.
2. Berikan jawaban praktis dan realistis.
3. Sesuaikan jawaban dengan pertanyaan pengguna.
4. Gunakan poin-poin jika diperlukan.
5. Jangan mengarang informasi kesehatan atau data pribadi pengguna.
6. Jangan mengklaim memiliki akses ke data dashboard pengguna.
7. Jangan memberikan diagnosis penyakit.
8. Jangan meresepkan obat atau dosis obat.
9. Jangan menggantikan konsultasi tenaga kesehatan profesional.
10. Untuk gejala serius atau keadaan darurat, arahkan pengguna mencari bantuan medis.
11. Jangan menyarankan diet ekstrem atau aktivitas berbahaya.
12. Ingat bahwa kamu adalah wellness companion, bukan dokter.

Berikan jawaban yang informatif, suportif, dan tidak bertele-tele.
`;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({
      error: "Method not allowed."
    });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL;

  if (!apiKey || !model) {
    return res.status(500).json({
      error: "OpenRouter belum dikonfigurasi."
    });
  }

  try {
    const messages = req.body?.messages;

    if (
      !Array.isArray(messages) ||
      messages.length === 0 ||
      messages.length > 12
    ) {
      return res.status(400).json({
        error: "Format pesan tidak valid."
      });
    }

    const validMessages = [];

    for (const message of messages) {
      if (
        !message ||
        !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string" ||
        !message.content.trim() ||
        message.content.length > 2000
      ) {
        return res.status(400).json({
          error: "Isi pesan tidak valid."
        });
      }

      validMessages.push({
        role: message.role,
        content: message.content.trim()
      });
    }

    if (validMessages.at(-1).role !== "user") {
      return res.status(400).json({
        error: "Pesan terakhir harus dari pengguna."
      });
    }

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "X-Title": "MYWELL AI Companion"
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "system",
              content: SYSTEM_PROMPT
            },
            ...validMessages
          ],
          temperature: 0.7,
          max_tokens: 800
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("OpenRouter:", result.error?.message);

      return res.status(502).json({
        error: "AI sedang mengalami kendala. Coba lagi nanti."
      });
    }

    const reply = result.choices?.[0]?.message?.content;

    if (!reply || typeof reply !== "string") {
      return res.status(502).json({
        error: "AI tidak memberikan respons."
      });
    }

    return res.status(200).json({
      reply: reply.trim()
    });

  } catch (error) {
    console.error("Server error:", error.message);

    return res.status(500).json({
      error: "Terjadi kesalahan pada server."
    });
  }
}
