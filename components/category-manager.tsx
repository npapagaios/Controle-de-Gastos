"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { PlusCircle, Edit, Trash2, Tag } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { supabase } from "@/lib/supabase"

const defaultCategories = [
  { name: "Supermercado", color: "#10B981" },
  { name: "Transporte", color: "#3B82F6" },
  { name: "Lazer", color: "#8B5CF6" },
  { name: "Saúde", color: "#EF4444" },
  { name: "Roupas", color: "#F59E0B" },
  { name: "Casa", color: "#6B7280" },
  { name: "Salário", color: "#059669" },
  { name: "Outros", color: "#6366F1" },
]

const colors = [
  "#3B82F6", // blue
  "#10B981", // green
  "#F59E0B", // yellow
  "#EF4444", // red
  "#8B5CF6", // purple
  "#EC4899", // pink
  "#6366F1", // indigo
  "#F97316", // orange
]

export function CategoryManager() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [formData, setFormData] = useState({
    name: "",
    color: "#3B82F6",
  })

  const loadCategories = async () => {
    try {
      console.log("[v0] Loading categories from database...")

      let { data, error } = await supabase
        .from("categories")
        .select("id, name, color")
        .order("name", { ascending: true })

      // If id column doesn't exist, try without it
      if (error && error.message.includes("column categories.id does not exist")) {
        console.log("[v0] ID column doesn't exist, loading without it...")
        const { data: dataWithoutId, error: errorWithoutId } = await supabase
          .from("categories")
          .select("name, color")
          .order("name", { ascending: true })

        if (errorWithoutId) {
          throw errorWithoutId
        }

        // Add sequential IDs for frontend use
        data = dataWithoutId?.map((cat, index) => ({ ...cat, id: `temp_${index}` })) || []
      } else if (error) {
        console.log("[v0] Error loading categories:", error)
        throw error
      }

      console.log("[v0] Categories loaded:", data)

      if (data.length === 0) {
        console.log("[v0] No categories found, inserting defaults...")
        const { data: insertedData, error: insertError } = await supabase
          .from("categories")
          .insert(defaultCategories)
          .select("name, color") // Don't try to select id if it doesn't exist

        if (insertError) {
          console.log("[v0] Error inserting default categories:", insertError)
          throw insertError
        }
        console.log("[v0] Default categories inserted:", insertedData)
        // Add sequential IDs for frontend use
        const categoriesWithIds = insertedData?.map((cat, index) => ({ ...cat, id: `temp_${index}` })) || []
        setCategories(categoriesWithIds)
      } else {
        setCategories(data)
      }
    } catch (error) {
      console.error("Error loading categories:", error)
      alert(`Erro ao carregar categorias: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCategories()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name) return

    try {
      if (editingCategory) {
        console.log("[v0] Updating category:", editingCategory)

        const isTemporaryId = typeof editingCategory.id === "string" && editingCategory.id.startsWith("temp_")

        let updateQuery
        if (isTemporaryId) {
          // Use name as identifier
          updateQuery = supabase
            .from("categories")
            .update({
              name: formData.name,
              color: formData.color,
            })
            .eq("name", editingCategory.name)
        } else {
          // Use id as identifier
          updateQuery = supabase
            .from("categories")
            .update({
              name: formData.name,
              color: formData.color,
            })
            .eq("id", editingCategory.id)
        }

        const { data, error } = await updateQuery.select("name, color")

        if (error) {
          console.log("[v0] Error updating category:", error)
          throw error
        }

        console.log("[v0] Category updated:", data)
        // Update local state
        setCategories(
          categories.map((c) =>
            (isTemporaryId ? c.name === editingCategory.name : c.id === editingCategory.id)
              ? { ...data[0], id: c.id }
              : c,
          ),
        )
      } else {
        console.log("[v0] Creating new category...")
        const { data, error } = await supabase
          .from("categories")
          .insert([
            {
              name: formData.name,
              color: formData.color,
            },
          ])
          .select("name, color")

        if (error) {
          console.log("[v0] Error creating category:", error)
          throw error
        }

        console.log("[v0] Category created:", data)
        // Add temporary ID for frontend
        const newCategory = { ...data[0], id: `temp_${Date.now()}` }
        setCategories([...categories, newCategory])
      }

      setFormData({ name: "", color: "#3B82F6" })
      setEditingCategory(null)
      setShowForm(false)
    } catch (error) {
      console.error("Error saving category:", error)
      alert(`Erro ao salvar categoria: ${error.message}`)
    }
  }

  const handleEdit = (category: any) => {
    console.log("[v0] Editing category with full data:", category)
    if (!category) {
      alert("Erro: categoria não encontrada")
      return
    }

    if (!category.id) {
      console.error("[v0] Category missing ID:", category)
      alert("Erro: ID da categoria não encontrado. Recarregue a página.")
      return
    }

    setEditingCategory(category)
    setFormData({
      name: category.name,
      color: category.color,
    })
    setShowForm(true)
  }

  const handleDelete = async (categoryToDelete: any) => {
    console.log("[v0] Attempting to delete category:", categoryToDelete)

    if (!categoryToDelete || (!categoryToDelete.id && !categoryToDelete.name)) {
      console.error("[v0] Invalid category for deletion:", categoryToDelete)
      alert("Erro: dados da categoria inválidos. Recarregue a página.")
      return
    }

    if (!confirm(`Tem certeza que deseja excluir a categoria "${categoryToDelete.name}"?`)) {
      return
    }

    try {
      console.log("[v0] Checking if category is in use...")

      // Check if category is used in budgets
      const { data: budgets, error: budgetError } = await supabase
        .from("budgets")
        .select("category")
        .eq("category", categoryToDelete.name)
        .limit(1)

      if (budgetError) {
        console.log("[v0] Error checking budgets:", budgetError)
        alert(`Erro ao verificar dependências: ${budgetError.message}`)
        return
      }

      // Check if category is used in expenses
      const { data: expenses, error: expenseError } = await supabase
        .from("expenses")
        .select("category")
        .eq("category", categoryToDelete.name)
        .limit(1)

      if (expenseError) {
        console.log("[v0] Error checking expenses:", expenseError)
        alert(`Erro ao verificar dependências: ${expenseError.message}`)
        return
      }

      // If category is in use, prevent deletion
      if ((budgets && budgets.length > 0) || (expenses && expenses.length > 0)) {
        const usedIn = []
        if (budgets && budgets.length > 0) usedIn.push("orçamentos")
        if (expenses && expenses.length > 0) usedIn.push("transações")

        alert(
          `Não é possível excluir a categoria "${categoryToDelete.name}" porque ela está sendo usada em ${usedIn.join(" e ")}. Primeiro remova ou altere essas referências.`,
        )
        return
      }

      console.log("[v0] Category is not in use, proceeding with deletion...")
      console.log("[v0] Deleting category:", categoryToDelete.name)

      const { error } = await supabase.from("categories").delete().eq("name", categoryToDelete.name)

      if (error) {
        console.log("[v0] Error deleting category:", error)
        throw error
      }

      console.log("[v0] Category deleted successfully")
      setCategories(categories.filter((c) => c.name !== categoryToDelete.name))
      alert("Categoria excluída com sucesso!")
    } catch (error) {
      console.error("Error deleting category:", error)
      alert(`Erro ao excluir categoria: ${error.message}`)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">Gerenciar Categorias</h2>
        </div>
        <div className="text-center py-8">
          <p className="text-gray-500">Carregando categorias...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Gerenciar Categorias</h2>
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <PlusCircle className="w-4 h-4 mr-2" />
              Nova Categoria
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingCategory ? "Editar Categoria" : "Nova Categoria"}</DialogTitle>
              <DialogDescription>Crie ou modifique uma categoria para organizar suas transações</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome da Categoria</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Compras, Combustível, Academia..."
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Colore</Label>
                <div className="flex flex-wrap gap-2">
                  {colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`w-8 h-8 rounded-full border-2 ${
                        formData.color === color ? "border-gray-400" : "border-gray-200"
                      }`}
                      style={{ backgroundColor: color }}
                      onClick={() => setFormData({ ...formData, color })}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                  {editingCategory ? "Atualizar" : "Criar"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((category) => (
          <Card key={category.id || category.name} className="bg-white shadow-lg">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                <div className="flex items-center space-x-3">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: category.color }} />
                  <div>
                    <CardTitle className="text-lg">{category.name}</CardTitle>
                    <p className="text-xs text-gray-400">ID: {category.id || "N/A"}</p>
                  </div>
                </div>
                <div className="flex space-x-1">
                  <Button variant="ghost" size="sm" onClick={() => handleEdit(category)}>
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(category)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Badge variant="outline" className="flex items-center gap-1 w-fit">
                <Tag className="w-3 h-3" />
                {category.name}
              </Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      {categories.length === 0 && (
        <Card className="bg-white shadow-lg">
          <CardContent className="text-center py-8">
            <Tag className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <p className="text-gray-500 mb-4">Nenhuma categoria configurada</p>
            <Button onClick={() => setShowForm(true)} className="bg-blue-600 hover:bg-blue-700">
              <PlusCircle className="w-4 h-4 mr-2" />
              Crie sua primeira categoria
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
