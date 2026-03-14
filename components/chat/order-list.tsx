"use client"

import React from "react"
import { Package, CreditCard, Smartphone, CheckCircle2 } from "lucide-react"
import type { Order } from "@/types/chat"

interface OrderListProps {
  orders: Order[]
}

export function OrderList({ orders }: OrderListProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  if (orders.length === 0) {
    return (
      <div className="text-center py-6 text-muted-foreground">
        <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No orders yet</p>
        <p className="text-xs">Completed purchases will appear here</p>
      </div>
    )
  }

  return (
    <div className="space-y-1.5">
      {orders.map((order) => {
        const PayIcon = order.paymentMethod === "card" ? CreditCard : Smartphone
        return (
          <div
            key={order.id}
            className="flex items-start gap-3 p-3 rounded-lg glass-option transition-all duration-200"
          >
            <div className="mt-0.5 flex-shrink-0 w-8 h-8 rounded-full bg-green-400/15 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{order.productName}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs font-medium text-green-500">
                  ₹{order.amount.toLocaleString("en-IN")}
                </span>
                <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                  <PayIcon className="h-2.5 w-2.5" />
                  {order.paymentMethod === "card" ? "Card" : "UPI"}
                </span>
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {formatDate(order.createdAt)}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
