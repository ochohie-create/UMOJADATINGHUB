exports.handler = async (event) => {
  // Status check from your frontend polling loop
  if (event.httpMethod === "GET") {
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "PENDING",
        note: "Connect Supabase/Firebase in callback.js to persist PAID receipts across serverless calls."
      })
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const stkCallback = body?.Body?.stkCallback;
    console.log("MPESA_CALLBACK:", JSON.stringify(stkCallback || body));

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" })
    };
  } catch (err) {
    console.error("CALLBACK_ERROR:", err);
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" })
    };
  }
};
