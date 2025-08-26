"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Trash2, Calculator, Save, TrendingUp, AlertCircle } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/components/auth/auth-provider"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface CompoundInterestCalculation {
  id?: string
  user_id?: string
  name: string
  principal_amount: number
  annual_rate: number
  compound_frequency: number
  time_years: number
  time_months?: number
  monthly_contribution: number
  calculation_date: string
  final_amount: number
  total_interest: number
  created_at?: string
}

export function CompoundInterestCalculator() {
  const { user } = useAuth()
  const [calculations, setCalculations] = useState<CompoundInterestCalculation[]>([])
  const [loading, setLoading] = useState(true)
  const [tableExists, setTableExists] = useState(true)

  const [name, setName] = useState("")
  const [principalAmount, setPrincipalAmount] = useState("")
  const [annualRate, setAnnualRate] = useState("")
  const [compoundFrequency, setCompoundFrequency] = useState("12")
  const [timeYears, setTimeYears] = useState("")
  const [timeMonths, setTimeMonths] = useState("")
  const [monthlyContribution, setMonthlyContribution] = useState("")
  const [calculationDate, setCalculationDate] = useState("")
  const [finalAmount, setFinalAmount] = useState(0)
  const [totalInterest, setTotalInterest] = useState(0)
  const [yearlyBreakdown, setYearlyBreakdown] = useState<any[]>([])

  // State for date-based calculation
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")

  useEffect(() => {
    console.log("[v0] CompoundInterestCalculator mounted, user:", user?.email)
    // Set calculation date on client side to avoid hydration mismatch
    if (!calculationDate) {
      setCalculationDate(new Date().toISOString().split("T")[0])
    }
    
    if (user) {
      loadCalculations()
    } else {
      setLoading(false)
    }
  }, [user, calculationDate])

  const loadCalculations = async () => {
    try {
      console.log("[v0] Loading calculations...")
      // Add a small delay to ensure schema cache is updated
      await new Promise(resolve => setTimeout(resolve, 100))
      
      const { data, error } = await supabase
        .from("compound_interest_calculations")
        .select("*")
        .order("created_at", { ascending: false })

      if (error) {
        console.log("[v0] Error loading calculations:", error.message)
        if (error.message.includes("Could not find the table") || error.message.includes("schema cache")) {
          console.log("[v0] Tabela compound_interest_calculations não existe ainda")
          setTableExists(false)
          setCalculations([])
        } else {
          throw error
        }
      } else {
        console.log("[v0] Calculations loaded successfully:", data?.length || 0)
        setCalculations(data || [])
        setTableExists(true)
      }
    } catch (error: any) {
      console.error("[v0] Erro ao carregar cálculos:", error)
      const errorMessage = error?.message || error?.toString() || "Erro desconhecido"
      console.error("[v0] Detalhes do erro:", {
        message: errorMessage,
        code: error?.code,
        details: error?.details,
        hint: error?.hint
      })
      setTableExists(false)
    } finally {
      setLoading(false)
    }
  }

  const calculateCompoundInterest = () => {
    try {
      console.log("[v0] Starting calculation...")
      const P = Number.parseFloat(principalAmount) || 0
      let r = (Number.parseFloat(annualRate) || 0) / 100
      const n = Number.parseInt(compoundFrequency) || 12
      const years = Number.parseInt(timeYears) || 0
      const months = Number.parseInt(timeMonths) || 0
      const t = years + (months / 12) // Convert total time to years
      const PMT = Number.parseFloat(monthlyContribution) || 0
      
      // If frequency is monthly (12), treat the rate as monthly and convert to annual
      if (n === 12) {
        r = r * 12 // Convert monthly rate to annual rate
      }

      console.log("[v0] Calculation params:", { P, r, n, t, PMT })

      if (P <= 0 || r <= 0 || (years === 0 && months === 0)) {
        alert("Por favor, preencha todos os campos com valores válidos e pelo menos um período (anos ou meses)")
        return
      }

      if (P > 999999999999999) {
        alert("Valor inicial muito alto. Máximo: R$ 999.999.999.999.999")
        return
      }

      if (r > 99.99) {
        alert("Taxa de juros muito alta. Máximo: 9999%")
        return
      }

      if (t > 100) {
        alert("Período muito longo. Máximo: 100 anos")
        return
      }

      if (PMT > 999999999999999) {
        alert("Contribuição mensal muito alta. Máximo: R$ 999.999.999.999.999")
        return
      }

      const monthlyRate = r / 12
      const totalMonths = t * 12

      const futureValuePrincipal = P * Math.pow(1 + r / n, n * t)

      let futureValueContributions = 0
      if (PMT > 0) {
        futureValueContributions = (PMT * (Math.pow(1 + monthlyRate, totalMonths) - 1)) / monthlyRate
      }

      const total = futureValuePrincipal + futureValueContributions
      const interest = total - P - PMT * totalMonths

      console.log("[v0] Calculation results:", { total, interest })

      if (!isFinite(total) || !isFinite(interest) || total > 999999999999999999999999) {
        alert("Os valores calculados são muito grandes. Tente valores menores.")
        return
      }

      setFinalAmount(total)
      setTotalInterest(interest)

      try {
        const breakdown = []
        for (let year = 1; year <= t; year++) {
          const yearlyPrincipal = P * Math.pow(1 + r / n, n * year)
          const monthsToYear = year * 12
          let yearlyContributions = 0
          if (PMT > 0) {
            yearlyContributions = (PMT * (Math.pow(1 + monthlyRate, monthsToYear) - 1)) / monthlyRate
          }
          const yearlyTotal = yearlyPrincipal + yearlyContributions
          const yearlyInterest = yearlyTotal - P - PMT * monthsToYear

          breakdown.push({
            year,
            amount: yearlyTotal,
            interest: yearlyInterest,
          })
        }
        setYearlyBreakdown(breakdown)
        console.log("[v0] Yearly breakdown calculated successfully")
      } catch (error) {
        console.error("[v0] Error calculating yearly breakdown:", error)
        setYearlyBreakdown([])
      }
    } catch (error) {
      console.error("[v0] Error in calculateCompoundInterest:", error)
      alert("Erro durante o cálculo. Verifique os valores inseridos.")
    }
  }

  const calculateCompoundInterestWithDates = () => {
    try {
      const P = Number.parseFloat(principalAmount) || 0
      let r = (Number.parseFloat(annualRate) || 0) / 100
      const PMT = Number.parseFloat(monthlyContribution) || 0
      const n = Number.parseInt(compoundFrequency) || 12
      
      // If frequency is monthly (12), treat the rate as monthly and convert to annual
      if (n === 12) {
        r = r * 12 // Convert monthly rate to annual rate
      }

      if (!startDate || !endDate) {
        alert("Por favor, selecione a data de início e a data de fim")
        return
      }

      const d1 = new Date(startDate)
      const d2 = new Date(endDate)

      if (d1 >= d2) {
        alert("A data de início deve ser anterior à data de fim")
        return
      }

      const diffTime = Math.abs(d2.getTime() - d1.getTime())
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
      const t = diffDays / 365.25

      const monthlyRate = r / 12
      const totalMonths = t * 12

      const futureValuePrincipal = P * Math.pow(1 + r / n, n * t)

      let futureValueContributions = 0
      if (PMT > 0) {
        futureValueContributions = (PMT * (Math.pow(1 + monthlyRate, totalMonths) - 1)) / monthlyRate
      }

      const total = futureValuePrincipal + futureValueContributions
      const interest = total - P - PMT * totalMonths

      if (!isFinite(total) || !isFinite(interest) || total > 999999999999999999999999) {
        alert("Os valores calculados são muito grandes. Tente valores menores.")
        return
      }

      setFinalAmount(total)
      setTotalInterest(interest)
      setYearlyBreakdown([]) // Breakdown not implemented for date range yet
    } catch (error) {
      console.error("[v0] Error in calculateCompoundInterestWithDates:", error)
      alert("Erro durante o cálculo. Verifique os valores inseridos.")
    }
  }

  const saveCalculation = async () => {
    if (!tableExists) {
      alert("A tabela do banco de dados ainda não foi criada. Execute o script SQL primeiro.")
      return
    }

    if (!name.trim()) {
      alert("Por favor, dê um nome para este cálculo")
      return
    }

    if (finalAmount === 0) {
      alert("Por favor, calcule primeiro antes de salvar")
      return
    }

    try {
      let rateToSave = (Number.parseFloat(annualRate) || 0) / 100
      const frequency = Number.parseInt(compoundFrequency) || 12
      
      // If frequency is monthly, convert monthly rate to annual for storage
      if (frequency === 12) {
        rateToSave = rateToSave * 12
      }
      
      const calculationWithDate: CompoundInterestCalculation = {
        user_id: user?.id,
        name: name.trim(),
        principal_amount: Number.parseFloat(principalAmount) || 0,
        annual_rate: rateToSave,
        compound_frequency: frequency,
        time_years: Number.parseInt(timeYears) || 0,
        time_months: Number.parseInt(timeMonths) || 0,
        monthly_contribution: Number.parseFloat(monthlyContribution) || 0,
        calculation_date: calculationDate,
        final_amount: Math.round(finalAmount * 100) / 100,
        total_interest: Math.round(totalInterest * 100) / 100,
      }

      let { data, error } = await supabase.from("compound_interest_calculations").insert([calculationWithDate]).select()

      if (error && error.message.includes("calculation_date")) {
        console.log("[v0] Coluna calculation_date não existe, salvando sem ela")
        const calculationWithoutDate = {
          user_id: user?.id,
          name: name.trim(),
          principal_amount: Number.parseFloat(principalAmount) || 0,
          annual_rate: rateToSave,
          compound_frequency: frequency,
          time_years: Number.parseInt(timeYears) || 0,
          time_months: Number.parseInt(timeMonths) || 0,
          monthly_contribution: Number.parseFloat(monthlyContribution) || 0,
          final_amount: Math.round(finalAmount * 100) / 100,
          total_interest: Math.round(totalInterest * 100) / 100,
        }

        const result = await supabase.from("compound_interest_calculations").insert([calculationWithoutDate]).select()
        data = result.data
        error = result.error
      } else if (error && (error.message.includes("time_months") || error.message.includes("'time_months' column") || error.message.includes("schema cache"))) {
        console.log("[v0] Coluna time_months não existe, salvando sem ela")
        const calculationWithoutTimeMonths = {
          user_id: user?.id,
          name: name.trim(),
          principal_amount: Number.parseFloat(principalAmount) || 0,
          annual_rate: rateToSave,
          compound_frequency: frequency,
          time_years: Number.parseInt(timeYears) || 0,
          monthly_contribution: Number.parseFloat(monthlyContribution) || 0,
          calculation_date: calculationDate,
          final_amount: Math.round(finalAmount * 100) / 100,
          total_interest: Math.round(totalInterest * 100) / 100,
        }

        const result = await supabase.from("compound_interest_calculations").insert([calculationWithoutTimeMonths]).select()
        data = result.data
        error = result.error
      }

      if (error) throw error

      if (data && data[0]) {
        setCalculations([data[0], ...calculations])
        console.log("[v0] Cálculo salvo com sucesso incluindo time_months:", data[0])
        alert("Cálculo salvo com sucesso!")
        clearForm()
      } else {
        // Handle case where no data is returned but no error occurred
        console.warn("[v0] Cálculo foi inserido mas nenhum dado foi retornado")
        alert("Cálculo salvo, mas houve um problema ao recuperar os dados. Recarregue a página para ver o resultado.")
        // Reload calculations to ensure UI is updated
        loadCalculations()
      }
    } catch (error: any) {
      console.error("[v0] Erro ao salvar cálculo:", error)
      const errorMessage = error?.message || error?.toString() || "Erro desconhecido"
      console.error("[v0] Detalhes do erro:", {
        message: errorMessage,
        code: error?.code,
        details: error?.details,
        hint: error?.hint
      })
      alert(`Erro ao salvar o cálculo: ${errorMessage}`)
    }
  }

  const deleteCalculation = async (id: string) => {
    if (!tableExists) {
      return
    }

    try {
      const { error } = await supabase.from("compound_interest_calculations").delete().eq("id", id)

      if (error) throw error

      setCalculations(calculations.filter((calc) => calc.id !== id))
    } catch (error: any) {
      console.error("[v0] Erro ao excluir cálculo:", error)
      const errorMessage = error?.message || error?.toString() || "Erro desconhecido"
      console.error("[v0] Detalhes do erro:", {
        message: errorMessage,
        code: error?.code,
        details: error?.details,
        hint: error?.hint
      })
      alert(`Erro ao excluir o cálculo: ${errorMessage}`)
    }
  }

  const loadCalculation = (calc: CompoundInterestCalculation) => {
    setName(calc.name)
    setPrincipalAmount(calc.principal_amount.toString())
    
    // Convert annual rate back to monthly if frequency is monthly
    let displayRate = calc.annual_rate * 100
    if (calc.compound_frequency === 12) {
      displayRate = displayRate / 12 // Convert annual to monthly for display
    }
    
    setAnnualRate(displayRate.toString())
    setCompoundFrequency(calc.compound_frequency.toString())
    
    // Extract years and months from stored values
    const years = calc.time_years
    const months = calc.time_months || 0 // Use stored months or extract from decimal years
    
    // If no months stored, extract from decimal time_years (for backward compatibility)
    if (calc.time_months === undefined || calc.time_months === null) {
      const totalYears = calc.time_years
      const extractedYears = Math.floor(totalYears)
      const extractedMonths = Math.round((totalYears - extractedYears) * 12)
      
      setTimeYears(extractedYears.toString())
      setTimeMonths(extractedMonths.toString())
    } else {
      setTimeYears(years.toString())
      setTimeMonths(months.toString())
    }
    setMonthlyContribution(calc.monthly_contribution.toString())
    setCalculationDate(
      calc.calculation_date || calc.created_at?.split("T")[0] || new Date().toISOString().split("T")[0],
    )
    setFinalAmount(calc.final_amount)
    setTotalInterest(calc.total_interest)
  }

  const clearForm = () => {
    setName("")
    setPrincipalAmount("")
    setAnnualRate("")
    setCompoundFrequency("12")
    setTimeYears("")
    setTimeMonths("")
    setMonthlyContribution("")
    setCalculationDate(new Date().toISOString().split("T")[0])
    setFinalAmount(0)
    setTotalInterest(0)
    setYearlyBreakdown([])
    setStartDate("")
    setEndDate("")
  }

  if (loading) {
    return <div className="text-center py-8">Carregando...</div>
  }

  if (!user) {
    return <div className="text-center py-8">Usuário não autenticado</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Calculadora de Juros Compostos</h2>
          <p className="text-gray-600">Calcule o crescimento dos seus investimentos ao longo do tempo</p>
        </div>
      </div>

      {!tableExists && (
        <Card className="bg-yellow-50 border-yellow-200">
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2 text-yellow-800">
              <AlertCircle className="h-5 w-5" />
              <div>
                <p className="font-medium">Banco de dados não configurado</p>
                <p className="text-sm">
                  A tabela para salvar cálculos ainda não foi criada. Execute o script SQL
                  "03-compound-interest-table.sql" para habilitar o salvamento de cálculos.
                </p>
                <p className="text-sm mt-1">
                  Você ainda pode usar a calculadora normalmente, mas não poderá salvar os resultados.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-white shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Calculator className="h-5 w-5" />
              <span>Parâmetros do Cálculo</span>
            </CardTitle>
            <CardDescription>Insira os valores para calcular os juros compostos</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="by_period">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="by_period">Por Período</TabsTrigger>
                <TabsTrigger value="by_date">Por Data</TabsTrigger>
              </TabsList>
              <TabsContent value="by_period" className="space-y-4 pt-4">
                <div>
                  <Label htmlFor="name">Nome do Cálculo</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Investimento Tesouro Direto"
                  />
                </div>

                <div>
                  <Label htmlFor="calculation-date">Data do Cálculo</Label>
                  <Input
                    id="calculation-date"
                    type="date"
                    value={calculationDate || new Date().toISOString().split("T")[0]}
                    onChange={(e) => setCalculationDate(e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="principal">Valor Inicial (R$)</Label>
                  <Input
                    id="principal"
                    type="number"
                    value={principalAmount}
                    onChange={(e) => setPrincipalAmount(e.target.value)}
                    placeholder="10000"
                  />
                </div>

                <div>
                  <Label htmlFor="rate">
                    {compoundFrequency === "12" ? "Taxa de Juros Mensal (%)" : "Taxa de Juros Anual (%)"}
                  </Label>
                  <Input
                    id="rate"
                    type="number"
                    step="0.01"
                    value={annualRate}
                    onChange={(e) => setAnnualRate(e.target.value)}
                    placeholder={compoundFrequency === "12" ? "0.875" : "10.5"}
                  />
                </div>

                <div>
                  <Label htmlFor="frequency">Frequência de Capitalização</Label>
                  <Select value={compoundFrequency} onValueChange={setCompoundFrequency}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Anual</SelectItem>
                      <SelectItem value="4">Trimestral</SelectItem>
                      <SelectItem value="12">Mensal</SelectItem>
                      <SelectItem value="365">Diária</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="time-years">Período - Anos</Label>
                    <Input
                      id="time-years"
                      type="number"
                      value={timeYears}
                      onChange={(e) => setTimeYears(e.target.value)}
                      placeholder="0"
                      min="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="time-months">Período - Meses</Label>
                    <Input
                      id="time-months"
                      type="number"
                      value={timeMonths}
                      onChange={(e) => setTimeMonths(e.target.value)}
                      placeholder="0"
                      min="0"
                      max="11"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="contribution">Contribuição Mensal (R$)</Label>
                  <Input
                    id="contribution"
                    type="number"
                    value={monthlyContribution}
                    onChange={(e) => setMonthlyContribution(e.target.value)}
                    placeholder="500"
                  />
                </div>

                <div className="flex space-x-2">
                  <Button onClick={calculateCompoundInterest} className="flex-1 bg-blue-600 hover:bg-blue-700">
                    <Calculator className="w-4 h-4 mr-2" />
                    Calcular
                  </Button>
                  <Button onClick={clearForm} variant="outline">
                    Limpar
                  </Button>
                </div>
              </TabsContent>
              <TabsContent value="by_date" className="space-y-4 pt-4">
                <div>
                  <Label htmlFor="start-date">Data de Início</Label>
                  <Input
                    id="start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="end-date">Data de Fim</Label>
                  <Input
                    id="end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="principal-date">Valor Inicial (R$)</Label>
                  <Input
                    id="principal-date"
                    type="number"
                    value={principalAmount}
                    onChange={(e) => setPrincipalAmount(e.target.value)}
                    placeholder="10000"
                  />
                </div>
                <div>
                  <Label htmlFor="rate-date">
                    {compoundFrequency === "12" ? "Taxa de Juros Mensal (%)" : "Taxa de Juros Anual (%)"}
                  </Label>
                  <Input
                    id="rate-date"
                    type="number"
                    step="0.01"
                    value={annualRate}
                    onChange={(e) => setAnnualRate(e.target.value)}
                    placeholder={compoundFrequency === "12" ? "0.875" : "10.5"}
                  />
                </div>
                <div>
                  <Label htmlFor="frequency-date">Frequência de Capitalização</Label>
                  <Select value={compoundFrequency} onValueChange={setCompoundFrequency}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Anual</SelectItem>
                      <SelectItem value="4">Trimestral</SelectItem>
                      <SelectItem value="12">Mensal</SelectItem>
                      <SelectItem value="365">Diária</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="contribution-date">Contribuição Mensal (R$)</Label>
                  <Input
                    id="contribution-date"
                    type="number"
                    value={monthlyContribution}
                    onChange={(e) => setMonthlyContribution(e.target.value)}
                    placeholder="500"
                  />
                </div>
                <div className="flex space-x-2">
                  <Button onClick={calculateCompoundInterestWithDates} className="flex-1 bg-blue-600 hover:bg-blue-700">
                    <Calculator className="w-4 h-4 mr-2" />
                    Calcular
                  </Button>
                  <Button onClick={clearForm} variant="outline">
                    Limpar
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card className="bg-white shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <TrendingUp className="h-5 w-5" />
              <span>Resultados</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {finalAmount > 0 ? (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <p className="text-sm text-gray-600">Valor Final</p>
                    <p className="text-2xl font-bold text-green-600">R${finalAmount.toFixed(2)}</p>
                  </div>
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm text-gray-600">Juros Ganhos</p>
                    <p className="text-2xl font-bold text-blue-600">R${totalInterest.toFixed(2)}</p>
                  </div>
                </div>

                <Button
                  onClick={saveCalculation}
                  className="w-full bg-green-600 hover:bg-green-700"
                  disabled={!tableExists}
                >
                  <Save className="w-4 h-4 mr-2" />
                  {tableExists ? "Salvar Cálculo" : "Salvar (Indisponível)"}
                </Button>

                {yearlyBreakdown.length > 0 && (
                  <div className="mt-6">
                    <h4 className="font-semibold mb-3">Evolução Anual</h4>
                    <div className="max-h-64 overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left py-2">Ano</th>
                            <th className="text-right py-2">Valor Total</th>
                            <th className="text-right py-2">Juros</th>
                          </tr>
                        </thead>
                        <tbody>
                          {yearlyBreakdown.map((item) => (
                            <tr key={item.year} className="border-b">
                              <td className="py-2">{item.year}</td>
                              <td className="text-right py-2">R${item.amount.toFixed(2)}</td>
                              <td className="text-right py-2 text-green-600">R${item.interest.toFixed(2)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Calculator className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Preencha os campos e clique em "Calcular" para ver os resultados</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="bg-white shadow-lg">
        <CardHeader>
          <CardTitle>Cálculos Salvos</CardTitle>
          <CardDescription>Histórico dos seus cálculos de juros compostos</CardDescription>
        </CardHeader>
        <CardContent>
          {!tableExists ? (
            <div className="text-center py-8 text-gray-500">
              <AlertCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Funcionalidade de salvamento indisponível</p>
              <p className="text-sm">Execute o script SQL para habilitar o histórico de cálculos</p>
            </div>
          ) : calculations.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
.
              <p>Nenhum cálculo salvo ainda</p>
              <p className="text-sm">Faça um cálculo e salve para ver o histórico</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">Nome</th>
                    <th className="text-left py-3 px-4 font-medium">Data</th>
                    <th className="text-right py-3 px-4 font-medium">Valor Inicial</th>
                    <th className="text-right py-3 px-4 font-medium">Taxa Anual (%)</th>
                    <th className="text-right py-3 px-4 font-medium">Taxa Mensal (%)</th>
                    <th className="text-right py-3 px-4 font-medium">Período</th>
                    <th className="text-right py-3 px-4 font-medium">Valor Final</th>
                    <th className="text-center py-3 px-4 font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {calculations.map((calc) => {
                    // Calculate monthly rate from annual rate
                    const monthlyRate = (calc.annual_rate * 100) / 12
                    
                    // Format period display
                    const years = calc.time_years
                    const months = calc.time_months !== undefined ? calc.time_months : Math.round((calc.time_years - Math.floor(calc.time_years)) * 12)
                    
                    let periodDisplay = ""
                    
                    if (years > 0 && months > 0) {
                      periodDisplay = `${years} ano${years > 1 ? 's' : ''} e ${months} mês${months > 1 ? 'es' : ''}`
                    } else if (years > 0) {
                      periodDisplay = `${years} ano${years > 1 ? 's' : ''}`
                    } else {
                      periodDisplay = `${months} mês${months > 1 ? 'es' : ''}`
                    }
                    
                    return (
                    <tr key={calc.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4 font-medium">{calc.name}</td>
                      <td className="py-3 px-4">
                        {calc.calculation_date
                          ? new Date(calc.calculation_date).toLocaleDateString("pt-BR")
                          : calc.created_at
                            ? new Date(calc.created_at).toLocaleDateString("pt-BR")
                            : "N/A"}
                      </td>
                      <td className="py-3 px-4 text-right">R${calc.principal_amount.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right">{(calc.annual_rate * 100).toFixed(2)}%</td>
                      <td className="py-3 px-4 text-right">{monthlyRate.toFixed(3)}%</td>
                      <td className="py-3 px-4 text-right">{periodDisplay}</td>
                      <td className="py-3 px-4 text-right font-bold text-green-600">
                        R${calc.final_amount.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex justify-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => loadCalculation(calc)}
                            className="h-8 px-3"
                          >
                            Carregar
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              if (confirm("Tem certeza que deseja excluir este cálculo?")) {
                                deleteCalculation(calc.id!)
                              }
                            }}
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
