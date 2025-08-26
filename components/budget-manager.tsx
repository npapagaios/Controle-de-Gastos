"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { PlusCircle, Edit, Trash2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { supabase, type Budget, type Category, type Expense } from "@/lib/supabase"

interface BudgetManagerProps {
  budgets: Budget[]
  setBudgets: (budgets: Budget[]) => void
  expenses: Expense[]
}

export function BudgetManager({ budgets, setBudgets, expenses }: BudgetManagerProps) {
  const [showForm, setShowForm] = useState(false)
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)

  const [formData, setFormData] = useState({
    category: "",
    amount: "",
    period: "monthly",
  })

  useEffect(() => {
    loadCategories()
  }, [])

  const loadCategories = async () => {
    try {
      const { data, error } = await supabase.from("categories").select("*").order("name")

      if (error) throw error
      setCategories(data || [])
    } catch (error) {
      console.error("Error loading categories:", error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.category || !formData.amount) return

    setLoading(true)
    try {
      if (editingBudget) {
        // Try to update by id first, if that fails, try by category
        let updateQuery = supabase.from("budgets")
          .update({
            category: formData.category,
            amount: Number.parseFloat(formData.amount),
            period: formData.period,
          })
        
        // Use id if available, otherwise use category as identifier
        if (editingBudget.id) {
          updateQuery = updateQuery.eq("id", editingBudget.id)
        } else {
          updateQuery = updateQuery.eq("category", editingBudget.category)
        }
        
        const { data, error } = await updateQuery.select()

        if (error) throw error
        
        // Update the budgets array
        if (editingBudget.id) {
          setBudgets(budgets.map((b) => (b.id === editingBudget.id ? data[0] : b)))
        } else {
          setBudgets(budgets.map((b) => (b.category === editingBudget.category ? data[0] : b)))
        }
      } else {
        const { data, error } = await supabase
          .from("budgets")
          .insert([
            {
              category: formData.category,
              amount: Number.parseFloat(formData.amount),
              period: formData.period,
            },
          ])
          .select()

        if (error) throw error
        setBudgets([...budgets, data[0]])
      }

      setFormData({ category: "", amount: "", period: "monthly" })
      setEditingBudget(null)
      setShowForm(false)
    } catch (error: any) {
      console.error("Error saving budget:", error)
      alert(`Erro ao salvar orçamento: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (budget: Budget) => {
    setEditingBudget(budget)
    setFormData({
      category: budget.category,
      amount: (budget.amount || 0).toString(),
      period: budget.period || "monthly",
    })
    setShowForm(true)
  }

  const handleDelete = async (budget: Budget) => {
    if (!confirm(`Tem certeza que deseja excluir o orçamento para ${budget.category}?`)) {
      return
    }

    try {
      console.log("[v0] Attempting to delete budget:", budget)

      // Use id if available, otherwise use category as identifier
      let deleteQuery = supabase.from("budgets").delete()
      
      if (budget.id) {
        deleteQuery = deleteQuery.eq("id", budget.id)
      } else {
        deleteQuery = deleteQuery.eq("category", budget.category)
      }
      
      const { error } = await deleteQuery

      if (error) throw error

      // Update the budgets array
      if (budget.id) {
        setBudgets(budgets.filter((b) => b.id !== budget.id))
      } else {
        setBudgets(budgets.filter((b) => b.category !== budget.category))
      }

      console.log("[v0] Budget deleted successfully")
    } catch (error: any) {
      console.error("Error deleting budget:", error)
      alert(`Erro ao excluir orçamento: ${error.message}`)
    }
  }

  const getBudgetSpent = (category: string) => {
    return (
      expenses
        .filter((e) => e.type === "expense" && e.category === category)
        .reduce((sum, e) => sum + (e.amount || 0), 0) || 0
    )
  }

  const getBudgetStatus = (spent: number, amount: number) => {
    const percentage = (spent / amount) * 100
    if (percentage >= 90) return { color: "bg-red-500", text: "Critico" }
    if (percentage >= 70) return { color: "bg-yellow-500", text: "Attenzione" }
    return { color: "bg-green-500", text: "OK" }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Gerenciar Orçamento</h2>
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <PlusCircle className="w-4 h-4 mr-2" />
              Novo Orçamento
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingBudget ? "Editar Orçamento" : "Novo Orçamento"}</DialogTitle>
              <DialogDescription>Defina um limite de gastos para uma categoria</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="category">Categoria</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.name}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Valor do Orçamento (R$)</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="0,00"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="period">Período</Label>
                <Select value={formData.period} onValueChange={(value) => setFormData({ ...formData, period: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">Semanal</SelectItem>
                    <SelectItem value="monthly">Mensal</SelectItem>
                    <SelectItem value="yearly">Anual</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700" disabled={loading}>
                  {loading ? "Salvando..." : editingBudget ? "Atualizar" : "Criar"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {budgets.map((budget) => {
          const spent = getBudgetSpent(budget.category) || 0
          const budgetAmount = budget.amount || 0
          const status = getBudgetStatus(spent, budgetAmount)
          const percentage = budgetAmount > 0 ? Math.min((spent / budgetAmount) * 100, 100) : 0

          return (
            <Card key={budget.id || budget.category} className="bg-white shadow-lg">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{budget.category}</CardTitle>
                    <CardDescription className="capitalize">{budget.period || "mensal"}</CardDescription>
                  </div>
                  <div className="flex space-x-1">
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(budget)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(budget)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-2xl font-bold">R${(spent || 0).toFixed(2)}</span>
                  <Badge className={`${status.color} text-white`}>{status.text}</Badge>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>de R${(budgetAmount || 0).toFixed(2)}</span>
                    <span>{(percentage || 0).toFixed(0)}%</span>
                  </div>
                  <Progress value={percentage} className="h-2" />
                </div>
                <div className="text-sm text-gray-500">
                  Restante: R${Math.max((budgetAmount || 0) - (spent || 0), 0).toFixed(2)}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {budgets.length === 0 && (
        <Card className="bg-white shadow-lg">
          <CardContent className="text-center py-8">
            <p className="text-gray-500 mb-4">Nenhum orçamento configurado</p>
            <Button onClick={() => setShowForm(true)} className="bg-blue-600 hover:bg-blue-700">
              <PlusCircle className="w-4 h-4 mr-2" />
              Crie seu primeiro orçamento
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
