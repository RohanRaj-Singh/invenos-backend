import { clearCompanyScopedClientState } from '@/features/company/client-state'
import { EventBus } from './event-bus'
import { TransactionOrchestrator } from './transaction-orchestrator'
import { InventorySubscriber } from './inventory-subscriber'
import { FinancialSubscriber } from './financial-subscriber'
import { TransactionSubscriber } from './transaction-subscriber'
import { DashboardSubscriber } from './dashboard-subscriber'
import { ExpenseSubscriber } from './expense-subscriber'
import { LiveStatsStore } from './live-stats'
import {
  MockInventoryStore,
  MockFinancialStore,
  MockTransactionStore,
} from '@/data/store-adapters'
import type { ApplicationContext } from './context'

export function bootstrapApplication(): ApplicationContext {
  if (!import.meta.env.DEV) {
    throw new Error('The mock application context is development-only. Live pages must use backend data.')
  }

  // Clear company-scoped client state from previous sessions.
  clearCompanyScopedClientState()

  const eventBus = new EventBus()
  const inventoryStore = new MockInventoryStore()
  const financialStore = new MockFinancialStore()
  const transactionStore = new MockTransactionStore()
  const liveStats = new LiveStatsStore()

  new InventorySubscriber(eventBus, inventoryStore)
  new FinancialSubscriber(eventBus, financialStore)
  new TransactionSubscriber(eventBus, transactionStore)
  new DashboardSubscriber(eventBus, liveStats)
  new ExpenseSubscriber(eventBus, liveStats)

  const transactionOrchestrator = new TransactionOrchestrator(eventBus)

  return {
    eventBus,
    transactionOrchestrator,
    liveStats,
  }
}
