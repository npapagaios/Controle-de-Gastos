"use client"

import { useMemo } from "react"

interface ExpenseChartProps {
  expenses: any[]
}

export function ExpenseChart({ expenses }: ExpenseChartProps) {
  const chartData = useMemo(() => {
    // Group expenses by category
    const categoryTotals = expenses
      .filter((e) => e.type === "expense")
      .reduce(
        (acc, expense) => {
          acc[expense.category] = (acc[expense.category] || 0) + expense.amount
          return acc
        },
        {} as Record<string, number>,
      )

    return Object.entries(categoryTotals).map(([category, amount]) => ({
      category,
      amount,
    }))
  }, [expenses])

  const maxAmount = Math.max(...chartData.map((d) => d.amount), 1)
  const colors = ["bg-blue-500", "bg-green-500", "bg-yellow-500", "bg-red-500", "bg-purple-500", "bg-pink-500"]

  return (
    <div className="space-y-4">
      {chartData.length > 0 ? (
        <div className="space-y-3">
          {chartData.map((item, index) => (
            <div key={item.category} className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{item.category}</span>
                <span>R${item.amount.toFixed(2)}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className={`h-3 rounded-full ${colors[index % colors.length]}`}
                  style={{ width: `${(item.amount / maxAmount) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          <p>Nenhuma despesa para visualizar</p>
        </div>
      )}
    </div>
  )
}
