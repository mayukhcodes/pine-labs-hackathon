"use client"

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./dialog";
import { Loader2, CheckCircle2, XCircle, QrCode } from "lucide-react";
import { Button } from "./button";

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string | null;
  productName: string;
  amount: number;
  challengeUrl: string | null;
  imageUrl: string | null;
}

type PaymentStatus = "loading" | "pending" | "processed" | "failed" | "timeout";

const STATUS_LABELS: Record<PaymentStatus, string> = {
  loading: "Initiating payment...",
  pending: "Waiting for payment...",
  processed: "Payment successful!",
  failed: "Payment failed",
  timeout: "Payment timed out",
};

const POLL_INITIAL_DELAY_MS = 15_000; // Wait before first poll so user can scan QR
const POLL_INTERVAL_MS = 4000;
const POLL_TIMEOUT_MS = 5 * 60 * 1000;

export function PaymentModal({
  isOpen,
  onClose,
  orderId,
  productName,
  amount,
  challengeUrl,
  imageUrl,
}: PaymentModalProps) {
  const [status, setStatus] = useState<PaymentStatus>("loading");
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startTimeRef = useRef<number>(0);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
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
      const paymentStatus = (data.payment_status || "").toUpperCase();

      if (paymentStatus === "PROCESSED") {
        setStatus("processed");
        stopPolling();
      } else if (paymentStatus === "FAILED" || paymentStatus === "CANCELLED") {
        setStatus("failed");
        stopPolling();
      }
    } catch {
      // Silently retry on network errors
    }
  }, [orderId, stopPolling]);

  useEffect(() => {
    if (!isOpen || !orderId) return;

    setStatus(imageUrl ? "pending" : "loading");
    startTimeRef.current = Date.now();

    const delayTimer = setTimeout(() => {
      pollStatus();
      pollTimerRef.current = setInterval(pollStatus, POLL_INTERVAL_MS);
    }, POLL_INITIAL_DELAY_MS);

    timeoutRef.current = setTimeout(() => {
      setStatus("timeout");
      stopPolling();
    }, POLL_TIMEOUT_MS);

    return () => {
      clearTimeout(delayTimer);
      stopPolling();
    };
  }, [isOpen, orderId, imageUrl, pollStatus, stopPolling]);

  const handleClose = () => {
    stopPolling();
    setStatus("loading");
    onClose();
  };

  const isTerminal = status === "processed" || status === "failed" || status === "timeout";

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-md p-0">
        <DialogHeader className="p-6 pb-4 border-b border-gray-100/20">
          <DialogTitle className="text-lg font-semibold text-gray-700">
            UPI Payment
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            {productName} &mdash; ₹{amount}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center p-6 gap-5">
          {/* QR Code / Status Display */}
          {status === "pending" && imageUrl && (
            <>
              <div className="bg-white p-3 rounded-xl shadow-sm border border-gray-100">
                <img
                  src={imageUrl}
                  alt="UPI QR Code"
                  className="w-56 h-56 object-contain"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = "none";
                  }}
                />
              </div>
              <p className="text-sm text-gray-500 text-center">
                Scan this QR code with any UPI app to pay
              </p>
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <Loader2 className="h-3 w-3 animate-spin" />
                Waiting for payment confirmation...
              </div>
            </>
          )}

          {status === "pending" && !imageUrl && challengeUrl && (
            <div className="flex flex-col items-center gap-4">
              <QrCode className="h-16 w-16 text-gray-300" />
              <p className="text-sm text-gray-500 text-center">
                Payment request sent. Complete it in your UPI app.
              </p>
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <Loader2 className="h-3 w-3 animate-spin" />
                Waiting for payment confirmation...
              </div>
            </div>
          )}

          {status === "loading" && (
            <div className="flex flex-col items-center gap-3 py-8">
              <Loader2 className="h-10 w-10 animate-spin text-gray-400" />
              <p className="text-sm text-gray-500">{STATUS_LABELS.loading}</p>
            </div>
          )}

          {status === "processed" && (
            <div className="flex flex-col items-center gap-3 py-6">
              <CheckCircle2 className="h-16 w-16 text-green-500" />
              <p className="text-lg font-semibold text-green-600">
                {STATUS_LABELS.processed}
              </p>
              <p className="text-sm text-gray-500">
                Your order for {productName} has been confirmed.
              </p>
            </div>
          )}

          {status === "failed" && (
            <div className="flex flex-col items-center gap-3 py-6">
              <XCircle className="h-16 w-16 text-red-500" />
              <p className="text-lg font-semibold text-red-600">
                {STATUS_LABELS.failed}
              </p>
              <p className="text-sm text-gray-500">
                The payment could not be completed. Please try again.
              </p>
            </div>
          )}

          {status === "timeout" && (
            <div className="flex flex-col items-center gap-3 py-6">
              <XCircle className="h-16 w-16 text-orange-500" />
              <p className="text-lg font-semibold text-orange-600">
                {STATUS_LABELS.timeout}
              </p>
              <p className="text-sm text-gray-500">
                No payment was received within the time limit.
              </p>
            </div>
          )}

          {/* Action Button */}
          {isTerminal && (
            <Button
              onClick={handleClose}
              className="w-full mt-2"
              variant={status === "processed" ? "default" : "outline"}
            >
              {status === "processed" ? "Done" : "Close"}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
