'use client'

import React, { useState, useCallback } from 'react'
import Sidebar from './sections/Sidebar'
import PipelineDashboard from './sections/PipelineDashboard'
import RenewalDetail from './sections/RenewalDetail'
import ReportsSection from './sections/ReportsSection'
import ScheduleManagement from './sections/ScheduleManagement'
import type { ViewType } from './sections/Sidebar'
import type { Renewal } from './sections/PipelineDashboard'

// ---------------------------------------------------------------------------
// ErrorBoundary
// ---------------------------------------------------------------------------
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---------------------------------------------------------------------------
// Sample Renewals
// ---------------------------------------------------------------------------
const SAMPLE_RENEWALS: Renewal[] = [
  {
    id: 'REN-001', clientName: 'Meridian Steel Works', policyNumber: 'POL-2025-4401', policyType: 'Commercial Package',
    expiryDate: '2025-04-15', daysToExpiry: 44, currentStage: 'data-gathering', slaStatus: 'on-track',
    assignedBroker: 'Sarah Mitchell', coverageLines: ['General Liability', 'Property', 'Auto'], lastActivity: '2 hours ago',
  },
  {
    id: 'REN-002', clientName: 'Pacific Coast Logistics', policyNumber: 'POL-2025-4402', policyType: 'Fleet & Cargo',
    expiryDate: '2025-03-28', daysToExpiry: 26, currentStage: 'analysis', slaStatus: 'on-track',
    assignedBroker: 'James Porter', coverageLines: ['Commercial Auto', 'Cargo', 'Umbrella'], lastActivity: '1 day ago',
  },
  {
    id: 'REN-003', clientName: 'Summit Healthcare Group', policyNumber: 'POL-2025-4403', policyType: 'Professional Liability',
    expiryDate: '2025-03-18', daysToExpiry: 16, currentStage: 'strategy', slaStatus: 'at-risk',
    assignedBroker: 'Sarah Mitchell', coverageLines: ['Professional Liability', 'D&O', 'Cyber'], lastActivity: '3 days ago',
  },
  {
    id: 'REN-004', clientName: 'Greenfield Manufacturing', policyNumber: 'POL-2025-4404', policyType: 'Workers Comp',
    expiryDate: '2025-04-01', daysToExpiry: 30, currentStage: 'quoting', slaStatus: 'on-track',
    assignedBroker: 'David Chen', coverageLines: ['Workers Comp', 'General Liability', 'Equipment'], lastActivity: '5 hours ago',
  },
  {
    id: 'REN-005', clientName: 'Atlas Real Estate Holdings', policyNumber: 'POL-2025-4405', policyType: 'Property & Casualty',
    expiryDate: '2025-03-10', daysToExpiry: 8, currentStage: 'quoting', slaStatus: 'overdue',
    assignedBroker: 'James Porter', coverageLines: ['Property', 'General Liability', 'Umbrella', 'Earthquake'], lastActivity: '2 days ago',
  },
  {
    id: 'REN-006', clientName: 'Bayshore Restaurant Group', policyNumber: 'POL-2025-4406', policyType: 'Commercial Package',
    expiryDate: '2025-04-20', daysToExpiry: 49, currentStage: 'data-gathering', slaStatus: 'on-track',
    assignedBroker: 'Maria Garcia', coverageLines: ['General Liability', 'Liquor Liability', 'Property'], lastActivity: '1 hour ago',
  },
  {
    id: 'REN-007', clientName: 'TechVenture Solutions', policyNumber: 'POL-2025-4407', policyType: 'Tech E&O / Cyber',
    expiryDate: '2025-03-22', daysToExpiry: 20, currentStage: 'analysis', slaStatus: 'at-risk',
    assignedBroker: 'David Chen', coverageLines: ['E&O', 'Cyber', 'D&O', 'EPL'], lastActivity: '6 hours ago',
  },
  {
    id: 'REN-008', clientName: 'Evergreen Construction', policyNumber: 'POL-2025-4408', policyType: 'Contractors Package',
    expiryDate: '2025-05-01', daysToExpiry: 60, currentStage: 'data-gathering', slaStatus: 'on-track',
    assignedBroker: 'Maria Garcia', coverageLines: ['General Liability', 'Builders Risk', 'Umbrella'], lastActivity: '4 hours ago',
  },
  {
    id: 'REN-009', clientName: 'Horizon Financial Advisors', policyNumber: 'POL-2025-4409', policyType: 'Professional Liability',
    expiryDate: '2025-03-15', daysToExpiry: 13, currentStage: 'strategy', slaStatus: 'overdue',
    assignedBroker: 'Sarah Mitchell', coverageLines: ['Professional Liability', 'Cyber', 'Fidelity Bond'], lastActivity: '4 days ago',
  },
  {
    id: 'REN-010', clientName: 'Coastline Hospitality Inc', policyNumber: 'POL-2025-4410', policyType: 'Hospitality Package',
    expiryDate: '2025-06-01', daysToExpiry: 91, currentStage: 'post-bind', slaStatus: 'on-track',
    assignedBroker: 'James Porter', coverageLines: ['General Liability', 'Property', 'Liquor', 'Workers Comp'], lastActivity: '1 day ago',
  },
]

