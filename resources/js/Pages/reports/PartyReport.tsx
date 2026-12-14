import { useEffect, useRef, useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { Users } from 'lucide-react'
import { ReportLayout } from './components/ReportLayout'
import { ReportToolbar } from './components/ReportToolbar'
import { ReportFilterBar, useReportFilters } from './components/ReportFilters'
import { SummaryCards } from './components/SummaryCards'
import { ReportTable, type ColumnDef } from './components/ReportTable'
import { debitColumn, creditColumn } from './components/helpers'
import { formatDate } from '@/lib/format'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'

interface PartyTransactionRow {
  date: string
  type: string
  ref: string
  description: string
  debit: number
  credit: number
  balance: number
}

export default function PartyReport() {
  const { props } = usePage()
  const report = (props as any).report as {
    party?: { name?: string }
    summary?: { opening_balance?: number; total_debit?: number; total_credit?: number; closing_balance?: number }
    rows?: PartyTransactionRow[]
  } | null
  const serverFilters = (props as any).filters || {}
  const parties = ((props as any).parties || []) as { id: number; name: string }[]

  const [partyName, setPartyName] = useState(report?.party?.name ?? '')
  const [searchedName, setSearchedName] = useState(report?.party?.name ?? '')
  const [partyType, setPartyType] = useState<'customer' | 'supplier'>(
    serverFilters.party_type === 'supplier' ? 'supplier' : 'customer',
  )
  // Seed the filter bar from the server so changing a date does not silently
  // reset the range to the local default.
  const { filters, setFilters, setPreset } = useReportFilters({
    dateFrom: serverFilters.date_from,
    dateTo: serverFilters.date_to,
  })

  const rows = report?.rows ?? []
  const closingBalance = report?.summary?.closing_balance ?? 0
  const totalDebit = report?.summary?.total_debit ?? 0
  const totalCredit = report?.summary?.total_credit ?? 0
  const openingBalance = report?.summary?.opening_balance ?? 0

  const search = (type = partyType) => {
    if (!partyName.trim()) return
    setSearchedName(partyName.trim())
    router.get('/reports/party', {
      party_name: partyName.trim(),
      party_type: type,
      date_from: filters.dateFrom,
      date_to: filters.dateTo,
    }, { preserveState: true, preserveScroll: true })
  }

  // Preset/custom date changes apply immediately; the first render must not
  // fire a redundant request.
  const firstDateRun = useRef(true)
  useEffect(() => {
    if (firstDateRun.current) {
      firstDateRun.current = false
      return
    }
    search()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.dateFrom, filters.dateTo])

  const columns: ColumnDef<PartyTransactionRow>[] = [
    { key: 'date', header: 'Date', render: (r) => formatDate(r.date), sortable: true },
    { key: 'type', header: 'Type', render: (r) => <span className="font-medium">{r.type}</span>, sortable: true },
    { key: 'ref', header: 'Reference', render: (r) => <code className="text-[11px] font-mono bg-muted px-1 py-0.5 rounded">{r.ref}</code> },
    { key: 'description', header: 'Description', render: (r) => r.description },
    debitColumn<PartyTransactionRow>((r) => r.debit),
    creditColumn<PartyTransactionRow>((r) => r.credit),
    {
      key: 'balance', header: 'Balance', render: (r) => <span className={cn('font-semibold', r.balance >= 0 ? 'text-emerald-600' : 'text-red-600')}>{formatCurrency(r.balance)}</span>,
      className: 'text-right', sortable: true, sortValue: (r) => r.balance,
    },
  ]

  return (
    <ReportLayout title="Party Statement" subtitle="Customer and supplier transaction history with balances" icon={<Users className="size-5 text-primary" />} toolbar={<ReportToolbar onPrint={() => window.print()} />}>
      <ReportFilterBar filters={filters} setFilters={setFilters} setPreset={setPreset} />
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 rounded-lg border border-border p-0.5">
          <button onClick={() => { setPartyType('customer'); search('customer') }} className={cn('px-3 py-1.5 text-xs font-medium rounded-md transition-colors', partyType === 'customer' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}>Customer</button>
          <button onClick={() => { setPartyType('supplier'); search('supplier') }} className={cn('px-3 py-1.5 text-xs font-medium rounded-md transition-colors', partyType === 'supplier' ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}>Supplier</button>
        </div>
        <input
          type="text"
          list="party-names"
          value={partyName}
          onChange={(e) => setPartyName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') search() }}
          placeholder={`Enter ${partyType} name...`}
          className="h-11 w-64 rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-ring fine:h-9"
        />
        <datalist id="party-names">
          {parties.map((party) => <option key={party.id} value={party.name} />)}
        </datalist>
        {partyName && <span className="text-xs text-muted-foreground">{rows.length} transactions</span>}
      </div>
      {searchedName && !report?.party && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          No {partyType} named "{searchedName}" was found. Pick a name from the suggestions.
        </p>
      )}
      {partyName && rows.length > 0 && (
        <SummaryCards cards={[
          { label: 'Opening Balance', value: formatCurrency(openingBalance) },
          { label: 'Total Debit', value: formatCurrency(totalDebit), positive: totalDebit > 0 },
          { label: 'Total Credit', value: formatCurrency(totalCredit), negative: totalCredit > 0 },
          { label: 'Closing Balance', value: formatCurrency(closingBalance), positive: closingBalance >= 0, negative: closingBalance < 0 },
        ]} />
      )}
      {partyName ? (
        <ReportTable columns={columns} data={rows} keyExtractor={(r) => `${r.ref}-${r.type}`} pageSize={25} emptyMessage="No transactions found for this party in the selected date range." />
      ) : (
        <div className="text-center py-16 text-sm text-muted-foreground">Enter a customer or supplier name to view their statement.</div>
      )}
    </ReportLayout>
  )
}
