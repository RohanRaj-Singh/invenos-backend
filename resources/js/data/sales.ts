import type { Sale, SaleSummary, Payment } from '@/types'
import {
  generatedSales,
  generatedSaleSummaries,
  generatedPayments,
} from './generator'

export const allSales: Sale[] = generatedSales
export const saleSummaries: SaleSummary[] = generatedSaleSummaries
export const allPayments: Payment[] = generatedPayments

export function getSaleById(id: string): Sale | undefined {
  return allSales.find((s) => s.id === id)
}

export function getSalePayments(saleId: string): Payment[] {
  return allPayments.filter((p) => p.saleId === saleId)
}