// ---------------------------------------------------------------------------
// Settings view
// ---------------------------------------------------------------------------
function SettingsView() {
  return (
    <div className="flex-1 p-6 overflow-auto">
      <h2 className="font-serif text-2xl font-semibold text-foreground tracking-wide mb-2">Settings</h2>
      <p className="text-sm text-muted-foreground mb-6">Platform configuration and preferences</p>
      <div className="max-w-lg space-y-4">
        <div className="p-4 bg-card rounded-lg border border-border/30">
          <h3 className="text-sm font-medium mb-1">Notification Preferences</h3>
          <p className="text-xs text-muted-foreground">Email alerts for overdue renewals and SLA breaches are enabled by default.</p>
        </div>
        <div className="p-4 bg-card rounded-lg border border-border/30">
          <h3 className="text-sm font-medium mb-1">SLA Thresholds</h3>
          <p className="text-xs text-muted-foreground">At-risk: 30 days before expiry. Overdue: 14 days before expiry.</p>
        </div>
        <div className="p-4 bg-card rounded-lg border border-border/30">
          <h3 className="text-sm font-medium mb-1">Data Retention</h3>
          <p className="text-xs text-muted-foreground">All renewal data and documents are retained for 7 years per compliance requirements.</p>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Page (main composition)
// ---------------------------------------------------------------------------
export default function Page() {
  const [currentView, setCurrentView] = useState<ViewType>('dashboard')
  const [selectedRenewal, setSelectedRenewal] = useState<Renewal | null>(null)
  const [renewals, setRenewals] = useState<Renewal[]>([])
  const [showSampleData, setShowSampleData] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const displayedRenewals = showSampleData ? SAMPLE_RENEWALS : renewals

  const overdueCount = displayedRenewals.filter((r) => r.slaStatus === 'overdue').length

  const handleSelectRenewal = useCallback((renewal: Renewal) => {
    setSelectedRenewal(renewal)
    setCurrentView('renewal-detail')
  }, [])

  const handleBack = useCallback(() => {
    setCurrentView('dashboard')
    setSelectedRenewal(null)
  }, [])

  const handleUpdateRenewal = useCallback((updated: Renewal) => {
    setSelectedRenewal(updated)
    if (showSampleData) return
    setRenewals((prev) =>
      prev.map((r) => (r.id === updated.id ? updated : r))
    )
  }, [showSampleData])

  const handleNavigate = useCallback((view: ViewType) => {
    if (view !== 'renewal-detail') {
      setSelectedRenewal(null)
    }
    setCurrentView(view)
  }, [])

  const handleToggleSampleData = useCallback((val: boolean) => {
    setShowSampleData(val)
    if (!val) {
      setSelectedRenewal(null)
      setCurrentView('dashboard')
    }
  }, [])

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        <Sidebar
          currentView={currentView}
          onNavigate={handleNavigate}
          activeAgentId={activeAgentId}
          overdueCount={overdueCount}
        />

        {currentView === 'dashboard' && (
          <PipelineDashboard
            renewals={displayedRenewals}
            onSelectRenewal={handleSelectRenewal}
            showSampleData={showSampleData}
            onToggleSampleData={handleToggleSampleData}
          />
        )}

        {currentView === 'renewal-detail' && selectedRenewal && (
          <RenewalDetail
            renewal={selectedRenewal}
            onBack={handleBack}
            onUpdateRenewal={handleUpdateRenewal}
            activeAgentId={activeAgentId}
            onSetActiveAgent={setActiveAgentId}
          />
        )}

        {currentView === 'renewal-detail' && !selectedRenewal && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <p className="text-muted-foreground text-sm">No renewal selected</p>
              <button onClick={() => setCurrentView('dashboard')} className="mt-2 text-sm text-primary underline">Return to Dashboard</button>
            </div>
          </div>
        )}

        {currentView === 'reports' && (
          <ReportsSection
            renewals={displayedRenewals}
            onSelectRenewal={handleSelectRenewal}
          />
        )}

        {currentView === 'schedule' && <ScheduleManagement />}

        {currentView === 'settings' && <SettingsView />}
      </div>
    </ErrorBoundary>
  )
}
