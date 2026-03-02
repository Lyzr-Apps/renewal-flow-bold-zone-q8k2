'use client'

import React, { useState } from 'react'
import { FiBarChart2, FiTrendingUp, FiCalendar, FiUser, FiChevronDown, FiChevronRight } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

import type { Renewal } from './PipelineDashboard'

interface ReportsSectionProps {
  renewals: Renewal[]
  onSelectRenewal: (renewal: Renewal) => void
}

const STAGE_LABELS: Record<string, string> = {
  'data-gathering': 'Data Gathering',
  'analysis': 'Analysis',
  'strategy': 'Strategy',
  'quoting': 'Quoting',
  'post-bind': 'Post-Bind',
}

const SLA_LABELS: Record<string, string> = {
  'on-track': 'On Track',
  'at-risk': 'At Risk',
  'overdue': 'Overdue',
}

export default function ReportsSection({ renewals, onSelectRenewal }: ReportsSectionProps) {
  const [sortField, setSortField] = useState<'clientName' | 'daysToExpiry' | 'currentStage'>('daysToExpiry')
  const [sortAsc, setSortAsc] = useState(true)

  const totalRenewals = renewals.length
  const completedCount = renewals.filter((r) => r.currentStage === 'post-bind').length
  const slaCompliance = totalRenewals > 0 ? Math.round((renewals.filter((r) => r.slaStatus === 'on-track').length / totalRenewals) * 100) : 0
  const avgDaysToExpiry = totalRenewals > 0 ? Math.round(renewals.reduce((sum, r) => sum + r.daysToExpiry, 0) / totalRenewals) : 0

  const brokerStats = renewals.reduce<Record<string, number>>((acc, r) => {
    acc[r.assignedBroker] = (acc[r.assignedBroker] ?? 0) + 1
    return acc
  }, {})

  const sorted = [...renewals].sort((a, b) => {
    let cmp = 0
    if (sortField === 'clientName') cmp = a.clientName.localeCompare(b.clientName)
    else if (sortField === 'daysToExpiry') cmp = a.daysToExpiry - b.daysToExpiry
    else if (sortField === 'currentStage') {
      const order = ['data-gathering', 'analysis', 'strategy', 'quoting', 'post-bind']
      cmp = order.indexOf(a.currentStage) - order.indexOf(b.currentStage)
    }
    return sortAsc ? cmp : -cmp
  })

  const handleSort = (field: typeof sortField) => {
    if (sortField === field) setSortAsc((prev) => !prev)
    else { setSortField(field); setSortAsc(true) }
  }

  const SortIndicator = ({ field }: { field: typeof sortField }) => (
    sortField === field ? (sortAsc ? <FiChevronDown className="w-3 h-3 inline ml-1" /> : <FiChevronRight className="w-3 h-3 inline ml-1 rotate-180" />) : null
  )

  return (
    <div className="flex-1 p-6 overflow-auto">
      <div className="mb-6">
        <h2 className="font-serif text-2xl font-semibold text-foreground tracking-wide">Reports & Analytics</h2>
        <p className="text-sm text-muted-foreground mt-0.5">Portfolio performance overview</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card className="border-border/30">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <FiCalendar className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground uppercase tracking-wider">Avg Days to Expiry</span>
            </div>
            <p className="text-2xl font-serif font-semibold">{avgDaysToExpiry}</p>
          </CardContent>
        </Card>
        <Card className="border-border/30">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <FiTrendingUp className="w-4 h-4 text-green-600" />
              <span className="text-xs text-muted-foreground uppercase tracking-wider">SLA Compliance</span>
            </div>
            <p className="text-2xl font-serif font-semibold">{slaCompliance}%</p>
          </CardContent>
        </Card>
        <Card className="border-border/30">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <FiBarChart2 className="w-4 h-4 text-accent" />
              <span className="text-xs text-muted-foreground uppercase tracking-wider">Completed</span>
            </div>
            <p className="text-2xl font-serif font-semibold">{completedCount} <span className="text-sm font-sans font-normal text-muted-foreground">/ {totalRenewals}</span></p>
          </CardContent>
        </Card>
        <Card className="border-border/30">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <FiUser className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground uppercase tracking-wider">Active Brokers</span>
            </div>
            <p className="text-2xl font-serif font-semibold">{Object.keys(brokerStats).length}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/30 mb-6">
        <CardHeader className="pb-2">
          <CardTitle className="font-serif text-base">Broker Utilization</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {Object.entries(brokerStats).map(([broker, count]) => (
              <div key={broker} className="flex items-center gap-3">
                <span className="text-sm text-foreground w-40 truncate">{broker}</span>
                <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(count / totalRenewals) * 100}%` }} />
                </div>
                <span className="text-xs text-muted-foreground w-8 text-right">{count}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/30">
        <CardHeader className="pb-2">
          <CardTitle className="font-serif text-base">All Renewals</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/30">
                  <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer" onClick={() => handleSort('clientName')}>Client <SortIndicator field="clientName" /></th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Policy</th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer" onClick={() => handleSort('currentStage')}>Stage <SortIndicator field="currentStage" /></th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer" onClick={() => handleSort('daysToExpiry')}>Expiry <SortIndicator field="daysToExpiry" /></th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">SLA</th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Broker</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => (
                  <tr key={r.id} className="border-b border-border/10 hover:bg-muted/30 cursor-pointer transition-colors" onClick={() => onSelectRenewal(r)}>
                    <td className="py-2.5 px-3 font-medium text-foreground">{r.clientName}</td>
                    <td className="py-2.5 px-3 text-muted-foreground">{r.policyNumber}</td>
                    <td className="py-2.5 px-3"><Badge variant="secondary" className="text-xs">{STAGE_LABELS[r.currentStage] ?? r.currentStage}</Badge></td>
                    <td className={cn('py-2.5 px-3 font-medium', r.daysToExpiry <= 14 ? 'text-red-600' : r.daysToExpiry <= 30 ? 'text-amber-600' : 'text-foreground')}>{r.daysToExpiry}d</td>
                    <td className="py-2.5 px-3">
                      <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border',
                        r.slaStatus === 'on-track' ? 'bg-green-100 text-green-800 border-green-200' :
                        r.slaStatus === 'at-risk' ? 'bg-amber-100 text-amber-800 border-amber-200' :
                        'bg-red-100 text-red-800 border-red-200'
                      )}>{SLA_LABELS[r.slaStatus] ?? r.slaStatus}</span>
                    </td>
                    <td className="py-2.5 px-3 text-muted-foreground">{r.assignedBroker}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
