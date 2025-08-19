"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Calculator, TrendingUp, TrendingDown, AlertTriangle } from "lucide-react"

export function BudgetSimulator() {
  const [scenario, setScenario] = useState({
    name: "",
    monthlyIncome: "",
    expenses: [
      { category: "Aluguel", amount: "" },
      { category: "Alimentação", amount: "" },
      { category: "Transporte", amount: "" },
      { category: "Contas", amount: "" },
      { category: "Lazer", amount: "" },
    ],
  })

  const [results, setResults] = useState(null)

  const handleExpenseChange = (index: number, value: string) => {
    const newExpenses = [...scenario.expenses]
    newExpenses[index].amount = value
    setScenario({ ...scenario, expenses: newExpenses })
  }

  const addExpense = () => {
    setScenario({
      ...scenario,
      expenses: [...scenario.expenses, { category: "", amount: "" }],
    })
  }

  const removeExpense = (index: number) => {
    setScenario({
      ...scenario,
      expenses: scenario.expenses.filter((_, i) => i !== index),
    })
  }

  const calculateScenario = () => {
    const income = Number.parseFloat(scenario.monthlyIncome) || 0
    const totalExpenses = scenario.expenses.reduce((sum, exp) => {
      return sum + (Number.parseFloat(exp.amount) || 0)
    }, 0)

    const balance = income - totalExpenses
    const savingsRate = income > 0 ? (balance / income) * 100 : 0

    let status = "healthy"
    let statusColor = "bg-green-500"
    let statusText = "Situação Saudável"

    if (balance < 0) {
      status = "deficit"
      statusColor = "bg-red-500"
      statusText = "Déficit"
    } else if (savingsRate < 10) {
      status = "warning"
      statusColor = "bg-yellow-500"
      statusText = "Atenção"
    }

    setResults({
      income,
      totalExpenses,
      balance,
      savingsRate,
      status,
      statusColor,
      statusText,
      yearlyBalance: balance * 12,
    })
  }

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold flex items-center justify-center gap-2">
          <Calculator className="w-6 h-6" />
          Simulador de Orçamento
        </h2>
        <p className="text-gray-600">Simule diferentes cenários financeiros para planejar seu futuro</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Form */}
        <Card className="bg-white shadow-lg">
          <CardHeader>
            <CardTitle>Configurar Cenário</CardTitle>
            <CardDescription>Insira seus dados financeiros</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="scenario-name">Nome do Cenário</Label>
              <Input
                id="scenario-name"
                value={scenario.name}
                onChange={(e) => setScenario({ ...scenario, name: e.target.value })}
                placeholder="Ex: Cenário Base, Novo Emprego..."
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="monthly-income">Receita Mensal (R$)</Label>
              <Input
                id="monthly-income"
                type="number"
                step="0.01"
                value={scenario.monthlyIncome}
                onChange={(e) => setScenario({ ...scenario, monthlyIncome: e.target.value })}
                placeholder="0,00"
              />
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <Label>Despesas Mensais</Label>
                <Button type="button" variant="outline" size="sm" onClick={addExpense}>
                  Adicionar Despesa
                </Button>
              </div>

              {scenario.expenses.map((expense, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    placeholder="Categoria"
                    value={expense.category}
                    onChange={(e) => {
                      const newExpenses = [...scenario.expenses]
                      newExpenses[index].category = e.target.value
                      setScenario({ ...scenario, expenses: newExpenses })
                    }}
                  />
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0,00"
                    value={expense.amount}
                    onChange={(e) => handleExpenseChange(index, e.target.value)}
                  />
                  {scenario.expenses.length > 1 && (
                    <Button type="button" variant="outline" size="sm" onClick={() => removeExpense(index)}>
                      ×
                    </Button>
                  )}
                </div>
              ))}
            </div>

            <Button onClick={calculateScenario} className="w-full bg-blue-600 hover:bg-blue-700">
              <Calculator className="w-4 h-4 mr-2" />
              Calcular Cenário
            </Button>
          </CardContent>
        </Card>

        {/* Results */}
        <Card className="bg-white shadow-lg">
          <CardHeader>
            <CardTitle>Resultados da Simulação</CardTitle>
            <CardDescription>{scenario.name || "Cenário sem nome"}</CardDescription>
          </CardHeader>
          <CardContent>
            {results ? (
              <div className="space-y-4">
                <div className="flex justify-center">
                  <Badge className={`${results.statusColor} text-white px-4 py-2`}>{results.statusText}</Badge>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <TrendingUp className="w-6 h-6 text-green-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-green-600">R${results.income.toFixed(2)}</div>
                    <div className="text-sm text-gray-600">Receitas Mensais</div>
                  </div>

                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <TrendingDown className="w-6 h-6 text-red-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-red-600">R${results.totalExpenses.toFixed(2)}</div>
                    <div className="text-sm text-gray-600">Despesas Mensais</div>
                  </div>
                </div>

                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className={`text-3xl font-bold ${results.balance >= 0 ? "text-blue-600" : "text-red-600"}`}>
                    {results.balance >= 0 ? "+" : ""}R${results.balance.toFixed(2)}
                  </div>
                  <div className="text-sm text-gray-600">Saldo Mensal</div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Taxa de Poupança:</span>
                    <span className="font-bold">{results.savingsRate.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Saldo Anual:</span>
                    <span className={`font-bold ${results.yearlyBalance >= 0 ? "text-green-600" : "text-red-600"}`}>
                      R${results.yearlyBalance.toFixed(2)}
                    </span>
                  </div>
                </div>

                {results.status === "deficit" && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                    <div className="flex items-center gap-2 text-red-700">
                      <AlertTriangle className="w-4 h-4" />
                      <span className="font-medium">Atenção!</span>
                    </div>
                    <p className="text-sm text-red-600 mt-1">
                      Suas despesas superam as receitas. Considere reduzir gastos ou aumentar a renda.
                    </p>
                  </div>
                )}

                {results.status === "warning" && (
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-center gap-2 text-yellow-700">
                      <AlertTriangle className="w-4 h-4" />
                      <span className="font-medium">Sugestão</span>
                    </div>
                    <p className="text-sm text-yellow-600 mt-1">
                      Sua taxa de poupança está baixa. Tente aumentar a renda ou reduzir as despesas.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Calculator className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Preencha os campos e clique em "Calcular Cenário" para ver os resultados</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
