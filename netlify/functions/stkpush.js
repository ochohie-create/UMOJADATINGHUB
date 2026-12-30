exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  try {
    const { phone, amount, plan } = JSON.parse(event.body || "{}");
    const digits = String(phone || "").replace(/\D/g, "");
    const partyA = digits.startsWith("0")
      ? "254" + digits.slice(1)
      : digits.startsWith("254")
      ? digits
      : "254" + digits;

    const numericAmount = Math.max(1, Math.round(Number(amount || 1)));

    const env = (process.env.MPESA_ENV || "production").toLowerCase();
    const baseUrl =
      env === "sandbox"
        ? "https://sandbox.safaricom.co.ke"
        : "https://api.safaricom.co.ke";

    const key = process.env.MPESA_CONSUMER_KEY;
    const secret = process.env.MPESA_CONSUMER_SECRET;
    const passkey = process.env.MPESA_PASSKEY;
    const businessShortCode = process.env.MPESA_STORE_NUMBER;
    const partyB = process.env.MPESA_TILL_NUMBER || businessShortCode;
    const callbackUrl = process.env.MPESA_CALLBACK_URL;

    if (!key || !secret || !passkey || !businessShortCode || !callbackUrl) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: "Missing M-Pesa environment variables on Netlify." })
      };
    }

    const auth = Buffer.from(`${key}:${secret}`).toString("base64");
    const tokenRes = await fetch(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
      headers: { Authorization: `Basic ${auth}` }
    });
    const tokenData = await tokenRes.json();

    if (!tokenData.access_token) {
      return {
        statusCode: 502,
        body: JSON.stringify({ error: "Failed to get Daraja access token", details: tokenData })
      };
    }

    const timestamp = new Date()
      .toISOString()
      .replace(/[-:TZ.]/g, "")
      .slice(0, 14);
    const password = Buffer.from(`${businessShortCode}${passkey}${timestamp}`).toString("base64");

    const stkRes = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        BusinessShortCode: businessShortCode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: "CustomerBuyGoodsOnline",
        Amount: numericAmount,
        PartyA: partyA,
        PartyB: partyB,
        PhoneNumber: partyA,
        CallBackURL: callbackUrl,
        AccountReference: "UMOJA HUB",
        TransactionDesc: plan || "Umoja Pass"
      })
    });

    const stkData = await stkRes.json();
    return {
      statusCode: stkRes.ok ? 200 : 400,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(stkData)
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ error: err.message || "STK Push error" })
    };
  }
};
