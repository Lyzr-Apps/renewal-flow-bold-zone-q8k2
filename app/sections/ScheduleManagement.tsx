'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { FiClock, FiPlay, FiPause, FiRefreshCw, FiCheck, FiAlertTriangle, FiActivity } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'
import { getSchedule, getScheduleLogs, pauseSchedule, resumeSchedule, cronToHuman } from '@/lib/scheduler'
import type { Schedule, ExecutionLog } from '@/lib/scheduler'

const SCHEDULE_ID = '69a54df225d4d77f732ffd47'

export default function ScheduleManagement() {
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [logs, setLogs] = useState<ExecutionLog[]>([])
  const [loading, setLoading] = useState(false)
  const [toggling, setToggling] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const loadSchedule = useCallback(async () => {
    setLoading(true)
    try {
      const scheduleResult = await getSchedule(SCHEDULE_ID)
      if (scheduleResult.success && scheduleResult.schedule) {
        setSchedule(scheduleResult.schedule)
      }
      const logsResult = await getScheduleLogs(SCHEDULE_ID)
      if (logsResult.success && Array.isArray(logsResult.executions)) {
        setLogs(logsResult.executions)
      }
    } catch (err) {
      setStatusMessage({ type: 'error', text: 'Failed to load schedule data' })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSchedule()
  }, [loadSchedule])

  const handleToggle = async () => {
    if (!schedule) return
    setToggling(true)
    setStatusMessage(null)
    try {
      if (schedule.is_active) {
        await pauseSchedule(SCHEDULE_ID)
        setStatusMessage({ type: 'success', text: 'Schedule paused successfully' })
      } else {
        await resumeSchedule(SCHEDULE_ID)
        setStatusMessage({ type: 'success', text: 'Schedule activated successfully' })
      }
      await loadSchedule()
    } catch (err) {
      setStatusMessage({ type: 'error', text: 'Failed to toggle schedule' })
    } finally {
      setToggling(false)
    }
  }

  return (
    <div className="flex-1 p-6 overflow-auto">
      <div className="mb-6">
        <h2 className="font-serif text-2xl font-semibold text-foreground tracking-wide">Schedule Management</h2>
        <p className="text-sm text-muted-foreground mt-0.5">Manage automated data gathering schedule</p>
      </div>

      {statusMessage && (
        <div className={cn('mb-4 p-3 rounded-lg flex items-center gap-2 text-sm', statusMessage.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200')}>
          {statusMessage.type === 'success' ? <FiCheck className="w-4 h-4" /> : <FiAlertTriangle className="w-4 h-4" />}
          {statusMessage.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-border/30">
          <CardHeader>
            <CardTitle className="font-serif text-base flex items-center gap-2">
              <FiClock className="w-4 h-4 text-primary" />
              Data Gathering Schedule
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading && !schedule ? (
              <div className="space-y-3">
                <div className="h-4 bg-muted rounded animate-pulse w-3/4" />
                <div className="h-4 bg-muted rounded animate-pulse w-1/2" />
              </div>
            ) : schedule ? (
              <>
                <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-foreground">Schedule Status</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {schedule.is_active ? 'Schedule is currently active' : 'Schedule is currently paused'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={schedule.is_active ? 'default' : 'secondary'} className={cn(schedule.is_active ? 'bg-green-600' : '')}>
                      {schedule.is_active ? 'Active' : 'Paused'}
                    </Badge>
                    <Button
                      size="sm"
                      variant={schedule.is_active ? 'outline' : 'default'}
                      onClick={handleToggle}
                      disabled={toggling}
                    >
                      {toggling ? (
                        <FiRefreshCw className="w-3.5 h-3.5 animate-spin mr-1.5" />
                      ) : schedule.is_active ? (
                        <FiPause className="w-3.5 h-3.5 mr-1.5" />
                      ) : (
                        <FiPlay className="w-3.5 h-3.5 mr-1.5" />
                      )}
                      {schedule.is_active ? 'Pause' : 'Activate'}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-muted/20 rounded-lg">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Frequency</p>
                    <p className="text-sm font-medium mt-1">{schedule.cron_expression ? cronToHuman(schedule.cron_expression) : 'N/A'}</p>
                  </div>
                  <div className="p-3 bg-muted/20 rounded-lg">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Timezone</p>
                    <p className="text-sm font-medium mt-1">{schedule.timezone ?? 'N/A'}</p>
                  </div>
                  <div className="p-3 bg-muted/20 rounded-lg">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Next Run</p>
                    <p className="text-sm font-medium mt-1">{schedule.next_run_time ? new Date(schedule.next_run_time).toLocaleString() : 'N/A'}</p>
                  </div>
                  <div className="p-3 bg-muted/20 rounded-lg">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Last Run</p>
                    <p className="text-sm font-medium mt-1">{schedule.last_run_at ? new Date(schedule.last_run_at).toLocaleString() : 'Never'}</p>
                  </div>
                </div>

                <div className="p-3 bg-muted/20 rounded-lg">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Cron Expression</p>
                  <code className="text-sm font-mono text-foreground">{schedule.cron_expression ?? 'N/A'}</code>
                </div>

                <Button variant="outline" size="sm" onClick={loadSchedule} disabled={loading} className="w-full">
                  <FiRefreshCw className={cn('w-3.5 h-3.5 mr-1.5', loading && 'animate-spin')} />
                  Refresh
                </Button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No schedule data available</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/30">
          <CardHeader>
            <CardTitle className="font-serif text-base flex items-center gap-2">
              <FiActivity className="w-4 h-4 text-primary" />
              Execution History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading && logs.length === 0 ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 bg-muted rounded animate-pulse" />
                ))}
              </div>
            ) : logs.length === 0 ? (
              <div className="text-center py-8">
                <FiClock className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No execution history yet</p>
                <p className="text-xs text-muted-foreground mt-1">Logs will appear after the schedule runs</p>
              </div>
            ) : (
              <ScrollArea className="h-80">
                <div className="space-y-2">
                  {logs.map((log) => (
                    <div key={log.id} className="p-3 bg-muted/20 rounded-lg border border-border/10">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-muted-foreground">
                          {log.executed_at ? new Date(log.executed_at).toLocaleString() : 'Unknown'}
                        </span>
                        <Badge variant={log.success ? 'default' : 'destructive'} className={cn('text-xs', log.success ? 'bg-green-600' : '')}>
                          {log.success ? 'Success' : 'Failed'}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Attempt {log.attempt ?? 1}/{log.max_attempts ?? 1}
                        {log.error_message ? ` -- ${log.error_message}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
