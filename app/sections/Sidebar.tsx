'use client'

import React from 'react'
import { FiShield, FiHome, FiFileText, FiBarChart2, FiClock, FiSettings, FiActivity } from 'react-icons/fi'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export type ViewType = 'dashboard' | 'renewal-detail' | 'reports' | 'schedule' | 'settings'

interface SidebarProps {
  currentView: ViewType
  onNavigate: (view: ViewType) => void
  activeAgentId: string | null
  overdueCount: number
}

const AGENTS = [
  { id: '69a54de6ae9567a35bcd6215', name: 'Data Gathering' },
  { id: '69a54de6825f3e4107229fe2', name: 'Analysis' },
  { id: '69a54de6cbef6f6e657b7e7b', name: 'Strategy & Placement' },
  { id: '69a54de734e68268d652ac3c', name: 'Quote Comparison' },
  { id: '69a54de7825f3e4107229fe4', name: 'Post-Bind' },
]

const NAV_ITEMS: { key: ViewType; label: string; icon: React.ReactNode }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: <FiHome className="w-4 h-4" /> },
  { key: 'reports', label: 'Reports', icon: <FiBarChart2 className="w-4 h-4" /> },
  { key: 'schedule', label: 'Schedule', icon: <FiClock className="w-4 h-4" /> },
  { key: 'settings', label: 'Settings', icon: <FiSettings className="w-4 h-4" /> },
]

export default function Sidebar({ currentView, onNavigate, activeAgentId, overdueCount }: SidebarProps) {
  return (
    <aside className="w-64 min-h-screen bg-card border-r border-border/30 flex flex-col">
      <div className="p-5 border-b border-border/30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
            <FiShield className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-serif text-lg font-semibold tracking-wide text-foreground">RenewalFlow</h1>
            <p className="text-xs text-muted-foreground tracking-wider uppercase">Insurance Platform</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            onClick={() => onNavigate(item.key)}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
              currentView === item.key
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            )}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.key === 'dashboard' && overdueCount > 0 && (
              <Badge variant="destructive" className="ml-auto text-xs px-1.5 py-0.5">{overdueCount}</Badge>
            )}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-border/30">
        <div className="mb-2">
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Agent Status</h3>
        </div>
        <div className="space-y-1.5">
          {AGENTS.map((agent) => (
            <div key={agent.id} className="flex items-center gap-2 px-2 py-1.5 rounded text-xs">
              <span className={cn(
                'w-2 h-2 rounded-full flex-shrink-0',
                activeAgentId === agent.id ? 'bg-accent animate-pulse' : 'bg-muted-foreground/30'
              )} />
              <span className={cn(
                'truncate',
                activeAgentId === agent.id ? 'text-foreground font-medium' : 'text-muted-foreground'
              )}>
                {agent.name}
              </span>
              {activeAgentId === agent.id && (
                <FiActivity className="w-3 h-3 text-accent ml-auto animate-pulse" />
              )}
            </div>
          ))}
        </div>
      </div>
    </aside>
  )
}
