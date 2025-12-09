'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/contexts/AuthContext'
import { Search, Plus, Trash2, Edit } from 'lucide-react'
import { format } from 'date-fns'
import { Navigation } from '@/components/Navigation'

interface Food {
  id: string
  name: string
  brand?: string
  calories: number
  protein: number
  carbs: number
  fat: number
  servingSize: number
}

interface DailyLog {
  id: string
  foodId: string
  quantity: number
  mealType: string
  food: Food
}

export default function FoodLoggerPage() {
  const [foods, setFoods] = useState<Food[]>([])
  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedFood, setSelectedFood] = useState<Food | null>(null)
  const [quantity, setQuantity] = useState('')
  const [mealType, setMealType] = useState('')
  const [isAddFoodOpen, setIsAddFoodOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const { user } = useAuth()

  // New food form state
  const [newFood, setNewFood] = useState({
    name: '',
    brand: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
    servingSize: '100'
  })

  useEffect(() => {
    if (user) {
      fetchFoods()
      fetchDailyLogs()
    }
  }, [user])

  const fetchFoods = async () => {
    try {
      const response = await fetch('/api/foods')
      if (response.ok) {
        const data = await response.json()
        setFoods(data)
      }
    } catch (error) {
      console.error('Error fetching foods:', error)
    }
  }

  const fetchDailyLogs = async () => {
    if (!user) return

    try {
      const today = format(new Date(), 'yyyy-MM-dd')
      const response = await fetch(`/api/daily-logs?date=${today}&userId=${user.id}`)
      if (response.ok) {
        const data = await response.json()
        setDailyLogs(data)
      }
    } catch (error) {
      console.error('Error fetching daily logs:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddFood = async () => {
    if (!selectedFood || !quantity || !mealType || !user) return

    try {
      const response = await fetch('/api/daily-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          foodId: selectedFood.id,
          quantity: parseFloat(quantity),
          mealType
        })
      })

      if (response.ok) {
        setSelectedFood(null)
        setQuantity('')
        setMealType('')
        fetchDailyLogs()
      }
    } catch (error) {
      console.error('Error adding food:', error)
    }
  }

  const handleCreateFood = async () => {
    if (!user) return

    try {
      const response = await fetch('/api/foods', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newFood,
          createdBy: user.id
        })
      })

      if (response.ok) {
        setNewFood({
          name: '',
          brand: '',
          calories: '',
          protein: '',
          carbs: '',
          fat: '',
          servingSize: '100'
        })
        setIsAddFoodOpen(false)
        fetchFoods()
      }
    } catch (error) {
      console.error('Error creating food:', error)
    }
  }

  const handleDeleteLog = async (logId: string) => {
    try {
      const response = await fetch(`/api/daily-logs/${logId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        fetchDailyLogs()
      }
    } catch (error) {
      console.error('Error deleting log:', error)
    }
  }

  const filteredFoods = foods.filter(food =>
    food.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    food.brand?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getMealCalories = (mealType: string) => {
    return dailyLogs
      .filter(log => log.mealType === mealType)
      .reduce((total, log) => {
        const multiplier = log.quantity / log.food.servingSize
        return total + (log.food.calories * multiplier)
      }, 0)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="h-96 bg-gray-200 rounded"></div>
              <div className="h-96 bg-gray-200 rounded"></div>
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
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Food Logger</h1>
          <p className="text-gray-600">Track your daily nutrition intake</p>
        </div>

        {/* Today's Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { name: 'Breakfast', type: 'breakfast' },
            { name: 'Lunch', type: 'lunch' },
            { name: 'Dinner', type: 'dinner' },
            { name: 'Snacks', type: 'snack' }
          ].map((meal) => (
            <Card key={meal.type}>
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-primary">
                  {getMealCalories(meal.type).toFixed(0)}
                </div>
                <div className="text-sm text-gray-500">{meal.name}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Food Search and Selection */}
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Search Foods</CardTitle>
                  <Dialog open={isAddFoodOpen} onOpenChange={setIsAddFoodOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Custom Food
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add Custom Food</DialogTitle>
                        <DialogDescription>
                          Create a new food item that's not in our database
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="foodName">Food Name</Label>
                            <Input
                              id="foodName"
                              value={newFood.name}
                              onChange={(e) => setNewFood({...newFood, name: e.target.value})}
                              placeholder="e.g., Chicken Breast"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="brand">Brand (Optional)</Label>
                            <Input
                              id="brand"
                              value={newFood.brand}
                              onChange={(e) => setNewFood({...newFood, brand: e.target.value})}
                              placeholder="e.g., Tyson"
                            />
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="calories">Calories</Label>
                            <Input
                              id="calories"
                              type="number"
                              value={newFood.calories}
                              onChange={(e) => setNewFood({...newFood, calories: e.target.value})}
                              placeholder="165"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="servingSize">Serving Size (g)</Label>
                            <Input
                              id="servingSize"
                              type="number"
                              value={newFood.servingSize}
                              onChange={(e) => setNewFood({...newFood, servingSize: e.target.value})}
                              placeholder="100"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="protein">Protein (g)</Label>
                            <Input
                              id="protein"
                              type="number"
                              value={newFood.protein}
                              onChange={(e) => setNewFood({...newFood, protein: e.target.value})}
                              placeholder="31"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="carbs">Carbs (g)</Label>
                            <Input
                              id="carbs"
                              type="number"
                              value={newFood.carbs}
                              onChange={(e) => setNewFood({...newFood, carbs: e.target.value})}
                              placeholder="0"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="fat">Fat (g)</Label>
                            <Input
                              id="fat"
                              type="number"
                              value={newFood.fat}
                              onChange={(e) => setNewFood({...newFood, fat: e.target.value})}
                              placeholder="3.6"
                            />
                          </div>
                        </div>

                        <Button onClick={handleCreateFood} className="w-full">
                          Create Food
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search foods..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Food List */}
            <Card>
              <CardHeader>
                <CardTitle>Food Database</CardTitle>
                <CardDescription>Click on a food to select it</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="max-h-96 overflow-y-auto space-y-2">
                  {filteredFoods.map((food) => (
                    <div
                      key={food.id}
                      className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                        selectedFood?.id === food.id
                          ? 'border-primary bg-primary/10'
                          : 'hover:bg-gray-50'
                      }`}
                      onClick={() => setSelectedFood(food)}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-medium">{food.name}</div>
                          {food.brand && (
                            <div className="text-sm text-gray-500">{food.brand}</div>
                          )}
                        </div>
                        <Badge variant="secondary">
                          {food.calories} cal / {food.servingSize}g
                        </Badge>
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        P: {food.protein}g | C: {food.carbs}g | F: {food.fat}g
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Add Food Form */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Add to Today's Log</CardTitle>
                <CardDescription>
                  {selectedFood ? `Selected: ${selectedFood.name}` : 'Select a food first'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedFood ? (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="quantity">Quantity (grams)</Label>
                      <Input
                        id="quantity"
                        type="number"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        placeholder={selectedFood.servingSize.toString()}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="mealType">Meal Type</Label>
                      <Select value={mealType} onValueChange={setMealType}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select meal type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="breakfast">Breakfast</SelectItem>
                          <SelectItem value="lunch">Lunch</SelectItem>
                          <SelectItem value="dinner">Dinner</SelectItem>
                          <SelectItem value="snack">Snack</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {quantity && (
                      <div className="p-3 bg-gray-50 rounded-lg">
                        <div className="text-sm font-medium mb-2">Nutrition Info</div>
                        <div className="space-y-1 text-xs">
                          <div>Calories: {((selectedFood.calories * parseFloat(quantity)) / selectedFood.servingSize).toFixed(0)}</div>
                          <div>Protein: {((selectedFood.protein * parseFloat(quantity)) / selectedFood.servingSize).toFixed(1)}g</div>
                          <div>Carbs: {((selectedFood.carbs * parseFloat(quantity)) / selectedFood.servingSize).toFixed(1)}g</div>
                          <div>Fat: {((selectedFood.fat * parseFloat(quantity)) / selectedFood.servingSize).toFixed(1)}g</div>
                        </div>
                      </div>
                    )}

                    <Button 
                      onClick={handleAddFood} 
                      className="w-full"
                      disabled={!quantity || !mealType}
                    >
                      Add to Log
                    </Button>
                  </>
                ) : (
                  <div className="text-center text-gray-500 py-8">
                    Select a food from the database to add it to your log
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Today's Logs */}
            <Card>
              <CardHeader>
                <CardTitle>Today's Log</CardTitle>
                <CardDescription>Foods you've logged today</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {dailyLogs.length === 0 ? (
                    <div className="text-center text-gray-500 py-4">
                      No foods logged today
                    </div>
                  ) : (
                    dailyLogs.map((log) => (
                      <div key={log.id} className="flex items-center justify-between p-2 border rounded">
                        <div className="flex-1">
                          <div className="font-medium text-sm">{log.food.name}</div>
                          <div className="text-xs text-gray-500">
                            {log.quantity}g • {log.mealType}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">
                            {((log.food.calories * log.quantity) / log.food.servingSize).toFixed(0)} cal
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteLog(log.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}