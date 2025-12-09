'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { useAuth } from '@/contexts/AuthContext'
import { TrendingUp, Plus, Calendar } from 'lucide-react'
import { format, subDays } from 'date-fns'
import { Navigation } from '@/components/Navigation'

interface WeightHistory {
  id: string
  date: string
  weight: number
}

export default function ProgressPage() {
  const [weightHistory, setWeightHistory] = useState<WeightHistory[]>([])
  const [currentWeight, setCurrentWeight] = useState('')
  const [isAddWeightOpen, setIsAddWeightOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const { user } = useAuth()

  useEffect(() => {
    if (user) {
      fetchWeightHistory()
    }
  }, [user])

  const fetchWeightHistory = async () => {
    if (!user) return

    try {
      const response = await fetch(`/api/weight-history?userId=${user.id}`)
      if (response.ok) {
        const data = await response.json()
        setWeightHistory(data)
      }
    } catch (error) {
      console.error('Error fetching weight history:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddWeight = async () => {
    if (!currentWeight || !user) return

    try {
      const response = await fetch('/api/weight-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          weight: parseFloat(currentWeight)
        })
      })

      if (response.ok) {
        setCurrentWeight('')
        setIsAddWeightOpen(false)
        fetchWeightHistory()
      }
    } catch (error) {
      console.error('Error adding weight:', error)
    }
  }

  const getWeightTrend = () => {
    if (weightHistory.length < 2) return null
    
    const sorted = [...weightHistory].sort((a, b) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    )
    
    const firstWeight = sorted[0].weight
    const lastWeight = sorted[sorted.length - 1].weight
    const change = lastWeight - firstWeight
    
    return {
      change: change.toFixed(1),
      percentage: ((change / firstWeight) * 100).toFixed(1),
      direction: change > 0 ? 'up' : change < 0 ? 'down' : 'stable'
    }
  }

  const getAverageWeight = () => {
    if (weightHistory.length === 0) return 0
    const sum = weightHistory.reduce((acc, entry) => acc + entry.weight, 0)
    return (sum / weightHistory.length).toFixed(1)
  }

  const getWeightChart = () => {
    const sorted = [...weightHistory]
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-30) // Last 30 entries

    if (sorted.length === 0) return null

    const weights = sorted.map(entry => entry.weight)
    const minWeight = Math.min(...weights)
    const maxWeight = Math.max(...weights)
    const range = maxWeight - minWeight || 1

    return sorted.map((entry, index) => {
      const normalizedHeight = ((entry.weight - minWeight) / range) * 100
      return {
        ...entry,
        normalizedHeight,
        x: (index / (sorted.length - 1)) * 100
      }
    })
  }

  const chartData = getWeightChart()
  const trend = getWeightTrend()

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="h-64 bg-gray-200 rounded"></div>
              <div className="h-64 bg-gray-200 rounded"></div>
              <div className="h-64 bg-gray-200 rounded"></div>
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
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Progress Tracking</h1>
            <p className="text-gray-600">Monitor your weight and body composition changes</p>
          </div>
          
          <Dialog open={isAddWeightOpen} onOpenChange={setIsAddWeightOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Log Weight
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Log Today's Weight</DialogTitle>
                <DialogDescription>
                  Record your current weight to track your progress
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="weight">Weight (kg)</Label>
                  <Input
                    id="weight"
                    type="number"
                    step="0.1"
                    value={currentWeight}
                    onChange={(e) => setCurrentWeight(e.target.value)}
                    placeholder="Enter your weight"
                  />
                </div>
                <Button onClick={handleAddWeight} className="w-full">
                  Save Weight
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Current Weight</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {weightHistory.length > 0 
                  ? `${weightHistory[weightHistory.length - 1].weight.toFixed(1)} kg`
                  : 'No data'
                }
              </div>
              <p className="text-xs text-muted-foreground">
                Most recent measurement
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Average Weight</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {weightHistory.length > 0 
                  ? `${getAverageWeight()} kg`
                  : 'No data'
                }
              </div>
              <p className="text-xs text-muted-foreground">
                Over all recorded entries
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Change</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {trend ? (
                  <span className={trend.direction === 'up' ? 'text-red-600' : trend.direction === 'down' ? 'text-green-600' : 'text-gray-600'}>
                    {trend.direction === 'up' ? '+' : ''}{trend.change} kg
                  </span>
                ) : (
                  'No data'
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {trend ? `${trend.percentage}% change` : 'Need more data'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Weight Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Weight Trend</CardTitle>
            <CardDescription>Your weight over the last 30 entries</CardDescription>
          </CardHeader>
          <CardContent>
            {chartData && chartData.length > 0 ? (
              <div className="h-64 relative">
                <svg className="w-full h-full" viewBox="0 0 100 100">
                  {/* Grid lines */}
                  {[0, 25, 50, 75, 100].map((y) => (
                    <line
                      key={y}
                      x1="0"
                      y1={y}
                      x2="100"
                      y2={y}
                      stroke="#e5e7eb"
                      strokeWidth="0.5"
                    />
                  ))}
                  
                  {/* Weight line */}
                  <polyline
                    points={chartData.map(point => `${point.x},${100 - point.normalizedHeight}`).join(' ')}
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="2"
                  />
                  
                  {/* Data points */}
                  {chartData.map((point, index) => (
                    <circle
                      key={index}
                      cx={point.x}
                      cy={100 - point.normalizedHeight}
                      r="1.5"
                      fill="#3b82f6"
                    />
                  ))}
                </svg>
                
                <div className="absolute bottom-0 left-0 text-xs text-gray-500">
                  {format(new Date(chartData[0].date), 'MMM dd')}
                </div>
                <div className="absolute bottom-0 right-0 text-xs text-gray-500">
                  {format(new Date(chartData[chartData.length - 1].date), 'MMM dd')}
                </div>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-500">
                No weight data available. Start logging your weight to see trends.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Weight History Table */}
        <Card>
          <CardHeader>
            <CardTitle>Weight History</CardTitle>
            <CardDescription>All your recorded weight measurements</CardDescription>
          </CardHeader>
          <CardContent>
            {weightHistory.length > 0 ? (
              <div className="max-h-96 overflow-y-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Date</th>
                      <th className="text-left p-2">Weight (kg)</th>
                      <th className="text-left p-2">Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...weightHistory]
                      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                      .map((entry, index) => {
                        const prevEntry = weightHistory[index + 1]
                        const change = prevEntry 
                          ? (entry.weight - prevEntry.weight).toFixed(1)
                          : '0.0'
                        
                        return (
                          <tr key={entry.id} className="border-b">
                            <td className="p-2">
                              {format(new Date(entry.date), 'MMM dd, yyyy')}
                            </td>
                            <td className="p-2 font-medium">
                              {entry.weight.toFixed(1)}
                            </td>
                            <td className="p-2">
                              <span className={parseFloat(change) > 0 ? 'text-red-600' : parseFloat(change) < 0 ? 'text-green-600' : 'text-gray-600'}>
                                {parseFloat(change) > 0 ? '+' : ''}{change} kg
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                No weight history available. Start logging your weight to track your progress.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}