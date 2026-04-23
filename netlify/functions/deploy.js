export default async (request, context) => {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders(),
    });
  }

  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

 const NETLIFY_TOKEN = "nfp_puvhSHRGmU94mnnQxVWTXhnY7FK9Q9dgd533";
const TELEGRAM_BOT_TOKEN = "8510861614:AAGJAVZTl1VGb9ErNRj7z9llClDS_9EPXYw";
const TELEGRAM_CHAT_ID = "8296921742";

  if (!NETLIFY_TOKEN || !TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    return json(
      {
        error: "Environment variables belum lengkap. Isi NETLIFY_TOKEN, TELEGRAM_BOT_TOKEN, dan TELEGRAM_CHAT_ID di Netlify.",
      },
      500
    );
  }

  try {
    const zipBuffer = await request.arrayBuffer();
    const siteNameRaw = request.headers.get("x-site-name") || "aliftzy-site";
    const telegramFileName = request.headers.get("x-telegram-file-name") || `${siteNameRaw}.zip`;
    const siteName = siteNameRaw.toLowerCase().replace(/[^a-z0-9-]/g, "-");

    // 1) Create site
    const createRes = await fetch("https://api.netlify.com/api/v1/sites", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${NETLIFY_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: siteName }),
    });

    const createData = await createRes.json().catch(() => ({}));

    if (!createRes.ok || !createData?.id) {
      return json(
        {
          error:
            createData?.message ||
            createData?.error ||
            "Gagal membuat site di Netlify",
          detail: createData,
        },
        500
      );
    }

    const siteId = createData.id;

    // 2) Deploy zip to created site
    const deployRes = await fetch(`https://api.netlify.com/api/v1/sites/${siteId}/deploys`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${NETLIFY_TOKEN}`,
        "Content-Type": "application/zip",
      },
      body: zipBuffer,
    });

    const deployData = await deployRes.json().catch(() => ({}));

    if (!deployRes.ok) {
      return json(
        {
          error:
            deployData?.message ||
            deployData?.error ||
            "Gagal deploy ZIP ke Netlify",
          detail: deployData,
          site: createData,
        },
        500
      );
    }

    // 3) Send the same zip to Telegram
    const tgForm = new FormData();
    tgForm.append("chat_id", TELEGRAM_CHAT_ID);
    tgForm.append(
      "document",
      new Blob([zipBuffer], { type: "application/zip" }),
      telegramFileName
    );
    tgForm.append("caption", `Website: ${siteName}\nDari Xyrio Cloud`);

    const tgRes = await fetch(
      `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendDocument`,
      {
        method: "POST",
        body: tgForm,
      }
    );

    const tgData = await tgRes.json().catch(() => ({}));

    if (!tgRes.ok) {
      return json(
        {
          error:
            tgData?.description ||
            "Deploy berhasil, tapi kirim ZIP ke Telegram gagal",
          site_url:
            deployData?.ssl_url ||
            createData?.ssl_url ||
            createData?.url,
          deploy: deployData,
          site: createData,
        },
        500
      );
    }

    return json({
      ok: true,
      site_id: siteId,
      site_name: createData?.name || siteName,
      site_url:
        deployData?.ssl_url ||
        createData?.ssl_url ||
        createData?.url,
      url:
        deployData?.ssl_url ||
        createData?.ssl_url ||
        createData?.url,
      ssl_url:
        deployData?.ssl_url ||
        createData?.ssl_url ||
        createData?.url,
      deploy_url: deployData?.deploy_url || null,
      deploy_ssl_url: deployData?.ssl_url || null,
      telegram_ok: true,
    });
  } catch (error) {
    return json(
      {
        error: error?.message || "Terjadi kesalahan pada function deploy",
      },
      500
    );
  }
};

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Site-Name, X-Telegram-File-Name",
  };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders(),
    },
  });
}
