"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PlusCircle, TrendingUp, TrendingDown, DollarSign, Target, Trash2, Edit, LogOut, User } from "lucide-react"
import { ExpenseForm } from "@/components/expense-form"
import { BudgetManager } from "@/components/budget-manager"
import { BudgetSimulator } from "@/components/budget-simulator"
import { ExpenseChart } from "@/components/expense-chart"
import { CategoryManager } from "@/components/category-manager"
import { CompoundInterestCalculator } from "@/components/compound-interest-calculator"
import { supabase, type Expense, type Budget } from "@/lib/supabase"
import { useAuth } from "@/components/auth/auth-provider"
import { LoginForm } from "@/components/auth/login-form"

export default function ExpenseTracker() {
  const { user, loading: authLoading, signOut } = useAuth()

  const [expenses, setExpenses] = useState<Expense[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [showExpenseForm, setShowExpenseForm] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [loading, setLoading] = useState(true)
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")

  useEffect(() => {
    if (user) {
      loadData()
    }
  }, [user])

  const loadData = async () => {
    try {
      // Load expenses
      const { data: expensesData, error: expensesError } = await supabase
        .from("expenses")
        .select("*")
        .order("date", { ascending: false })

      if (expensesError) throw expensesError

      // Load budgets
      const { data: budgetsData, error: budgetsError } = await supabase.from("budgets").select("*").order("category")

      if (budgetsError) throw budgetsError

      setExpenses(expensesData || [])
      setBudgets(budgetsData || [])
    } catch (error) {
      console.error("Error loading data:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleNewExpense = (expense: Expense) => {
    setExpenses([expense, ...expenses])
  }

  const handleDeleteExpense = async (id: string) => {
    try {
      const { error } = await supabase.from("expenses").delete().eq("id", id)
      if (error) throw error

      setExpenses(expenses.filter((e) => e.id !== id))
    } catch (error) {
      console.error("Error deleting expense:", error)
      alert("Erro ao excluir a despesa")
    }
  }

  const handleUpdateExpense = (updatedExpense: Expense) => {
    setExpenses(expenses.map((e) => (e.id === updatedExpense.id ? updatedExpense : e)))
    setEditingExpense(null)
  }

  const totalIncome = expenses.filter((e) => e.type === "income").reduce((sum, e) => sum + (e.amount || 0), 0) || 0
  const totalExpenses = expenses.filter((e) => e.type === "expense").reduce((sum, e) => sum + (e.amount || 0), 0) || 0
  const balance = totalIncome - totalExpenses
  const totalBudget = budgets.reduce((sum, b) => sum + (b.amount || 0), 0) || 0

  const calculateSpentForBudget = (category: string) => {
    return (
      expenses
        .filter((e) => e.type === "expense" && e.category === category)
        .reduce((sum, e) => sum + (e.amount || 0), 0) || 0
    )
  }

  const totalSpent = budgets.reduce((sum, b) => sum + calculateSpentForBudget(b.category), 0) || 0
  const totalBudgetRemaining = totalBudget - totalSpent

  const getFilteredExpenses = () => {
    if (!startDate && !endDate) {
      return expenses
    }

    return expenses.filter((expense) => {
      const expenseDate = new Date(expense.date)
      const start = startDate ? new Date(startDate) : null
      const end = endDate ? new Date(endDate) : null

      if (start && end) {
        return expenseDate >= start && expenseDate <= end
      } else if (start) {
        return expenseDate >= start
      } else if (end) {
        return expenseDate <= end
      }
      return true
    })
  }

  const getFilteredExpensesTotal = () => {
    return getFilteredExpenses()
      .filter((expense) => expense.type === "expense")
      .reduce((sum, expense) => sum + (expense.amount || 0), 0)
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Verificando autenticação...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <LoginForm />
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Carregando dados...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-bold text-gray-900">Controle de Gastos</h1>
            <p className="text-gray-600">Gerencie suas finanças com inteligência</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-gray-700">
              <User className="h-4 w-4" />
              <span className="text-sm">{user.email}</span>
            </div>
            <Button variant="outline" onClick={signOut} className="flex items-center space-x-2 bg-transparent">
              <LogOut className="h-4 w-4" />
              <span>Sair</span>
            </Button>
          </div>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Card className="bg-white shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Saldo Total</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${balance >= 0 ? "text-green-600" : "text-red-600"}`}>
                R${(balance || 0).toFixed(2)}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Receitas</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">R${(totalIncome || 0).toFixed(2)}</div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Despesas</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">R${(totalExpenses || 0).toFixed(2)}</div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Orçamento Usado</CardTitle>
              <Target className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0}%
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Restante do Orçamento</CardTitle>
              <Target className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                R${Math.max(totalBudgetRemaining, 0).toFixed(2)}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="dashboard" className="space-y-4">
          <TabsList className="grid w-full grid-cols-6 bg-white shadow-sm">
            <TabsTrigger value="dashboard">Painel</TabsTrigger>
            <TabsTrigger value="expenses">Despesas</TabsTrigger>
            <TabsTrigger value="budgets">Orçamento</TabsTrigger>
            <TabsTrigger value="simulator">Simulador</TabsTrigger>
            <TabsTrigger value="categories">Categorias</TabsTrigger>
            <TabsTrigger value="compound-interest">Juros Compostos</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="bg-white shadow-lg">
                <CardHeader>
                  <CardTitle>Evolução das Despesas</CardTitle>
                  <CardDescription>Últimos 30 dias</CardDescription>
                </CardHeader>
                <CardContent>
                  <ExpenseChart expenses={expenses} />
                </CardContent>
              </Card>

              <Card className="bg-white shadow-lg">
                <CardHeader>
                  <CardTitle>Status do Orçamento</CardTitle>
                  <CardDescription>Progresso mensal</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {budgets.map((budget) => {
                    const spentAmount = calculateSpentForBudget(budget.category)
                    const budgetAmount = budget.amount || 0
                    const remainingAmount = Math.max(budgetAmount - spentAmount, 0)
                    return (
                      <div key={budget.id || budget.category} className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-lg">{budget.category}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div className="text-center p-2 bg-red-50 rounded">
                            <div className="text-xs text-gray-600 mb-1">Gasto</div>
                            <div className="font-bold text-red-600">R${(spentAmount || 0).toFixed(2)}</div>
                          </div>
                          <div className="text-center p-2 bg-blue-50 rounded">
                            <div className="text-xs text-gray-600 mb-1">de</div>
                            <div className="font-bold text-blue-600">R${budgetAmount.toFixed(2)}</div>
                          </div>
                          <div className="text-center p-2 bg-green-50 rounded">
                            <div className="text-xs text-gray-600 mb-1">Restante</div>
                            <div className="font-bold text-green-600">R${remainingAmount.toFixed(2)}</div>
                          </div>
                        </div>
                        <Progress value={((spentAmount || 0) / (budgetAmount || 1)) * 100} className="h-2" />
                      </div>
                    )
                  })}
                </CardContent>
              </Card>
            </div>

            {/* Recent Transactions */}
            <Card className="bg-white shadow-lg">
              <CardHeader>
                <CardTitle>Transações Recentes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {expenses.slice(0, 5).map((expense) => (
                    <div key={expense.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-3 h-3 rounded-full ${expense.type === "income" ? "bg-green-500" : "bg-red-500"}`}
                        />
                        <div>
                          <p className="font-medium">{expense.description}</p>
                          <p className="text-sm text-gray-500">
                            {expense.category} • {expense.date}
                          </p>
                        </div>
                      </div>
                      <div className={`font-bold ${expense.type === "income" ? "text-green-600" : "text-red-600"}`}>
                        {expense.type === "income" ? "+" : "-"}R${(expense.amount || 0).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="expenses">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Gerenciar Despesas</h2>
                <Button onClick={() => setShowExpenseForm(true)} className="bg-blue-600 hover:bg-blue-700">
                  <PlusCircle className="w-4 h-4 mr-2" />
                  Adicionar Transação
                </Button>
              </div>

              {/* Total Expenses Summary */}
              <Card className="bg-white shadow-lg">
                <CardHeader>
                  <CardTitle>Resumo Financeiro</CardTitle>
                  <CardDescription>Visão geral das suas transações</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-200">
                      <div>
                        <span className="text-sm font-medium text-red-800">Total Despesas</span>
                        <p className="text-2xl font-bold text-red-600">
                          R${expenses.filter(e => e.type === "expense").reduce((sum, e) => sum + (e.amount || 0), 0).toFixed(2)}
                        </p>
                      </div>
                      <div className="p-2 bg-red-100 rounded-full">
                        <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                        </svg>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200">
                      <div>
                        <span className="text-sm font-medium text-green-800">Total Receitas</span>
                        <p className="text-2xl font-bold text-green-600">
                          R${expenses.filter(e => e.type === "income").reduce((sum, e) => sum + (e.amount || 0), 0).toFixed(2)}
                        </p>
                      </div>
                      <div className="p-2 bg-green-100 rounded-full">
                        <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                        </svg>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <div>
                        <span className="text-sm font-medium text-blue-800">Saldo</span>
                        <p className={`text-2xl font-bold ${
                          expenses.filter(e => e.type === "income").reduce((sum, e) => sum + (e.amount || 0), 0) -
                          expenses.filter(e => e.type === "expense").reduce((sum, e) => sum + (e.amount || 0), 0) >= 0
                            ? "text-green-600" : "text-red-600"
                        }`}>
                          R${(
                            expenses.filter(e => e.type === "income").reduce((sum, e) => sum + (e.amount || 0), 0) -
                            expenses.filter(e => e.type === "expense").reduce((sum, e) => sum + (e.amount || 0), 0)
                          ).toFixed(2)}
                        </p>
                      </div>
                      <div className="p-2 bg-blue-100 rounded-full">
                        <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-white shadow-lg">
                <CardHeader>
                  <CardTitle>Filtrar por Período</CardTitle>
                  <CardDescription>Selecione um período para filtrar as transações</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col sm:flex-row gap-4 items-end">
                    <div className="flex-1">
                      <label htmlFor="start-date" className="block text-sm font-medium text-gray-700 mb-1">
                        Data de Início
                      </label>
                      <input
                        id="start-date"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="flex-1">
                      <label htmlFor="end-date" className="block text-sm font-medium text-gray-700 mb-1">
                        Data de Fim
                      </label>
                      <input
                        id="end-date"
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setStartDate("")
                        setEndDate("")
                      }}
                      className="whitespace-nowrap"
                    >
                      Limpar Filtros
                    </Button>
                  </div>
                  {(startDate || endDate) && (
                    <div className="mt-3 space-y-2">
                      <div className="text-sm text-gray-600">
                        {startDate && endDate
                          ? `Mostrando transações de ${new Date(startDate).toLocaleDateString("pt-BR")} até ${new Date(endDate).toLocaleDateString("pt-BR")}`
                          : startDate
                            ? `Mostrando transações a partir de ${new Date(startDate).toLocaleDateString("pt-BR")}`
                            : `Mostrando transações até ${new Date(endDate).toLocaleDateString("pt-BR")}`}
                      </div>
                      <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                        <span className="text-sm font-medium text-red-800">Total Despesas no Período:</span>
                        <span className="text-lg font-bold text-red-600">
                          R${getFilteredExpensesTotal().toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="bg-white shadow-lg">
                <CardHeader>
                  <CardTitle>Todas as Transações</CardTitle>
                  <CardDescription>
                    {getFilteredExpenses().length === expenses.length
                      ? "Lista completa das suas receitas e despesas"
                      : `${getFilteredExpenses().length} de ${expenses.length} transações (filtradas)`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {getFilteredExpenses().length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <p>
                        {expenses.length === 0
                          ? "Nenhuma transação encontrada"
                          : "Nenhuma transação encontrada no período selecionado"}
                      </p>
                      <p className="text-sm">
                        {expenses.length === 0
                          ? "Adicione sua primeira transação para começar"
                          : "Tente ajustar o período de busca"}
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left py-3 px-4 font-medium">Data</th>
                            <th className="text-left py-3 px-4 font-medium">Descrição</th>
                            <th className="text-left py-3 px-4 font-medium">Categoria</th>
                            <th className="text-left py-3 px-4 font-medium">Tipo</th>
                            <th className="text-right py-3 px-4 font-medium">Valor</th>
                            <th className="text-center py-3 px-4 font-medium">Ações</th>
                          </tr>
                        </thead>
                        <tbody>
                          {getFilteredExpenses().map((expense) => (
                            <tr key={expense.id} className="border-b hover:bg-gray-50">
                              <td className="py-3 px-4">{expense.date}</td>
                              <td className="py-3 px-4 font-medium">{expense.description}</td>
                              <td className="py-3 px-4">
                                <span className="px-2 py-1 bg-gray-100 rounded-full text-sm">{expense.category}</span>
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`px-2 py-1 rounded-full text-sm font-medium ${
                                    expense.type === "income"
                                      ? "bg-green-100 text-green-800"
                                      : "bg-red-100 text-red-800"
                                  }`}
                                >
                                  {expense.type === "income" ? "Receita" : "Despesa"}
                                </span>
                              </td>
                              <td
                                className={`py-3 px-4 text-right font-bold ${
                                  expense.type === "income" ? "text-green-600" : "text-red-600"
                                }`}
                              >
                                {expense.type === "income" ? "+" : "-"}R${(expense.amount || 0).toFixed(2)}
                              </td>
                              <td className="py-3 px-4 text-center">
                                <div className="flex justify-center space-x-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setEditingExpense(expense)}
                                    className="h-8 w-8 p-0"
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      if (confirm("Tem certeza que deseja excluir esta transação?")) {
                                        handleDeleteExpense(expense.id)
                                      }
                                    }}
                                    className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>

              <ExpenseForm open={showExpenseForm} onClose={() => setShowExpenseForm(false)} onSave={handleNewExpense} />

              {editingExpense && (
                <ExpenseForm
                  open={true}
                  onClose={() => setEditingExpense(null)}
                  onSave={handleUpdateExpense}
                  expense={editingExpense}
                />
              )}
            </div>
          </TabsContent>

          <TabsContent value="budgets">
            <BudgetManager budgets={budgets} setBudgets={setBudgets} expenses={expenses} />
          </TabsContent>

          <TabsContent value="simulator">
            <BudgetSimulator />
          </TabsContent>

          <TabsContent value="categories">
            <CategoryManager />
          </TabsContent>

          <TabsContent value="compound-interest">
            <CompoundInterestCalculator />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
