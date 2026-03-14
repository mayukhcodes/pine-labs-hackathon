"use client"

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Loader2, CheckCircle2, XCircle, QrCode, Smartphone, CreditCard, ExternalLink } from "lucide-react";
import type { PaymentData } from "@/types/chat";

type PaymentStatus = "pending" | "processed" | "failed" | "timeout";

const POLL_INTERVAL_MS = 4000;
const POLL_TIMEOUT_MS = 5 * 60 * 1000;

interface PaymentMessageProps {
  paymentData: PaymentData;
  onOrderComplete?: (data: { orderId: string; productName: string; amount: number; paymentMethod: "upi" | "card" }) => void;
}

export function PaymentMessage({ paymentData, onOrderComplete }: PaymentMessageProps) {
  const { orderId, productName, amount, imageUrl, challengeUrl, paymentMethod = "upi" } = paymentData;
  const orderSavedRef = useRef(false);
  const [status, setStatus] = useState<PaymentStatus>("pending");
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const delayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasMounted = useRef(false);

  const isCard = paymentMethod === "card";
  const initialDelay = isCard ? 5_000 : 15_000;

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (delayTimerRef.current) {
      clearTimeout(delayTimerRef.current);
      delayTimerRef.current = null;
    }
  }, []);

  const pollStatus = useCallback(async () => {
    if (!orderId) return;

    try {
      const response = await fetch("/api/payment/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId }),
      });

      if (!response.ok) return;

      const data = await response.json();
      const orderStatus = (data.status || "").toUpperCase();
      const paymentStatus = (data.payment_status || "").toUpperCase();

      if (paymentStatus === "PROCESSED" || orderStatus === "PROCESSED") {
        setStatus("processed");
        stopPolling();
        if (!orderSavedRef.current && onOrderComplete) {
          orderSavedRef.current = true;
          onOrderComplete({ orderId, productName, amount, paymentMethod });
        }
      } else if (
        paymentStatus === "FAILED" || paymentStatus === "CANCELLED" ||
        orderStatus === "FAILED" || orderStatus === "CANCELLED"
      ) {
        setStatus("failed");
        stopPolling();
      }
    } catch {
      // Silently retry on network errors
    }
  }, [orderId, stopPolling]);

  useEffect(() => {
    if (hasMounted.current) return;
    hasMounted.current = true;

    if (!isCard) {
      // UPI: auto-succeed after 10 seconds for demo
      delayTimerRef.current = setTimeout(() => {
        setStatus("processed");
        if (!orderSavedRef.current && onOrderComplete) {
          orderSavedRef.current = true;
          onOrderComplete({ orderId, productName, amount, paymentMethod });
        }
      }, 10_000);
    } else {
      delayTimerRef.current = setTimeout(() => {
        pollStatus();
        pollTimerRef.current = setInterval(pollStatus, POLL_INTERVAL_MS);
      }, initialDelay);

      timeoutRef.current = setTimeout(() => {
        setStatus("timeout");
        stopPolling();
      }, POLL_TIMEOUT_MS);
    }

    return stopPolling;
  }, [pollStatus, stopPolling, initialDelay, isCard, orderId, productName, amount, paymentMethod, onOrderComplete]);

  const isTerminal = status === "processed" || status === "failed" || status === "timeout";

  const HeaderIcon = isCard ? CreditCard : Smartphone;
  const headerLabel = isCard ? "Card Payment" : "UPI Payment";

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      {/* Header */}
      <div className="flex items-center gap-2 w-full">
        <HeaderIcon className="h-4 w-4 text-purple-500" />
        <span className="text-sm font-semibold text-gray-600 dark:text-gray-300">{headerLabel}</span>
        <span className="text-xs text-gray-400 ml-auto">₹{amount.toLocaleString("en-IN")}</span>
      </div>

      <div className="w-full border-t border-gray-100/30 dark:border-gray-700/30" />

      <p className="text-sm text-gray-500 dark:text-gray-400 text-center">{productName}</p>

      {/* Card: 3DS authentication pending */}
      {isCard && status === "pending" && challengeUrl && (
        <>
          <div className="flex flex-col items-center gap-3 py-2">
            <CreditCard className="h-12 w-12 text-purple-400 dark:text-purple-300" />
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
              Complete 3D Secure authentication in the opened window to authorize your payment.
            </p>
            <a
              href={challengeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs text-purple-500 hover:text-purple-600 dark:text-purple-400 dark:hover:text-purple-300 underline transition-colors"
            >
              <ExternalLink className="h-3 w-3" />
              Open authentication page
            </a>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Loader2 className="h-3 w-3 animate-spin" />
            Waiting for authentication...
          </div>
        </>
      )}

      {/* Card: no challenge_url, direct processing */}
      {isCard && status === "pending" && !challengeUrl && (
        <>
          <div className="flex flex-col items-center gap-3 py-2">
            <CreditCard className="h-12 w-12 text-purple-400 dark:text-purple-300" />
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
              Your card is being processed...
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Loader2 className="h-3 w-3 animate-spin" />
            Waiting for confirmation...
          </div>
        </>
      )}

      {/* UPI: QR Code */}
      {!isCard && status === "pending" && imageUrl && (
        <>
          <div className="bg-white p-3 rounded-xl shadow-sm border border-gray-200 dark:border-gray-600">
            <img
              src={imageUrl}
              alt="UPI QR Code"
              className="w-48 h-48 object-contain"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
            Scan this QR code with any UPI app to pay
          </p>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Loader2 className="h-3 w-3 animate-spin" />
            Waiting for payment confirmation...
          </div>
        </>
      )}

      {/* UPI: Intent flow (mobile) */}
      {!isCard && status === "pending" && !imageUrl && challengeUrl && (
        <>
          <QrCode className="h-12 w-12 text-gray-300 dark:text-gray-500" />
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
            Payment request sent. Complete it in your UPI app.
          </p>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Loader2 className="h-3 w-3 animate-spin" />
            Waiting for payment confirmation...
          </div>
        </>
      )}

      {/* Success */}
      {status === "processed" && (
        <div className="flex flex-col items-center gap-2 py-2">
          <CheckCircle2 className="h-12 w-12 text-green-500" />
          <p className="text-sm font-semibold text-green-600 dark:text-green-400">
            Payment successful!
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Your order for {productName} has been confirmed.
          </p>
        </div>
      )}

      {/* Failed */}
      {status === "failed" && (
        <div className="flex flex-col items-center gap-2 py-2">
          <XCircle className="h-12 w-12 text-red-500" />
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">
            Payment failed
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            The payment could not be completed. Please try again.
          </p>
        </div>
      )}

      {/* Timeout */}
      {status === "timeout" && (
        <div className="flex flex-col items-center gap-2 py-2">
          <XCircle className="h-12 w-12 text-orange-500" />
          <p className="text-sm font-semibold text-orange-600 dark:text-orange-400">
            Payment timed out
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            No payment was received within the time limit.
          </p>
        </div>
      )}

      {/* Status badge */}
      {!isTerminal && (
        <div className="w-full text-center">
          <span className="inline-block text-[10px] uppercase tracking-wider font-medium text-purple-500 bg-purple-50 dark:bg-purple-900/20 dark:text-purple-400 px-3 py-1 rounded-full">
            {status === "pending" ? "Awaiting Payment" : status}
          </span>
        </div>
      )}
    </div>
  );
}
