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

async function generateToken(): Promise<string> {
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
    const errorText = await response.text();
    console.error("[PineLabs] Token generation failed:", response.status, errorText);
    throw new Error(`Token generation failed: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  console.log("[PineLabs] Token generated successfully, expires_in:", data.expires_in);
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  };
  return data.access_token;
}

async function createOrder(
  token: string,
  amountInPaisa: number,
  merchantOrderRef: string,
  productName: string,
  paymentMethods: string[] = ["UPI"]
) {
  const { baseUrl } = getEnv();
  const callbackBase = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
  const response = await fetch(`${baseUrl}/api/pay/v1/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "Request-ID": uuidv4(),
      "Request-Timestamp": new Date().toISOString(),
      accept: "application/json",
    },
    body: JSON.stringify({
      merchant_order_reference: merchantOrderRef,
      order_amount: {
        value: amountInPaisa,
        currency: "INR",
      },
      pre_auth: false,
      allowed_payment_methods: paymentMethods,
      notes: `ShopGPT purchase: ${productName}`,
      callback_url: `${callbackBase}/api/payment/callback`,
      failure_callback_url: `${callbackBase}/api/payment/callback`,
      purchase_details: {
        customer: {},
        merchant_metadata: {
          source: "shopgpt",
          product_name: productName,
        },
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("[PineLabs] Order creation failed:", response.status, errorText);
    throw new Error(`Order creation failed: ${response.status} - ${errorText}`);
  }

  const orderData = await response.json();
  console.log("[PineLabs] Order created:", orderData.data?.order_id);
  return orderData;
}

async function createPayment(
  token: string,
  orderId: string,
  amountInPaisa: number,
  deviceType: "desktop" | "mobile"
) {
  const paymentRef = uuidv4();

  const upiDetails: Record<string, unknown> =
    deviceType === "desktop"
      ? { txn_mode: "INTENT", upi_qr: true }
      : { txn_mode: "INTENT" };

  const { baseUrl } = getEnv();
  const response = await fetch(
    `${baseUrl}/api/pay/v1/orders/${orderId}/payments`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "Request-ID": uuidv4(),
        "Request-Timestamp": new Date().toISOString(),
        accept: "application/json",
      },
      body: JSON.stringify({
        payments: [
          {
            merchant_payment_reference: paymentRef,
            payment_method: "UPI",
            payment_amount: {
              value: amountInPaisa,
              currency: "INR",
            },
            payment_option: {
              upi_details: upiDetails,
            },
          },
        ],
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error("[PineLabs] Payment creation failed:", response.status, errorText);
    throw new Error(`Payment creation failed: ${response.status} - ${errorText}`);
  }

  const paymentData = await response.json();
  console.log("[PineLabs] Payment created, status:", paymentData.data?.status);
  return paymentData;
}

interface CardDetails {
  name: string;
  cardNumber: string;
  cvv: string;
  expiryMonth: string;
  expiryYear: string;
}

async function createCardPayment(
  token: string,
  orderId: string,
  amountInPaisa: number,
  cardDetails: CardDetails
) {
  const paymentRef = uuidv4();
  const { baseUrl } = getEnv();

  const response = await fetch(
    `${baseUrl}/api/pay/v1/orders/${orderId}/payments`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "Request-ID": uuidv4(),
        "Request-Timestamp": new Date().toISOString(),
        accept: "application/json",
      },
      body: JSON.stringify({
        payments: [
          {
            merchant_payment_reference: paymentRef,
            payment_method: "CARD",
            payment_amount: {
              value: amountInPaisa,
              currency: "INR",
            },
            payment_option: {
              card_details: {
                name: cardDetails.name,
                card_number: cardDetails.cardNumber,
                cvv: cardDetails.cvv,
                expiry_month: cardDetails.expiryMonth,
                expiry_year: cardDetails.expiryYear,
              },
            },
          },
        ],
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error("[PineLabs] Card payment creation failed:", response.status, errorText);
    throw new Error(`Card payment creation failed: ${response.status} - ${errorText}`);
  }

  const paymentData = await response.json();
  console.log("[PineLabs] Card payment created, status:", paymentData.data?.status);
  return paymentData;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      product_name,
      amount,
      deviceType = "desktop",
      paymentMethod = "upi",
      cardDetails,
    } = body;

    if (!product_name || !amount) {
      return NextResponse.json(
        { error: "product_name and amount are required" },
        { status: 400 }
      );
    }

    if (paymentMethod === "card" && !cardDetails) {
      return NextResponse.json(
        { error: "cardDetails are required for card payments" },
        { status: 400 }
      );
    }

    const { clientId, clientSecret } = getEnv();
    if (!clientId || !clientSecret) {
      return NextResponse.json(
        { error: "Pine Labs credentials not configured" },
        { status: 500 }
      );
    }

    console.log("[PineLabs] Initiating payment:", { product_name, amount, deviceType, paymentMethod });

    const amountInPaisa = Math.round(amount * 100);
    const merchantOrderRef = uuidv4().substring(0, 50);
    const token = await generateToken();

    const allowedMethods = paymentMethod === "card" ? ["CARD"] : ["UPI"];
    const orderResponse = await createOrder(
      token,
      amountInPaisa,
      merchantOrderRef,
      product_name,
      allowedMethods
    );

    const orderId = orderResponse.data.order_id;

    let paymentResponse;
    if (paymentMethod === "card") {
      paymentResponse = await createCardPayment(
        token,
        orderId,
        amountInPaisa,
        cardDetails
      );
    } else {
      paymentResponse = await createPayment(
        token,
        orderId,
        amountInPaisa,
        deviceType
      );
    }

    const paymentData = paymentResponse.data;

    return NextResponse.json({
      order_id: paymentData.order_id,
      status: paymentData.status,
      challenge_url: paymentData.challenge_url,
      image_url: paymentData.image_url || null,
      merchant_order_reference: paymentData.merchant_order_reference,
      payment_method: paymentMethod,
    });
  } catch (error) {
    console.error("Payment initiation error:", error);
    return NextResponse.json(
      {
        error: "Payment initiation failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
