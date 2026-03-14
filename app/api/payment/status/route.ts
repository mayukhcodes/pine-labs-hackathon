import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";

let cachedToken: { token: string; expiresAt: number } | null = null;

function getEnv() {
  return {
    clientId: process.env.PINELABS_CLIENT_ID || "",
    clientSecret: process.env.PINELABS_CLIENT_SECRET || "",
    baseUrl: process.env.PINELABS_API_BASE_URL || "https://pluraluat.v2.pinepg.in",
  };
}

async function getToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  const { clientId, clientSecret, baseUrl } = getEnv();

  const response = await fetch(`${baseUrl}/api/auth/v1/token`, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "Request-Timestamp": new Date().toISOString(),
      "Request-ID": uuidv4(),
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
    }),
  });

  if (!response.ok) {
    throw new Error(`Token generation failed: ${response.status}`);
  }

  const data = await response.json();
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  };
  return data.access_token;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { order_id } = body;

    if (!order_id) {
      return NextResponse.json(
        { error: "order_id is required" },
        { status: 400 }
      );
    }

    const token = await getToken();
    const { baseUrl } = getEnv();

    const response = await fetch(
      `${baseUrl}/api/pay/v1/orders/${order_id}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "Request-ID": uuidv4(),
          "Request-Timestamp": new Date().toISOString(),
          accept: "application/json",
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Order status fetch failed: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const orderData = data.data;

    const latestPayment =
      orderData.payments && orderData.payments.length > 0
        ? orderData.payments[orderData.payments.length - 1]
        : null;

    console.log("[PineLabs] Poll status:", {
      order_status: orderData.status,
      payment_status: latestPayment?.status,
    });

    return NextResponse.json({
      order_id: orderData.order_id,
      status: orderData.status,
      payment_status: latestPayment?.status || null,
      payment_method: latestPayment?.payment_method || null,
      amount: orderData.order_amount,
    });
  } catch (error) {
    console.error("Payment status error:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch payment status",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
