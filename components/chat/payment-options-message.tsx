"use client"

import React, { useState } from "react"
import { Button } from "@/components/ui/button"
import { Smartphone, CreditCard, Landmark, Clock, Loader2, ShoppingCart, Lock, ArrowLeft } from "lucide-react"
import type { PaymentData, PaymentOptionsData } from "@/types/chat"

const PAYMENT_METHODS = [
  { id: "upi", label: "UPI", icon: Smartphone, enabled: true },
  { id: "card", label: "Card", icon: CreditCard, enabled: true },
  { id: "netbanking", label: "NetBanking", icon: Landmark, enabled: false },
  { id: "bnpl", label: "Buy Now Pay Later", icon: Clock, enabled: false },
] as const;

interface CardFormData {
  name: string;
  cardNumber: string;
  expiryMonth: string;
  expiryYear: string;
  cvv: string;
}

function formatCardNumber(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

function CardDetailsForm({
  amount,
  isLoading,
  onSubmit,
  onBack,
}: {
  amount: number;
  isLoading: boolean;
  onSubmit: (details: CardFormData) => void;
  onBack: () => void;
}) {
  const [form, setForm] = useState<CardFormData>({
    name: "",
    cardNumber: "",
    expiryMonth: "",
    expiryYear: "",
    cvv: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof CardFormData, string>>>({});

  const validate = (): boolean => {
    const e: typeof errors = {};
    const rawCard = form.cardNumber.replace(/\s/g, "");
    if (!form.name.trim()) e.name = "Required";
    if (rawCard.length < 12 || rawCard.length > 19) e.cardNumber = "Enter a valid card number";
    if (!form.expiryMonth || !form.expiryYear) e.expiryMonth = "Required";
    else {
      const m = parseInt(form.expiryMonth, 10);
      const y = parseInt(form.expiryYear, 10);
      if (m < 1 || m > 12) e.expiryMonth = "Invalid month";
      if (y < new Date().getFullYear()) e.expiryYear = "Card expired";
    }
    if (form.cvv.length < 3 || form.cvv.length > 4) e.cvv = "3-4 digits";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (validate()) {
      onSubmit({ ...form, cardNumber: form.cardNumber.replace(/\s/g, "") });
    }
  };

  const inputClass =
    "w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/60 px-3 py-2 text-sm text-gray-800 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-400/50 focus:border-purple-400 transition-colors";

  return (
    <div className="flex flex-col gap-3 w-full animate-in fade-in slide-in-from-bottom-2 duration-200">
      <button
        onClick={onBack}
        disabled={isLoading}
        className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors self-start"
      >
        <ArrowLeft className="h-3 w-3" />
        Back to methods
      </button>

      <div>
        <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Name on card</label>
        <input
          className={inputClass}
          placeholder="John Doe"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          disabled={isLoading}
        />
        {errors.name && <p className="text-[10px] text-red-400 mt-0.5">{errors.name}</p>}
      </div>

      <div>
        <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Card number</label>
        <input
          className={inputClass}
          placeholder="4111 1111 1111 1111"
          value={form.cardNumber}
          onChange={(e) =>
            setForm((f) => ({ ...f, cardNumber: formatCardNumber(e.target.value) }))
          }
          maxLength={23}
          disabled={isLoading}
        />
        {errors.cardNumber && <p className="text-[10px] text-red-400 mt-0.5">{errors.cardNumber}</p>}
      </div>

      <div className="flex gap-3">
        <div className="flex-1">
          <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">Expiry</label>
          <div className="flex gap-1.5">
            <input
              className={inputClass}
              placeholder="MM"
              value={form.expiryMonth}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  expiryMonth: e.target.value.replace(/\D/g, "").slice(0, 2),
                }))
              }
              maxLength={2}
              disabled={isLoading}
            />
            <input
              className={inputClass}
              placeholder="YYYY"
              value={form.expiryYear}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  expiryYear: e.target.value.replace(/\D/g, "").slice(0, 4),
                }))
              }
              maxLength={4}
              disabled={isLoading}
            />
          </div>
          {(errors.expiryMonth || errors.expiryYear) && (
            <p className="text-[10px] text-red-400 mt-0.5">{errors.expiryMonth || errors.expiryYear}</p>
          )}
        </div>

        <div className="w-20">
          <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block">CVV</label>
          <input
            className={inputClass}
            placeholder="***"
            type="password"
            value={form.cvv}
            onChange={(e) =>
              setForm((f) => ({ ...f, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) }))
            }
            maxLength={4}
            disabled={isLoading}
          />
          {errors.cvv && <p className="text-[10px] text-red-400 mt-0.5">{errors.cvv}</p>}
        </div>
      </div>

      <Button
        onClick={handleSubmit}
        disabled={isLoading}
        className="w-full mt-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg h-9 text-sm font-medium transition-colors"
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin mr-2" />
        ) : (
          <Lock className="h-3.5 w-3.5 mr-2" />
        )}
        {isLoading ? "Processing..." : `Pay ₹${amount.toLocaleString("en-IN")}`}
      </Button>

      <p className="text-[10px] text-gray-400 dark:text-gray-500 text-center flex items-center justify-center gap-1">
        <Lock className="h-2.5 w-2.5" />
        Secured by Pine Labs
      </p>
    </div>
  );
}

