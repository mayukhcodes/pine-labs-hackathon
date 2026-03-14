"use client"

import { useState } from "react"
import Image from "next/image"
import { UserButton } from "@clerk/nextjs"
import { Drawer } from "@/components/ui/drawer"
import { ThreadList } from "./thread-list"
import type { Thread, Order } from "@/types/chat"

interface ChatHeaderProps {
  onClearChat: () => void
  onRetry: () => void
  hasMessages: boolean
  isLoading: boolean
  threads: Thread[]
  currentThreadId: string
  orders: Order[]
  onThreadSelect: (threadId: string) => void
  onThreadDelete: (threadId: string) => void
  onNewThread: () => void
}



export function ChatHeader({ 
  onClearChat, 
  onRetry, 
  hasMessages, 
  isLoading, 
  threads, 
  currentThreadId, 
  orders,
  onThreadSelect, 
  onThreadDelete, 
  onNewThread 
}: ChatHeaderProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  return (
    <>
      <header className="absolute top-0 left-0 right-0 z-100 flex items-center justify-between p-4 bg-transparent backdrop-blur-xm">
        <div 
          className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
          onClick={() => setIsDrawerOpen(true)}
        >
          <Image 
            src="/shopGPT.png" 
            alt="shopGPT Logo" 
            width={32} 
            height={32}
            className="object-contain"
            onContextMenu={(e) => e.preventDefault()}
          />
          {!hasMessages && (
            <h6 className="text-xl text-gray-700">ShopGPT</h6>
          )}
        </div>

        <div className="flex items-center gap-2">
          <UserButton
            afterSignOutUrl="/sign-in"
            appearance={{
              elements: {
                avatarBox: "h-8 w-8",
              },
            }}
          />
        </div>
      </header>

      <Drawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)}>
        <ThreadList
          threads={threads}
          currentThreadId={currentThreadId}
          orders={orders}
          onThreadSelect={onThreadSelect}
          onThreadDelete={onThreadDelete}
          onNewThread={onNewThread}
          onDrawerClose={() => setIsDrawerOpen(false)}
        />
      </Drawer>
    </>
  )
}
