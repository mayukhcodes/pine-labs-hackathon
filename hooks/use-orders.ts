"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { v4 as uuidv4 } from "uuid"
import type { Order } from "@/types/chat"

const STORAGE_KEY = "shopgpt-orders"

interface UseOrdersReturn {
  orders: Order[]
  addOrder: (order: Omit<Order, "id" | "createdAt" | "status">) => void
}

export function useOrders(): UseOrdersReturn {
  const [orders, setOrders] = useState<Order[]>([])
  const isInitialized = useRef(false)

  useEffect(() => {
    if (isInitialized.current) return
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        setOrders(JSON.parse(saved))
      }
    } catch (e) {
      console.error("Failed to load orders:", e)
    }
    isInitialized.current = true
  }, [])

  useEffect(() => {
    if (isInitialized.current && orders.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(orders))
    }
  }, [orders])

  const addOrder = useCallback(
    (data: Omit<Order, "id" | "createdAt" | "status">) => {
      const newOrder: Order = {
        ...data,
        id: uuidv4(),
        status: "processed",
        createdAt: new Date().toISOString(),
      }
      setOrders((prev) => {
        const updated = [newOrder, ...prev]
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
        return updated
      })
    },
    []
  )

  return { orders, addOrder }
}