interface PaymentOptionsMessageProps {
  data: PaymentOptionsData
  onAddPaymentMessage?: (paymentData: PaymentData) => void
}

export function PaymentOptionsMessage({ data, onAddPaymentMessage }: PaymentOptionsMessageProps) {
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [showCardForm, setShowCardForm] = useState(false)

  const initiateUpiPayment = async () => {
    setIsLoading(true)
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
    const deviceType = isMobile ? "mobile" : "desktop"

    try {
      const response = await fetch("/api/payment/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_name: data.productName,
          amount: data.amount,
          deviceType,
          paymentMethod: "upi",
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        const errMsg = result?.details || result?.error || "Payment initiation failed"
        alert(`Payment failed: ${errMsg}`)
        setSelectedMethod(null)
        return
      }

      if (isMobile && result.challenge_url) {
        window.location.href = result.challenge_url
      } else if (onAddPaymentMessage) {
        onAddPaymentMessage({
          orderId: result.order_id,
          productName: data.productName,
          amount: data.amount,
          challengeUrl: result.challenge_url,
          imageUrl: result.image_url,
          paymentMethod: "upi",
        })
      }
    } catch {
      alert("Could not reach the payment server. Please try again.")
      setSelectedMethod(null)
    } finally {
      setIsLoading(false)
    }
  }

  const initiateCardPayment = async (cardDetails: CardFormData) => {
    setIsLoading(true)

    try {
      const response = await fetch("/api/payment/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_name: data.productName,
          amount: data.amount,
          paymentMethod: "card",
          cardDetails: {
            name: cardDetails.name,
            cardNumber: cardDetails.cardNumber,
            cvv: cardDetails.cvv,
            expiryMonth: cardDetails.expiryMonth,
            expiryYear: cardDetails.expiryYear,
          },
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        const errMsg = result?.details || result?.error || "Payment initiation failed"
        alert(`Payment failed: ${errMsg}`)
        return
      }

      if (result.challenge_url) {
        if (onAddPaymentMessage) {
          onAddPaymentMessage({
            orderId: result.order_id,
            productName: data.productName,
            amount: data.amount,
            challengeUrl: result.challenge_url,
            imageUrl: null,
            paymentMethod: "card",
          })
        }
        window.open(result.challenge_url, "_blank", "width=500,height=600,scrollbars=yes")
      } else if (onAddPaymentMessage) {
        onAddPaymentMessage({
          orderId: result.order_id,
          productName: data.productName,
          amount: data.amount,
          challengeUrl: null,
          imageUrl: null,
          paymentMethod: "card",
        })
      }
    } catch {
      alert("Could not reach the payment server. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSelect = async (methodId: string) => {
    if (isLoading) return;

    const method = PAYMENT_METHODS.find((m) => m.id === methodId);
    if (method && !method.enabled) {
      alert(`${method.label} is coming soon!`)
      return
    }

    setSelectedMethod(methodId)

    if (methodId === "upi") {
      await initiateUpiPayment()
    } else if (methodId === "card") {
      setShowCardForm(true)
    }
  }

  return (
    <div className="flex flex-col gap-3 w-full">
      <div className="flex items-center gap-2">
        <ShoppingCart className="h-4 w-4 text-green-500" />
        <span className="text-sm font-semibold text-gray-600 dark:text-gray-300">Buy Now</span>
      </div>

      <p className="text-sm text-gray-500 dark:text-gray-400">
        {data.productName} &mdash; <span className="font-medium text-gray-700 dark:text-gray-200">₹{data.amount.toLocaleString("en-IN")}</span>
      </p>

      {showCardForm ? (
        <CardDetailsForm
          amount={data.amount}
          isLoading={isLoading}
          onSubmit={initiateCardPayment}
          onBack={() => {
            setShowCardForm(false)
            setSelectedMethod(null)
          }}
        />
      ) : (
        <>
          <p className="text-xs text-gray-400 dark:text-gray-500">Choose a payment method:</p>

          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((method) => {
              const Icon = method.icon
              const isSelected = selectedMethod === method.id
              return (
                <Button
                  key={method.id}
                  variant="outline"
                  size="sm"
                  disabled={isLoading}
                  className={`rounded-full text-xs h-8 px-3 flex items-center gap-1.5 transition-all duration-200 hover:scale-105 ${
                    isSelected
                      ? "bg-purple-100 border-purple-400 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 dark:border-purple-500"
                      : method.enabled
                        ? "glass-option text-card-foreground hover:bg-purple-400/20 hover:border-purple-400/40 hover:text-purple-300 shadow-sm"
                        : "bg-gray-50 dark:bg-gray-800/50 text-gray-400 dark:text-gray-500 border-dashed"
                  }`}
                  onClick={() => handleSelect(method.id)}
                >
                  {isLoading && isSelected ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Icon className="h-3.5 w-3.5" />
                  )}
                  {method.label}
                </Button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
