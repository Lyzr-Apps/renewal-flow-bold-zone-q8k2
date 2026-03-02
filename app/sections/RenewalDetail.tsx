'use client'

import React, { useState, useRef } from 'react'
import {
  FiArrowLeft, FiUpload, FiDownload, FiCheck, FiAlertTriangle,
  FiAlertCircle, FiMail, FiStar,
  FiFileText, FiRefreshCw, FiX, FiActivity, FiBookOpen
} from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { callAIAgent, uploadFiles } from '@/lib/aiAgent'

import type { Renewal } from './PipelineDashboard'

interface RenewalDetailProps {
  renewal: Renewal
  onBack: () => void
  onUpdateRenewal: (updated: Renewal) => void
  activeAgentId: string | null
  onSetActiveAgent: (id: string | null) => void
}

const AGENT_IDS = {
  dataGathering: '69a54de6ae9567a35bcd6215',
  analysis: '69a54de6825f3e4107229fe2',
  strategy: '69a54de6cbef6f6e657b7e7b',
  quoteComparison: '69a54de734e68268d652ac3c',
  postBind: '69a54de7825f3e4107229fe4',
}

const STAGES = ['data-gathering', 'analysis', 'strategy', 'quoting', 'post-bind']
const STAGE_LABELS: Record<string, string> = {
  'data-gathering': 'Data Gathering',
  'analysis': 'Analysis',
  'strategy': 'Strategy',
  'quoting': 'Quoting',
  'post-bind': 'Post-Bind',
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

export default function RenewalDetail({ renewal, onBack, onUpdateRenewal, activeAgentId, onSetActiveAgent }: RenewalDetailProps) {
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showAuditTrail, setShowAuditTrail] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Data Gathering form
  const [dgForm, setDgForm] = useState({ clientEmail: '', message: '', uploadedFiles: [] as string[] })
  // Quote form
  const [quoteForm, setQuoteForm] = useState({ carrierName: '', premium: '', deductible: '', coverageLimit: '', terms: '', exclusions: '' })
  // Post-bind form
  const [pbForm, setPbForm] = useState({ stakeholderEmails: '', selectedCarrier: '', boundPremium: '', effectiveDates: '' })

  const currentStageIndex = STAGES.indexOf(renewal.currentStage)

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    setLoading('upload')
    setError(null)
    try {
      const fileArray = Array.from(files)
      const uploadResult = await uploadFiles(fileArray)
      if (uploadResult?.asset_ids) {
        setDgForm(prev => ({ ...prev, uploadedFiles: [...prev.uploadedFiles, ...uploadResult.asset_ids] }))
      }
    } catch {
      setError('File upload failed. Please try again.')
    } finally {
      setLoading(null)
    }
  }

  const callAgent = async (agentId: string, message: string, stageKey: string, assets?: string[]) => {
    setLoading(agentId)
    setError(null)
    onSetActiveAgent(agentId)
    try {
      const result = await callAIAgent(message, agentId, assets ? { assets } : undefined)
      if (result?.success && result?.response?.result) {
        const data = result.response.result
        const files = Array.isArray(result?.module_outputs?.artifact_files) ? result.module_outputs.artifact_files : []
        const updated = { ...renewal }
        if (stageKey === 'dataGathering') updated.dataGatheringResult = { ...data, _files: files }
        if (stageKey === 'analysis') updated.analysisResult = { ...data, _files: files }
        if (stageKey === 'strategy') updated.strategyResult = { ...data, _files: files }
        if (stageKey === 'quoteComparison') updated.quoteComparisonResult = { ...data, _files: files }
        if (stageKey === 'postBind') updated.postBindResult = { ...data, _files: files }
        onUpdateRenewal(updated)
      } else {
        setError('Agent returned an unexpected response. Please retry.')
      }
    } catch {
      setError('Agent call failed. Please try again.')
    } finally {
      setLoading(null)
      onSetActiveAgent(null)
    }
  }

  const dg = renewal.dataGatheringResult
  const an = renewal.analysisResult
  const st = renewal.strategyResult
  const qc = renewal.quoteComparisonResult
  const pb = renewal.postBindResult

  return (
    <div className="flex-1 flex overflow-hidden">
      <div className={cn('flex-1 flex flex-col overflow-hidden', showAuditTrail && 'mr-0')}>
        {/* Header */}
        <div className="px-6 pt-5 pb-3 border-b border-border/30">
          <div className="flex items-center gap-3 mb-3">
            <Button variant="ghost" size="sm" onClick={onBack}><FiArrowLeft className="w-4 h-4 mr-1" /> Back</Button>
            <Separator orientation="vertical" className="h-5" />
            <h2 className="font-serif text-xl font-semibold">{renewal.clientName}</h2>
            <Badge variant="secondary" className="text-xs">{renewal.policyNumber}</Badge>
            <Badge variant="secondary" className="text-xs">{renewal.policyType}</Badge>
            <div className="ml-auto flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowAuditTrail(!showAuditTrail)}>
                <FiBookOpen className="w-3.5 h-3.5 mr-1" /> Audit Trail
              </Button>
            </div>
          </div>
          {/* Stage progress */}
          <div className="flex items-center gap-1">
            {STAGES.map((stage, idx) => (
              <React.Fragment key={stage}>
                <div className={cn('flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors',
                  idx <= currentStageIndex ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                )}>
                  {idx < currentStageIndex && <FiCheck className="w-3 h-3" />}
                  {STAGE_LABELS[stage]}
                </div>
                {idx < STAGES.length - 1 && <div className={cn('flex-1 h-0.5 rounded', idx < currentStageIndex ? 'bg-primary' : 'bg-muted')} />}
              </React.Fragment>
            ))}
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-3 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-800">
            <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
            <button onClick={() => setError(null)} className="ml-auto"><FiX className="w-4 h-4" /></button>
          </div>
        )}

        {/* Tabs */}
        <ScrollArea className="flex-1">
          <div className="px-6 py-4">
            <Tabs defaultValue="data-gathering">
              <TabsList className="mb-4">
                <TabsTrigger value="data-gathering">Data Gathering</TabsTrigger>
                <TabsTrigger value="analysis">Analysis</TabsTrigger>
                <TabsTrigger value="strategy">Strategy</TabsTrigger>
                <TabsTrigger value="quoting">Quoting</TabsTrigger>
                <TabsTrigger value="post-bind">Post-Bind</TabsTrigger>
              </TabsList>

              {/* DATA GATHERING TAB */}
              <TabsContent value="data-gathering" className="space-y-4">
                {!dg ? (
                  <Card className="border-border/30">
                    <CardContent className="p-6 space-y-4">
                      <div className="text-center mb-4">
                        <FiMail className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground">Initiate data gathering to request information from the client</p>
                      </div>
                      <div className="grid grid-cols-1 gap-3">
                        <div><Label>Client Email</Label><Input placeholder="client@example.com" type="email" value={dgForm.clientEmail} onChange={(e) => setDgForm(prev => ({ ...prev, clientEmail: e.target.value }))} /></div>
                        <div><Label>Data Request Message</Label><Textarea placeholder="Describe what data is needed..." value={dgForm.message} onChange={(e) => setDgForm(prev => ({ ...prev, message: e.target.value }))} rows={3} /></div>
                      </div>
                      <div className="border-2 border-dashed border-border/40 rounded-lg p-4 text-center">
                        <FiUpload className="w-5 h-5 text-muted-foreground mx-auto mb-1" />
                        <p className="text-xs text-muted-foreground mb-2">Upload .xlsx, .csv, .pdf, .msg files</p>
                        <input ref={fileInputRef} type="file" accept=".xlsx,.csv,.pdf,.msg" multiple className="hidden" onChange={handleFileUpload} />
                        <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={loading === 'upload'}>
                          {loading === 'upload' ? <><FiRefreshCw className="w-3.5 h-3.5 animate-spin mr-1" /> Uploading...</> : 'Choose Files'}
                        </Button>
                        {dgForm.uploadedFiles.length > 0 && <p className="text-xs text-green-700 mt-2">{dgForm.uploadedFiles.length} file(s) uploaded</p>}
                      </div>
                      <Button className="w-full" disabled={loading === AGENT_IDS.dataGathering} onClick={() => {
                        const msg = `Gather renewal data for ${renewal.clientName} (${renewal.policyNumber}). Coverage lines: ${renewal.coverageLines?.join(', ') ?? 'N/A'}. Expiry: ${renewal.expiryDate}. Client email: ${dgForm.clientEmail || 'not provided'}. ${dgForm.message}`
                        callAgent(AGENT_IDS.dataGathering, msg, 'dataGathering', dgForm.uploadedFiles.length > 0 ? dgForm.uploadedFiles : undefined)
                      }}>
                        {loading === AGENT_IDS.dataGathering ? <><FiRefreshCw className="w-4 h-4 animate-spin mr-2" /> Gathering Data...</> : 'Initiate Data Gathering'}
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    <Card className="border-border/30">
                      <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Summary</CardTitle></CardHeader>
                      <CardContent>{renderMarkdown(dg?.summary ?? '')}</CardContent>
                    </Card>
                    {typeof dg?.completeness_score === 'number' && (
                      <Card className="border-border/30">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium">Completeness Score</span>
                            <span className="text-lg font-serif font-semibold">{dg.completeness_score}%</span>
                          </div>
                          <Progress value={dg.completeness_score} className="h-2" />
                        </CardContent>
                      </Card>
                    )}
                    {Array.isArray(dg?.coverage_lines) && dg.coverage_lines.length > 0 && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Coverage Line Completeness</CardTitle></CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {dg.coverage_lines.map((cl: any, i: number) => (
                              <div key={i} className="p-3 bg-muted/20 rounded-lg">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-sm font-medium">{cl?.line_name ?? 'Unknown'}</span>
                                  <div className="flex items-center gap-2">
                                    <Badge variant="secondary" className="text-xs">{cl?.status ?? 'N/A'}</Badge>
                                    <span className="text-sm font-medium">{cl?.completeness_pct ?? 0}%</span>
                                  </div>
                                </div>
                                <Progress value={cl?.completeness_pct ?? 0} className="h-1.5 mb-2" />
                                {Array.isArray(cl?.missing_items) && cl.missing_items.length > 0 && (
                                  <div className="mt-1">
                                    <span className="text-xs text-muted-foreground">Missing: </span>
                                    {cl.missing_items.map((item: string, j: number) => (
                                      <Badge key={j} variant="outline" className="text-xs mr-1 mb-1">{item}</Badge>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}
                    {Array.isArray(dg?.data_gaps) && dg.data_gaps.length > 0 && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Data Gaps</CardTitle></CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            {dg.data_gaps.map((gap: any, i: number) => (
                              <div key={i} className="flex items-start gap-3 p-2 bg-muted/20 rounded">
                                <FiAlertTriangle className={cn('w-4 h-4 flex-shrink-0 mt-0.5', gap?.severity === 'high' ? 'text-red-500' : gap?.severity === 'medium' ? 'text-amber-500' : 'text-muted-foreground')} />
                                <div>
                                  <p className="text-sm font-medium">{gap?.field ?? ''} <Badge variant="outline" className="text-xs ml-1">{gap?.coverage_line ?? ''}</Badge></p>
                                  <p className="text-xs text-muted-foreground">{gap?.description ?? ''}</p>
                                </div>
                                <Badge variant={gap?.severity === 'high' ? 'destructive' : 'secondary'} className="text-xs ml-auto flex-shrink-0">{gap?.severity ?? 'N/A'}</Badge>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}
                    {Array.isArray(dg?.claims_history) && dg.claims_history.length > 0 && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Claims History</CardTitle></CardHeader>
                        <CardContent>
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead><tr className="border-b border-border/30">
                                <th className="text-left py-2 px-2 text-xs font-semibold text-muted-foreground">Date</th>
                                <th className="text-left py-2 px-2 text-xs font-semibold text-muted-foreground">Type</th>
                                <th className="text-left py-2 px-2 text-xs font-semibold text-muted-foreground">Amount</th>
                                <th className="text-left py-2 px-2 text-xs font-semibold text-muted-foreground">Status</th>
                                <th className="text-left py-2 px-2 text-xs font-semibold text-muted-foreground">Description</th>
                              </tr></thead>
                              <tbody>
                                {dg.claims_history.map((claim: any, i: number) => (
                                  <tr key={i} className="border-b border-border/10">
                                    <td className="py-2 px-2 text-muted-foreground">{claim?.date ?? ''}</td>
                                    <td className="py-2 px-2">{claim?.type ?? ''}</td>
                                    <td className="py-2 px-2 font-medium">{claim?.amount ?? ''}</td>
                                    <td className="py-2 px-2"><Badge variant="secondary" className="text-xs">{claim?.status ?? ''}</Badge></td>
                                    <td className="py-2 px-2 text-muted-foreground">{claim?.description ?? ''}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                    {dg?.follow_up_needed && dg?.follow_up_email && (
                      <Card className="border-border/30 border-amber-200">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base flex items-center gap-2"><FiMail className="w-4 h-4 text-amber-600" /> Follow-Up Email Draft</CardTitle></CardHeader>
                        <CardContent className="space-y-2">
                          <p className="text-xs text-muted-foreground">To: {dg.follow_up_email?.recipient ?? ''}</p>
                          <p className="text-sm font-medium">{dg.follow_up_email?.subject ?? ''}</p>
                          <div className="p-3 bg-muted/20 rounded text-sm">{renderMarkdown(dg.follow_up_email?.body ?? '')}</div>
                        </CardContent>
                      </Card>
                    )}
                    {dg?.data_request_email && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Data Request Email Sent</CardTitle></CardHeader>
                        <CardContent className="space-y-1">
                          <p className="text-xs text-muted-foreground">To: {dg.data_request_email?.recipient ?? ''}</p>
                          <p className="text-sm font-medium">{dg.data_request_email?.subject ?? ''}</p>
                          <div className="p-3 bg-muted/20 rounded text-sm mt-2">{renderMarkdown(dg.data_request_email?.body ?? '')}</div>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}
              </TabsContent>

              {/* ANALYSIS TAB */}
              <TabsContent value="analysis" className="space-y-4">
                {!an ? (
                  <Card className="border-border/30">
                    <CardContent className="p-6 text-center">
                      <FiActivity className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground mb-4">Run exposure and market analysis for this renewal</p>
                      <Button disabled={loading === AGENT_IDS.analysis} onClick={() => {
                        const msg = `Analyze renewal for ${renewal.clientName} (${renewal.policyNumber}). Coverage: ${renewal.coverageLines?.join(', ') ?? 'N/A'}. Policy type: ${renewal.policyType}.`
                        callAgent(AGENT_IDS.analysis, msg, 'analysis')
                      }}>
                        {loading === AGENT_IDS.analysis ? <><FiRefreshCw className="w-4 h-4 animate-spin mr-2" /> Analyzing...</> : 'Run Analysis'}
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-lg font-semibold">Analysis Results</h3>
                      {Array.isArray(an?._files) && an._files.length > 0 && (
                        <a href={an._files[0]?.file_url} target="_blank" rel="noopener noreferrer">
                          <Button variant="outline" size="sm"><FiDownload className="w-3.5 h-3.5 mr-1" /> Download PDF</Button>
                        </a>
                      )}
                    </div>
                    <Card className="border-border/30"><CardHeader className="pb-2"><CardTitle className="font-serif text-base">Summary</CardTitle></CardHeader><CardContent>{renderMarkdown(an?.summary ?? '')}</CardContent></Card>
                    {Array.isArray(an?.exposure_analysis) && an.exposure_analysis.length > 0 && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Exposure Analysis</CardTitle></CardHeader>
                        <CardContent><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border/30">
                          <th className="text-left py-2 px-2 text-xs font-semibold text-muted-foreground">Coverage</th>
                          <th className="text-left py-2 px-2 text-xs font-semibold text-muted-foreground">Prior</th>
                          <th className="text-left py-2 px-2 text-xs font-semibold text-muted-foreground">Current</th>
                          <th className="text-left py-2 px-2 text-xs font-semibold text-muted-foreground">Change</th>
                          <th className="text-left py-2 px-2 text-xs font-semibold text-muted-foreground">Driver</th>
                        </tr></thead><tbody>
                          {an.exposure_analysis.map((e: any, i: number) => (
                            <tr key={i} className="border-b border-border/10"><td className="py-2 px-2 font-medium">{e?.coverage_line ?? ''}</td><td className="py-2 px-2">{e?.prior_exposure ?? ''}</td><td className="py-2 px-2">{e?.current_exposure ?? ''}</td><td className="py-2 px-2 font-medium">{e?.change_pct ?? ''}</td><td className="py-2 px-2 text-muted-foreground">{e?.driver ?? ''}</td></tr>
                          ))}
                        </tbody></table></div></CardContent>
                      </Card>
                    )}
                    {Array.isArray(an?.market_benchmarks) && an.market_benchmarks.length > 0 && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Market Benchmarks</CardTitle></CardHeader>
                        <CardContent><div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {an.market_benchmarks.map((mb: any, i: number) => (
                            <div key={i} className="p-3 bg-muted/20 rounded-lg">
                              <p className="text-sm font-medium mb-1">{mb?.coverage_line ?? ''}</p>
                              <p className="text-xs text-muted-foreground mb-1">Trend: {mb?.market_trend ?? 'N/A'}</p>
                              <p className="text-xs">Rate Range: <span className="font-medium">{mb?.rate_range_low ?? ''} - {mb?.rate_range_high ?? ''}</span></p>
                              {mb?.market_context && <p className="text-xs text-muted-foreground mt-1">{mb.market_context}</p>}
                            </div>
                          ))}
                        </div></CardContent>
                      </Card>
                    )}
                    {an?.loss_impact && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Loss Impact</CardTitle></CardHeader>
                        <CardContent><div className="grid grid-cols-2 gap-3">
                          <div className="p-3 bg-muted/20 rounded-lg"><p className="text-xs text-muted-foreground">Loss Ratio</p><p className="text-sm font-medium">{an.loss_impact?.loss_ratio ?? 'N/A'}</p></div>
                          <div className="p-3 bg-muted/20 rounded-lg"><p className="text-xs text-muted-foreground">Trend</p><p className="text-sm font-medium">{an.loss_impact?.trend ?? 'N/A'}</p></div>
                          <div className="p-3 bg-muted/20 rounded-lg col-span-2"><p className="text-xs text-muted-foreground">Impact Assessment</p><p className="text-sm mt-1">{an.loss_impact?.impact_assessment ?? ''}</p></div>
                          <div className="p-3 bg-muted/20 rounded-lg col-span-2"><p className="text-xs text-muted-foreground">Carrier Likely Response</p><p className="text-sm mt-1">{an.loss_impact?.carrier_likely_response ?? ''}</p></div>
                        </div></CardContent>
                      </Card>
                    )}
                    {an?.pricing_outlook && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Pricing Outlook</CardTitle></CardHeader>
                        <CardContent><div className="grid grid-cols-3 gap-3">
                          <div className="p-3 bg-green-50 rounded-lg text-center"><p className="text-xs text-green-700">Best Case</p><p className="text-lg font-serif font-semibold text-green-800">{an.pricing_outlook?.best_case ?? 'N/A'}</p></div>
                          <div className="p-3 bg-amber-50 rounded-lg text-center"><p className="text-xs text-amber-700">Expected</p><p className="text-lg font-serif font-semibold text-amber-800">{an.pricing_outlook?.expected ?? 'N/A'}</p></div>
                          <div className="p-3 bg-red-50 rounded-lg text-center"><p className="text-xs text-red-700">Worst Case</p><p className="text-lg font-serif font-semibold text-red-800">{an.pricing_outlook?.worst_case ?? 'N/A'}</p></div>
                        </div><p className="text-xs text-muted-foreground mt-2">Confidence: {an.pricing_outlook?.confidence_level ?? 'N/A'}</p></CardContent>
                      </Card>
                    )}
                    {Array.isArray(an?.savings_opportunities) && an.savings_opportunities.length > 0 && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Savings Opportunities</CardTitle></CardHeader>
                        <CardContent><div className="space-y-3">
                          {an.savings_opportunities.map((s: any, i: number) => (
                            <div key={i} className="p-3 bg-muted/20 rounded-lg">
                              <div className="flex items-center justify-between mb-1"><p className="text-sm font-medium">{s?.opportunity ?? ''}</p><Badge className="text-xs bg-green-100 text-green-800 border-green-200">{s?.estimated_savings ?? ''}</Badge></div>
                              <p className="text-xs text-muted-foreground">{s?.implementation ?? ''}</p>
                              {s?.risk_tradeoff && <p className="text-xs text-amber-700 mt-1">Risk: {s.risk_tradeoff}</p>}
                            </div>
                          ))}
                        </div></CardContent>
                      </Card>
                    )}
                    {Array.isArray(an?.recommendations) && an.recommendations.length > 0 && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Recommendations</CardTitle></CardHeader>
                        <CardContent><ul className="space-y-1">{an.recommendations.map((r: string, i: number) => <li key={i} className="text-sm flex items-start gap-2"><FiCheck className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />{r}</li>)}</ul></CardContent>
                      </Card>
                    )}
                  </div>
                )}
              </TabsContent>

              {/* STRATEGY TAB */}
              <TabsContent value="strategy" className="space-y-4">
                {!st ? (
                  <Card className="border-border/30"><CardContent className="p-6 text-center">
                    <FiStar className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground mb-4">Generate carrier strategy and placement recommendations</p>
                    <Button disabled={loading === AGENT_IDS.strategy} onClick={() => {
                      const msg = `Generate placement strategy for ${renewal.clientName} (${renewal.policyNumber}). Coverage: ${renewal.coverageLines?.join(', ') ?? 'N/A'}. Policy: ${renewal.policyType}.`
                      callAgent(AGENT_IDS.strategy, msg, 'strategy')
                    }}>
                      {loading === AGENT_IDS.strategy ? <><FiRefreshCw className="w-4 h-4 animate-spin mr-2" /> Generating...</> : 'Generate Strategy'}
                    </Button>
                  </CardContent></Card>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-lg font-semibold">Strategy Results</h3>
                      {Array.isArray(st?._files) && st._files.length > 0 && (
                        <a href={st._files[0]?.file_url} target="_blank" rel="noopener noreferrer"><Button variant="outline" size="sm"><FiDownload className="w-3.5 h-3.5 mr-1" /> Download PDF</Button></a>
                      )}
                    </div>
                    <Card className="border-border/30"><CardHeader className="pb-2"><CardTitle className="font-serif text-base">Summary</CardTitle></CardHeader><CardContent>{renderMarkdown(st?.summary ?? '')}</CardContent></Card>
                    {Array.isArray(st?.carrier_recommendations) && st.carrier_recommendations.length > 0 && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Carrier Rankings</CardTitle></CardHeader>
                        <CardContent><div className="space-y-3">
                          {st.carrier_recommendations.map((cr: any, i: number) => (
                            <div key={i} className="p-4 bg-muted/20 rounded-lg border border-border/10">
                              <div className="flex items-center gap-3 mb-2">
                                <span className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-semibold">{cr?.rank ?? i + 1}</span>
                                <span className="text-sm font-semibold flex-1">{cr?.carrier_name ?? ''}</span>
                                <Badge className="text-xs">{cr?.overall_score ?? 0}/100</Badge>
                              </div>
                              <div className="grid grid-cols-3 md:grid-cols-6 gap-2 mb-2">
                                {[{ l: 'Relationship', v: cr?.relationship_score }, { l: 'Appetite', v: cr?.appetite_score }, { l: 'Pricing', v: cr?.pricing_score }, { l: 'Breadth', v: cr?.breadth_score }, { l: 'Commission', v: cr?.commission_score }, { l: 'Speed', v: cr?.speed_score }].map((s) => (
                                  <div key={s.l} className="text-center"><p className="text-xs text-muted-foreground">{s.l}</p><p className="text-sm font-medium">{s.v ?? 0}</p></div>
                                ))}
                              </div>
                              <p className="text-xs text-muted-foreground">{cr?.rationale ?? ''}</p>
                              {cr?.approach_notes && <p className="text-xs text-foreground mt-1"><span className="font-medium">Approach:</span> {cr.approach_notes}</p>}
                            </div>
                          ))}
                        </div></CardContent>
                      </Card>
                    )}
                    {Array.isArray(st?.program_optimizations) && st.program_optimizations.length > 0 && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Program Optimizations</CardTitle></CardHeader>
                        <CardContent><div className="space-y-2">
                          {st.program_optimizations.map((po: any, i: number) => (
                            <div key={i} className="p-3 bg-muted/20 rounded-lg">
                              <p className="text-sm font-medium">{po?.optimization ?? ''}</p>
                              <p className="text-xs text-green-700 mt-1">Benefit: {po?.benefit ?? ''}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">Implementation: {po?.implementation ?? ''}</p>
                              {po?.risk && <p className="text-xs text-amber-700 mt-0.5">Risk: {po.risk}</p>}
                            </div>
                          ))}
                        </div></CardContent>
                      </Card>
                    )}
                    {Array.isArray(st?.carriers_to_avoid) && st.carriers_to_avoid.length > 0 && (
                      <Card className="border-border/30 border-red-200">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base text-red-800">Carriers to Avoid</CardTitle></CardHeader>
                        <CardContent><div className="space-y-2">
                          {st.carriers_to_avoid.map((ca: any, i: number) => (
                            <div key={i} className="flex items-start gap-2"><FiAlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" /><div><p className="text-sm font-medium">{ca?.carrier_name ?? ''}</p><p className="text-xs text-muted-foreground">{ca?.reason ?? ''}</p></div></div>
                          ))}
                        </div></CardContent>
                      </Card>
                    )}
                    {st?.submission_package && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Submission Package</CardTitle></CardHeader>
                        <CardContent className="space-y-2">
                          {st.submission_package?.executive_summary && <div><p className="text-xs text-muted-foreground mb-1">Executive Summary</p>{renderMarkdown(st.submission_package.executive_summary)}</div>}
                          {Array.isArray(st.submission_package?.key_highlights) && st.submission_package.key_highlights.length > 0 && (
                            <div><p className="text-xs text-muted-foreground mb-1">Key Highlights</p><ul className="space-y-1">{st.submission_package.key_highlights.map((h: string, i: number) => <li key={i} className="text-sm flex items-start gap-2"><FiCheck className="w-3.5 h-3.5 text-green-600 flex-shrink-0 mt-0.5" />{h}</li>)}</ul></div>
                          )}
                          {st.submission_package?.coverage_overview && <div><p className="text-xs text-muted-foreground mb-1">Coverage Overview</p>{renderMarkdown(st.submission_package.coverage_overview)}</div>}
                        </CardContent>
                      </Card>
                    )}
                    {st?.strategic_notes && (
                      <Card className="border-border/30"><CardHeader className="pb-2"><CardTitle className="font-serif text-base">Strategic Notes</CardTitle></CardHeader><CardContent>{renderMarkdown(st.strategic_notes)}</CardContent></Card>
                    )}
                  </div>
                )}
              </TabsContent>

              {/* QUOTING TAB */}
              <TabsContent value="quoting" className="space-y-4">
                {!qc ? (
                  <Card className="border-border/30"><CardContent className="p-6 space-y-4">
                    <div className="text-center mb-2">
                      <FiFileText className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Enter quote details and build a comparison</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div><Label>Carrier Name</Label><Input placeholder="e.g. Hartford" value={quoteForm.carrierName} onChange={(e) => setQuoteForm(prev => ({ ...prev, carrierName: e.target.value }))} /></div>
                      <div><Label>Premium</Label><Input placeholder="$50,000" value={quoteForm.premium} onChange={(e) => setQuoteForm(prev => ({ ...prev, premium: e.target.value }))} /></div>
                      <div><Label>Deductible</Label><Input placeholder="$10,000" value={quoteForm.deductible} onChange={(e) => setQuoteForm(prev => ({ ...prev, deductible: e.target.value }))} /></div>
                      <div><Label>Coverage Limit</Label><Input placeholder="$1,000,000" value={quoteForm.coverageLimit} onChange={(e) => setQuoteForm(prev => ({ ...prev, coverageLimit: e.target.value }))} /></div>
                    </div>
                    <div><Label>Key Terms</Label><Textarea placeholder="Enter key terms, one per line" value={quoteForm.terms} onChange={(e) => setQuoteForm(prev => ({ ...prev, terms: e.target.value }))} rows={2} /></div>
                    <div><Label>Exclusions</Label><Textarea placeholder="Enter exclusions, one per line" value={quoteForm.exclusions} onChange={(e) => setQuoteForm(prev => ({ ...prev, exclusions: e.target.value }))} rows={2} /></div>
                    <Button className="w-full" disabled={loading === AGENT_IDS.quoteComparison} onClick={() => {
                      const msg = `Compare quotes for ${renewal.clientName} (${renewal.policyNumber}). Quote: Carrier=${quoteForm.carrierName}, Premium=${quoteForm.premium}, Deductible=${quoteForm.deductible}, Limit=${quoteForm.coverageLimit}. Terms: ${quoteForm.terms}. Exclusions: ${quoteForm.exclusions}.`
                      callAgent(AGENT_IDS.quoteComparison, msg, 'quoteComparison')
                    }}>
                      {loading === AGENT_IDS.quoteComparison ? <><FiRefreshCw className="w-4 h-4 animate-spin mr-2" /> Building Comparison...</> : 'Build Comparison'}
                    </Button>
                  </CardContent></Card>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-lg font-semibold">Quote Comparison</h3>
                      {Array.isArray(qc?._files) && qc._files.length > 0 && (
                        <a href={qc._files[0]?.file_url} target="_blank" rel="noopener noreferrer"><Button variant="outline" size="sm"><FiDownload className="w-3.5 h-3.5 mr-1" /> Download PDF</Button></a>
                      )}
                    </div>
                    <Card className="border-border/30"><CardHeader className="pb-2"><CardTitle className="font-serif text-base">Summary</CardTitle></CardHeader><CardContent>{renderMarkdown(qc?.summary ?? '')}</CardContent></Card>
                    {qc?.recommended_option && (
                      <Card className="border-border/30 border-green-200 bg-green-50/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base text-green-800 flex items-center gap-2"><FiStar className="w-4 h-4" /> Recommended: {qc.recommended_option?.carrier_name ?? ''}</CardTitle></CardHeader>
                        <CardContent>
                          <p className="text-sm mb-2">{qc.recommended_option?.rationale ?? ''}</p>
                          {Array.isArray(qc.recommended_option?.key_advantages) && (
                            <ul className="space-y-1">{qc.recommended_option.key_advantages.map((a: string, i: number) => <li key={i} className="text-sm flex items-start gap-2"><FiCheck className="w-3.5 h-3.5 text-green-600 flex-shrink-0 mt-0.5" />{a}</li>)}</ul>
                          )}
                        </CardContent>
                      </Card>
                    )}
                    {Array.isArray(qc?.quotes) && qc.quotes.length > 0 && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Quotes</CardTitle></CardHeader>
                        <CardContent><div className="space-y-3">
                          {qc.quotes.map((q: any, i: number) => (
                            <div key={i} className={cn('p-4 rounded-lg border', q?.carrier_name === qc?.recommended_option?.carrier_name ? 'bg-green-50/50 border-green-200' : 'bg-muted/20 border-border/10')}>
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-semibold">{q?.carrier_name ?? ''}</span>
                                <span className="text-lg font-serif font-semibold">{q?.premium ?? ''}</span>
                              </div>
                              <div className="grid grid-cols-3 gap-2 mb-2">
                                <div><p className="text-xs text-muted-foreground">Deductible</p><p className="text-sm font-medium">{q?.deductible ?? ''}</p></div>
                                <div><p className="text-xs text-muted-foreground">Limit</p><p className="text-sm font-medium">{q?.coverage_limit ?? ''}</p></div>
                                <div><p className="text-xs text-muted-foreground">Total Cost of Risk</p><p className="text-sm font-medium">{q?.total_cost_of_risk ?? ''}</p></div>
                              </div>
                              {Array.isArray(q?.strengths) && q.strengths.length > 0 && <div className="mb-1"><span className="text-xs text-green-700 font-medium">Strengths: </span>{q.strengths.map((s: string, j: number) => <Badge key={j} variant="secondary" className="text-xs mr-1 mb-1 bg-green-100 text-green-800">{s}</Badge>)}</div>}
                              {Array.isArray(q?.weaknesses) && q.weaknesses.length > 0 && <div className="mb-1"><span className="text-xs text-red-700 font-medium">Weaknesses: </span>{q.weaknesses.map((w: string, j: number) => <Badge key={j} variant="secondary" className="text-xs mr-1 mb-1 bg-red-100 text-red-800">{w}</Badge>)}</div>}
                              {Array.isArray(q?.key_terms) && q.key_terms.length > 0 && <div className="mb-1"><span className="text-xs text-muted-foreground font-medium">Terms: </span>{q.key_terms.map((t: string, j: number) => <Badge key={j} variant="outline" className="text-xs mr-1 mb-1">{t}</Badge>)}</div>}
                              {Array.isArray(q?.exclusions) && q.exclusions.length > 0 && <div className="mb-1"><span className="text-xs text-muted-foreground font-medium">Exclusions: </span>{q.exclusions.map((ex: string, j: number) => <Badge key={j} variant="outline" className="text-xs mr-1 mb-1">{ex}</Badge>)}</div>}
                              {Array.isArray(q?.endorsements) && q.endorsements.length > 0 && <div><span className="text-xs text-muted-foreground font-medium">Endorsements: </span>{q.endorsements.map((en: string, j: number) => <Badge key={j} variant="outline" className="text-xs mr-1 mb-1">{en}</Badge>)}</div>}
                            </div>
                          ))}
                        </div></CardContent>
                      </Card>
                    )}
                    {Array.isArray(qc?.comparison_highlights) && qc.comparison_highlights.length > 0 && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Comparison Highlights</CardTitle></CardHeader>
                        <CardContent><div className="space-y-2">
                          {qc.comparison_highlights.map((ch: any, i: number) => (
                            <div key={i} className="flex items-start gap-3 p-2 bg-muted/20 rounded"><div><p className="text-sm font-medium">{ch?.factor ?? ''}</p><p className="text-xs text-muted-foreground">Best: {ch?.best_option ?? ''} -- {ch?.details ?? ''}</p></div></div>
                          ))}
                        </div></CardContent>
                      </Card>
                    )}
                    {Array.isArray(qc?.coverage_concerns) && qc.coverage_concerns.length > 0 && (
                      <Card className="border-border/30 border-amber-200">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base text-amber-800">Coverage Concerns</CardTitle></CardHeader>
                        <CardContent><div className="space-y-2">
                          {qc.coverage_concerns.map((cc: any, i: number) => (
                            <div key={i} className="flex items-start gap-2"><FiAlertTriangle className={cn('w-4 h-4 flex-shrink-0 mt-0.5', cc?.severity === 'high' ? 'text-red-500' : 'text-amber-500')} /><div><p className="text-sm font-medium">{cc?.carrier_name ?? ''}</p><p className="text-xs text-muted-foreground">{cc?.concern ?? ''}</p></div><Badge variant={cc?.severity === 'high' ? 'destructive' : 'secondary'} className="text-xs ml-auto">{cc?.severity ?? ''}</Badge></div>
                          ))}
                        </div></CardContent>
                      </Card>
                    )}
                  </div>
                )}
              </TabsContent>

              {/* POST-BIND TAB */}
              <TabsContent value="post-bind" className="space-y-4">
                {!pb ? (
                  <Card className="border-border/30"><CardContent className="p-6 space-y-4">
                    <div className="text-center mb-2">
                      <FiCheck className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Process bind and generate all post-bind documentation</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div><Label>Stakeholder Emails</Label><Input placeholder="email1@co.com, email2@co.com" value={pbForm.stakeholderEmails} onChange={(e) => setPbForm(prev => ({ ...prev, stakeholderEmails: e.target.value }))} /></div>
                      <div><Label>Selected Carrier</Label><Input placeholder="e.g. Hartford" value={pbForm.selectedCarrier} onChange={(e) => setPbForm(prev => ({ ...prev, selectedCarrier: e.target.value }))} /></div>
                      <div><Label>Bound Premium</Label><Input placeholder="$50,000" value={pbForm.boundPremium} onChange={(e) => setPbForm(prev => ({ ...prev, boundPremium: e.target.value }))} /></div>
                      <div><Label>Effective Dates</Label><Input placeholder="01/01/2025 - 01/01/2026" value={pbForm.effectiveDates} onChange={(e) => setPbForm(prev => ({ ...prev, effectiveDates: e.target.value }))} /></div>
                    </div>
                    <Button className="w-full" disabled={loading === AGENT_IDS.postBind} onClick={() => {
                      const msg = `Process bind for ${renewal.clientName} (${renewal.policyNumber}). Carrier: ${pbForm.selectedCarrier}. Premium: ${pbForm.boundPremium}. Dates: ${pbForm.effectiveDates}. Notify: ${pbForm.stakeholderEmails}.`
                      callAgent(AGENT_IDS.postBind, msg, 'postBind')
                    }}>
                      {loading === AGENT_IDS.postBind ? <><FiRefreshCw className="w-4 h-4 animate-spin mr-2" /> Processing...</> : 'Process Bind'}
                    </Button>
                  </CardContent></Card>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif text-lg font-semibold">Post-Bind Results</h3>
                      {Array.isArray(pb?._files) && pb._files.length > 0 && (
                        <a href={pb._files[0]?.file_url} target="_blank" rel="noopener noreferrer"><Button variant="outline" size="sm"><FiDownload className="w-3.5 h-3.5 mr-1" /> Download PDF</Button></a>
                      )}
                    </div>
                    <Card className="border-border/30"><CardHeader className="pb-2"><CardTitle className="font-serif text-base">Summary</CardTitle></CardHeader><CardContent>{renderMarkdown(pb?.summary ?? '')}</CardContent></Card>
                    {pb?.binder_document && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Binder Document</CardTitle></CardHeader>
                        <CardContent><div className="grid grid-cols-2 gap-3">
                          <div className="p-2 bg-muted/20 rounded"><p className="text-xs text-muted-foreground">Policy #</p><p className="text-sm font-medium">{pb.binder_document?.policy_number ?? ''}</p></div>
                          <div className="p-2 bg-muted/20 rounded"><p className="text-xs text-muted-foreground">Carrier</p><p className="text-sm font-medium">{pb.binder_document?.carrier ?? ''}</p></div>
                          <div className="p-2 bg-muted/20 rounded"><p className="text-xs text-muted-foreground">Effective</p><p className="text-sm font-medium">{pb.binder_document?.effective_date ?? ''}</p></div>
                          <div className="p-2 bg-muted/20 rounded"><p className="text-xs text-muted-foreground">Expiry</p><p className="text-sm font-medium">{pb.binder_document?.expiry_date ?? ''}</p></div>
                          <div className="p-2 bg-muted/20 rounded"><p className="text-xs text-muted-foreground">Premium</p><p className="text-sm font-medium">{pb.binder_document?.premium ?? ''}</p></div>
                          <div className="p-2 bg-muted/20 rounded col-span-2"><p className="text-xs text-muted-foreground">Coverage Summary</p><p className="text-sm">{pb.binder_document?.coverage_summary ?? ''}</p></div>
                        </div>
                        {Array.isArray(pb.binder_document?.key_terms) && pb.binder_document.key_terms.length > 0 && (
                          <div className="mt-2"><span className="text-xs text-muted-foreground">Key Terms: </span>{pb.binder_document.key_terms.map((t: string, i: number) => <Badge key={i} variant="outline" className="text-xs mr-1">{t}</Badge>)}</div>
                        )}
                        </CardContent>
                      </Card>
                    )}
                    {pb?.certificate_instructions && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Certificate Instructions</CardTitle></CardHeader>
                        <CardContent className="space-y-2">
                          {Array.isArray(pb.certificate_instructions?.certificate_holders) && pb.certificate_instructions.certificate_holders.length > 0 && <div><p className="text-xs text-muted-foreground mb-1">Certificate Holders</p>{pb.certificate_instructions.certificate_holders.map((h: string, i: number) => <Badge key={i} variant="secondary" className="text-xs mr-1 mb-1">{h}</Badge>)}</div>}
                          {Array.isArray(pb.certificate_instructions?.additional_insureds) && pb.certificate_instructions.additional_insureds.length > 0 && <div><p className="text-xs text-muted-foreground mb-1">Additional Insureds</p>{pb.certificate_instructions.additional_insureds.map((ai: string, i: number) => <Badge key={i} variant="secondary" className="text-xs mr-1 mb-1">{ai}</Badge>)}</div>}
                          {Array.isArray(pb.certificate_instructions?.special_requirements) && pb.certificate_instructions.special_requirements.length > 0 && <div><p className="text-xs text-muted-foreground mb-1">Special Requirements</p><ul className="space-y-1">{pb.certificate_instructions.special_requirements.map((sr: string, i: number) => <li key={i} className="text-sm flex items-start gap-2"><FiAlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />{sr}</li>)}</ul></div>}
                        </CardContent>
                      </Card>
                    )}
                    {pb?.invoicing && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Invoicing</CardTitle></CardHeader>
                        <CardContent>
                          <div className="flex items-center justify-between mb-3"><span className="text-sm text-muted-foreground">Total Premium</span><span className="text-lg font-serif font-semibold">{pb.invoicing?.total_premium ?? ''}</span></div>
                          {pb.invoicing?.billing_contact && <p className="text-xs text-muted-foreground mb-2">Billing Contact: {pb.invoicing.billing_contact}</p>}
                          {Array.isArray(pb.invoicing?.payment_schedule) && pb.invoicing.payment_schedule.length > 0 && (
                            <table className="w-full text-sm"><thead><tr className="border-b border-border/30"><th className="text-left py-1.5 px-2 text-xs text-muted-foreground">Due Date</th><th className="text-left py-1.5 px-2 text-xs text-muted-foreground">Amount</th><th className="text-left py-1.5 px-2 text-xs text-muted-foreground">Description</th></tr></thead><tbody>
                              {pb.invoicing.payment_schedule.map((ps: any, i: number) => <tr key={i} className="border-b border-border/10"><td className="py-1.5 px-2">{ps?.due_date ?? ''}</td><td className="py-1.5 px-2 font-medium">{ps?.amount ?? ''}</td><td className="py-1.5 px-2 text-muted-foreground">{ps?.description ?? ''}</td></tr>)}
                            </tbody></table>
                          )}
                        </CardContent>
                      </Card>
                    )}
                    {Array.isArray(pb?.notifications) && pb.notifications.length > 0 && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Notifications</CardTitle></CardHeader>
                        <CardContent><div className="space-y-2">
                          {pb.notifications.map((n: any, i: number) => (
                            <div key={i} className="p-2 bg-muted/20 rounded flex items-center gap-3">
                              <FiMail className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                              <div className="flex-1 min-w-0"><p className="text-sm font-medium truncate">{n?.subject ?? ''}</p><p className="text-xs text-muted-foreground truncate">{n?.recipient ?? ''} ({n?.type ?? ''})</p></div>
                              <Badge variant={n?.sent_status === 'sent' ? 'default' : 'secondary'} className={cn('text-xs', n?.sent_status === 'sent' && 'bg-green-600')}>{n?.sent_status ?? 'N/A'}</Badge>
                            </div>
                          ))}
                        </div></CardContent>
                      </Card>
                    )}
                    {pb?.compliance_archive && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Compliance Archive</CardTitle></CardHeader>
                        <CardContent className="space-y-2">
                          <div className="flex items-center gap-2"><span className="text-xs text-muted-foreground">Status:</span><Badge variant="secondary" className="text-xs">{pb.compliance_archive?.archive_status ?? ''}</Badge></div>
                          {Array.isArray(pb.compliance_archive?.documents_captured) && pb.compliance_archive.documents_captured.length > 0 && <div><p className="text-xs text-muted-foreground mb-1">Documents Captured</p>{pb.compliance_archive.documents_captured.map((d: string, i: number) => <Badge key={i} variant="secondary" className="text-xs mr-1 mb-1 bg-green-100 text-green-800">{d}</Badge>)}</div>}
                          {Array.isArray(pb.compliance_archive?.missing_documents) && pb.compliance_archive.missing_documents.length > 0 && <div><p className="text-xs text-muted-foreground mb-1">Missing Documents</p>{pb.compliance_archive.missing_documents.map((d: string, i: number) => <Badge key={i} variant="destructive" className="text-xs mr-1 mb-1">{d}</Badge>)}</div>}
                        </CardContent>
                      </Card>
                    )}
                    {pb?.audit_trail_entry && (
                      <Card className="border-border/30">
                        <CardHeader className="pb-2"><CardTitle className="font-serif text-base">Audit Trail Entry</CardTitle></CardHeader>
                        <CardContent><div className="grid grid-cols-2 gap-2">
                          <div className="p-2 bg-muted/20 rounded"><p className="text-xs text-muted-foreground">Action</p><p className="text-sm">{pb.audit_trail_entry?.action ?? ''}</p></div>
                          <div className="p-2 bg-muted/20 rounded"><p className="text-xs text-muted-foreground">Timestamp</p><p className="text-sm">{pb.audit_trail_entry?.timestamp ?? ''}</p></div>
                          <div className="p-2 bg-muted/20 rounded"><p className="text-xs text-muted-foreground">Performed By</p><p className="text-sm">{pb.audit_trail_entry?.performed_by ?? ''}</p></div>
                          <div className="p-2 bg-muted/20 rounded"><p className="text-xs text-muted-foreground">Details</p><p className="text-sm">{pb.audit_trail_entry?.details ?? ''}</p></div>
                        </div></CardContent>
                      </Card>
                    )}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </ScrollArea>
      </div>

      {/* Audit Trail Side Panel */}
      {showAuditTrail && (
        <div className="w-72 border-l border-border/30 bg-card p-4 overflow-auto">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-serif text-sm font-semibold">Audit Trail</h3>
            <button onClick={() => setShowAuditTrail(false)}><FiX className="w-4 h-4 text-muted-foreground" /></button>
          </div>
          <div className="space-y-3">
            <div className="flex gap-2"><div className="w-2 h-2 rounded-full bg-primary mt-1.5 flex-shrink-0" /><div><p className="text-xs font-medium">Renewal Created</p><p className="text-xs text-muted-foreground">Pipeline entry initiated</p></div></div>
            {dg && <div className="flex gap-2"><div className="w-2 h-2 rounded-full bg-green-500 mt-1.5 flex-shrink-0" /><div><p className="text-xs font-medium">Data Gathered</p><p className="text-xs text-muted-foreground">Completeness: {dg?.completeness_score ?? 'N/A'}%</p></div></div>}
            {an && <div className="flex gap-2"><div className="w-2 h-2 rounded-full bg-green-500 mt-1.5 flex-shrink-0" /><div><p className="text-xs font-medium">Analysis Complete</p><p className="text-xs text-muted-foreground">Exposure and market analysis done</p></div></div>}
            {st && <div className="flex gap-2"><div className="w-2 h-2 rounded-full bg-green-500 mt-1.5 flex-shrink-0" /><div><p className="text-xs font-medium">Strategy Generated</p><p className="text-xs text-muted-foreground">{Array.isArray(st?.carrier_recommendations) ? `${st.carrier_recommendations.length} carriers ranked` : 'Strategy complete'}</p></div></div>}
            {qc && <div className="flex gap-2"><div className="w-2 h-2 rounded-full bg-green-500 mt-1.5 flex-shrink-0" /><div><p className="text-xs font-medium">Quotes Compared</p><p className="text-xs text-muted-foreground">Recommended: {qc?.recommended_option?.carrier_name ?? 'N/A'}</p></div></div>}
            {pb && <div className="flex gap-2"><div className="w-2 h-2 rounded-full bg-green-500 mt-1.5 flex-shrink-0" /><div><p className="text-xs font-medium">Bind Processed</p><p className="text-xs text-muted-foreground">{pb?.audit_trail_entry?.details ?? 'Post-bind complete'}</p></div></div>}
          </div>
        </div>
      )}
    </div>
  )
}
