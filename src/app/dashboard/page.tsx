'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuth } from '@/contexts/AuthContext'
import { Calendar, Plus, Utensils } from 'lucide-react'
import { format, subDays } from 'date-fns'
import Link from 'next/link'
import { Navigation } from '@/components/Navigation'

interface DailySummary {
  calories: number
  protein: number
  carbs: number
  fat: number
  meals: {
    breakfast: number
    lunch: number
    dinner: number
    snack: number
  }
}

export default function DashboardPage() {
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [dailySummary, setDailySummary] = useState<DailySummary>({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    meals: { breakfast: 0, lunch: 0, dinner: 0, snack: 0 }
  })
  const [isLoading, setIsLoading] = useState(true)
  const { user } = useAuth()

  useEffect(() => {
    if (user) {
      fetchDailyData()
    }
  }, [selectedDate, user])

  const fetchDailyData = async () => {
    if (!user) return

    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd')
      const response = await fetch(`/api/daily-summary?date=${dateStr}&userId=${user.id}`)
      
      if (response.ok) {
        const data = await response.json()
        setDailySummary(data)
      }
    } catch (error) {
      console.error('Error fetching daily data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const getCalorieProgress = () => {
    if (!user?.calorieTarget) return 0
    return Math.min((dailySummary.calories / user.calorieTarget) * 100, 100)
  }

  const getMacroProgress = (current: number, target: number | null | undefined) => {
    if (!target) return 0
    return Math.min((current / target) * 100, 100)
  }

  const getRemainingCalories = () => {
    if (!user?.calorieTarget) return 0
    return Math.max(user.calorieTarget - dailySummary.calories, 0)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-32 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="max-w-6xl mx-auto p-4 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600">Track your daily nutrition</p>
          </div>
          
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-gray-500" />
            <Select
              value={format(selectedDate, 'yyyy-MM-dd')}
              onValueChange={(value) => setSelectedDate(new Date(value))}
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[0, 1, 2, 3, 4, 5, 6].map((days) => {
                  const date = subDays(new Date(), days)
                  return (
                    <SelectItem key={days} value={format(date, 'yyyy-MM-dd')}>
                      {format(date, days === 0 ? 'Today' : 'MMM dd, yyyy')}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Calorie Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Utensils className="h-5 w-5" />
                Calorie Summary
              </CardTitle>
              <CardDescription>
                {format(selectedDate, 'EEEE, MMMM d, yyyy')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center">
                <div className="text-3xl font-bold text-primary">
                  {dailySummary.calories.toFixed(0)}
                </div>
                <div className="text-sm text-gray-500">
                  of {user?.calorieTarget?.toFixed(0) || 'N/A'} calories
                </div>
              </div>
              
              <Progress value={getCalorieProgress()} className="h-3" />
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-gray-500">Consumed</div>
                  <div className="font-semibold">{dailySummary.calories.toFixed(0)}</div>
                </div>
                <div>
                  <div className="text-gray-500">Remaining</div>
                  <div className="font-semibold text-green-600">
                    {getRemainingCalories().toFixed(0)}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Macros */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Macronutrients</CardTitle>
                <CardDescription>Daily macro breakdown</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Protein */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Protein</span>
                      <span className="text-sm text-gray-500">
                        {dailySummary.protein.toFixed(1)}g / {user?.proteinTarget?.toFixed(1) || 'N/A'}g
                      </span>
                    </div>
                    <Progress 
                      value={getMacroProgress(dailySummary.protein, user?.proteinTarget)} 
                      className="h-2"
                    />
                  </div>

                  {/* Carbs */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Carbohydrates</span>
                      <span className="text-sm text-gray-500">
                        {dailySummary.carbs.toFixed(1)}g / {user?.carbTarget?.toFixed(1) || 'N/A'}g
                      </span>
                    </div>
                    <Progress 
                      value={getMacroProgress(dailySummary.carbs, user?.carbTarget)} 
                      className="h-2"
                    />
                  </div>

                  {/* Fat */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Fat</span>
                      <span className="text-sm text-gray-500">
                        {dailySummary.fat.toFixed(1)}g / {user?.fatTarget?.toFixed(1) || 'N/A'}g
                      </span>
                    </div>
                    <Progress 
                      value={getMacroProgress(dailySummary.fat, user?.fatTarget)} 
                      className="h-2"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Meals Summary */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Meals</CardTitle>
                <CardDescription>Calories by meal type</CardDescription>
              </div>
              <Button asChild>
                <Link href="/food-logger">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Food
                </Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { name: 'Breakfast', type: 'breakfast', calories: dailySummary.meals.breakfast },
                { name: 'Lunch', type: 'lunch', calories: dailySummary.meals.lunch },
                { name: 'Dinner', type: 'dinner', calories: dailySummary.meals.dinner },
                { name: 'Snacks', type: 'snack', calories: dailySummary.meals.snack }
              ].map((meal) => (
                <div key={meal.type} className="text-center p-4 border rounded-lg">
                  <div className="text-2xl font-bold text-primary">
                    {meal.calories.toFixed(0)}
                  </div>
                  <div className="text-sm text-gray-500">{meal.name}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}