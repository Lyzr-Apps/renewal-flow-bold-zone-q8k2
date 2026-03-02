'use client'

import React, { useState } from 'react'
import { FiAlertTriangle, FiChevronRight, FiSearch, FiUser, FiCalendar } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'

export interface Renewal {
  id: string
  clientName: string
  policyNumber: string
  policyType: string
  expiryDate: string
  daysToExpiry: number
  currentStage: 'data-gathering' | 'analysis' | 'strategy' | 'quoting' | 'post-bind'
  slaStatus: 'on-track' | 'at-risk' | 'overdue'
  assignedBroker: string
  coverageLines: string[]
  lastActivity: string
  completenessScore?: number
  dataGatheringResult?: any
  analysisResult?: any
  strategyResult?: any
  quoteComparisonResult?: any
  postBindResult?: any
}

interface PipelineDashboardProps {
  renewals: Renewal[]
  onSelectRenewal: (renewal: Renewal) => void
  showSampleData: boolean
  onToggleSampleData: (val: boolean) => void
}

const STAGES: { key: Renewal['currentStage']; label: string }[] = [
  { key: 'data-gathering', label: 'Data Gathering' },
  { key: 'analysis', label: 'Analysis' },
  { key: 'strategy', label: 'Strategy' },
  { key: 'quoting', label: 'Quoting' },
  { key: 'post-bind', label: 'Post-Bind' },
]

function SlaChip({ status }: { status: Renewal['slaStatus'] }) {
  const colors: Record<string, string> = {
    'on-track': 'bg-green-100 text-green-800 border-green-200',
    'at-risk': 'bg-amber-100 text-amber-800 border-amber-200',
    'overdue': 'bg-red-100 text-red-800 border-red-200',
  }
  const labels: Record<string, string> = { 'on-track': 'On Track', 'at-risk': 'At Risk', 'overdue': 'Overdue' }
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border', colors[status] ?? 'bg-muted text-muted-foreground')}>
      {labels[status] ?? status}
    </span>
  )
}

export default function PipelineDashboard({ renewals, onSelectRenewal, showSampleData, onToggleSampleData }: PipelineDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [filterBroker, setFilterBroker] = useState('')
  const [filterSla, setFilterSla] = useState<string>('')

  const filtered = renewals.filter((r) => {
    if (searchQuery && !r.clientName.toLowerCase().includes(searchQuery.toLowerCase()) && !r.policyNumber.toLowerCase().includes(searchQuery.toLowerCase())) return false
    if (filterBroker && r.assignedBroker !== filterBroker) return false
    if (filterSla && r.slaStatus !== filterSla) return false
    return true
  })

  const totalActive = renewals.length
  const atRiskCount = renewals.filter((r) => r.slaStatus === 'at-risk').length
  const overdueCount = renewals.filter((r) => r.slaStatus === 'overdue').length
  const completedCount = renewals.filter((r) => r.currentStage === 'post-bind').length
  const brokers = [...new Set(renewals.map((r) => r.assignedBroker))]

  return (
    <div className="flex-1 p-6 overflow-auto">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-foreground tracking-wide">Renewal Pipeline</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Manage and track commercial insurance renewals</p>
        </div>
        <div className="flex items-center gap-3">
          <Label htmlFor="sample-toggle" className="text-sm text-muted-foreground">Sample Data</Label>
          <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={onToggleSampleData} />
        </div>
      </div>

      {overdueCount > 0 && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
          <FiAlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span className="text-sm text-red-800 font-medium">{overdueCount} renewal{overdueCount > 1 ? 's' : ''} overdue -- immediate attention required</span>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <Card className="border-border/30">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Active Renewals</p>
            <p className="text-2xl font-serif font-semibold mt-1">{totalActive}</p>
          </CardContent>
        </Card>
        <Card className="border-border/30">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">At Risk</p>
            <p className="text-2xl font-serif font-semibold mt-1 text-amber-600">{atRiskCount}</p>
          </CardContent>
        </Card>
        <Card className="border-border/30">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Overdue</p>
            <p className="text-2xl font-serif font-semibold mt-1 text-red-600">{overdueCount}</p>
          </CardContent>
        </Card>
        <Card className="border-border/30">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Completed</p>
            <p className="text-2xl font-serif font-semibold mt-1 text-green-700">{completedCount}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center gap-3 mb-5">
        <div className="relative flex-1 max-w-xs">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by client or policy..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 bg-background border-border/40" />
        </div>
        <select value={filterBroker} onChange={(e) => setFilterBroker(e.target.value)} className="h-9 rounded-md border border-border/40 bg-background px-3 text-sm text-foreground">
          <option value="">All Brokers</option>
          {brokers.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <select value={filterSla} onChange={(e) => setFilterSla(e.target.value)} className="h-9 rounded-md border border-border/40 bg-background px-3 text-sm text-foreground">
          <option value="">All Status</option>
          <option value="on-track">On Track</option>
          <option value="at-risk">At Risk</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      <div className="grid grid-cols-5 gap-3">
        {STAGES.map((stage) => {
          const stageRenewals = filtered.filter((r) => r.currentStage === stage.key)
          return (
            <div key={stage.key} className="min-w-0">
              <div className="flex items-center justify-between mb-2 px-1">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{stage.label}</h3>
                <Badge variant="secondary" className="text-xs">{stageRenewals.length}</Badge>
              </div>
              <ScrollArea className="h-[calc(100vh-380px)]">
                <div className="space-y-2 pr-1">
                  {stageRenewals.length === 0 && (
                    <div className="p-4 text-center text-xs text-muted-foreground bg-muted/30 rounded-lg">No renewals</div>
                  )}
                  {stageRenewals.map((renewal) => (
                    <button
                      key={renewal.id}
                      onClick={() => onSelectRenewal(renewal)}
                      className="w-full text-left p-3 bg-card rounded-lg border border-border/20 hover:border-primary/40 hover:shadow-md transition-all duration-200 group"
                    >
                      <div className="flex items-start justify-between mb-1.5">
                        <h4 className="text-sm font-medium text-foreground truncate pr-2">{renewal.clientName}</h4>
                        <FiChevronRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary flex-shrink-0 mt-0.5" />
                      </div>
                      <p className="text-xs text-muted-foreground mb-1.5">{renewal.policyType}</p>
                      <div className="flex items-center gap-1.5 mb-2">
                        <FiCalendar className="w-3 h-3 text-muted-foreground" />
                        <span className={cn('text-xs font-medium', renewal.daysToExpiry <= 14 ? 'text-red-600' : renewal.daysToExpiry <= 30 ? 'text-amber-600' : 'text-foreground')}>
                          {renewal.daysToExpiry}d to expiry
                        </span>
                      </div>
                      <SlaChip status={renewal.slaStatus} />
                      <div className="flex items-center gap-1.5 mt-2">
                        <FiUser className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground truncate">{renewal.assignedBroker}</span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {Array.isArray(renewal.coverageLines) && renewal.coverageLines.slice(0, 2).map((line) => (
                          <span key={line} className="text-xs bg-secondary/60 text-secondary-foreground px-1.5 py-0.5 rounded">{line}</span>
                        ))}
                        {(renewal.coverageLines?.length ?? 0) > 2 && (
                          <span className="text-xs text-muted-foreground">+{renewal.coverageLines.length - 2}</span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )
        })}
      </div>
    </div>
  )
}
