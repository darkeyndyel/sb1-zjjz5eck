'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { MainLayout } from '@/components/layout/main-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingSkeleton } from '@/components/ui/loading-spinner';
import { getUserSlots, purchaseSlot, getSystemSettings, Slot } from '@/lib/supabase';
import { 
  TrendingUp, 
  Users, 
  DollarSign, 
  Activity,
  Plus,
  Eye,
  CheckCircle,
  XCircle,
  Clock
} from 'lucide-react';
import { toast } from 'sonner';

export default function DashboardPage() {
  const { user, profile } = useAuth();
  const [slots, setSlots] = useState<Slot[]>([]);
  const [settings, setSettings] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      if (!user) return;

      try {
        const [userSlots, systemSettings] = await Promise.all([
          getUserSlots(user.id),
          getSystemSettings()
        ]);

        setSlots(userSlots);
        setSettings(systemSettings);
      } catch (error) {
        console.error('Error loading dashboard data:', error);
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user]);

  const handlePurchaseSlot = async () => {
    if (!user) return;

    setPurchasing(true);
    try {
      const newSlots = await purchaseSlot(user.id, 1);
      setSlots(prev => [...prev, ...newSlots]);
      toast.success('Slot purchased successfully!');
    } catch (error) {
      console.error('Error purchasing slot:', error);
      toast.error('Failed to purchase slot');
    } finally {
      setPurchasing(false);
    }
  };

  const activeSlots = slots.filter(slot => slot.is_active);
  const totalEarnings = slots.reduce((sum, slot) => sum + slot.unilevel_earnings + slot.pairing_earnings, 0);

  if (loading) {
    return (
      <MainLayout>
        <div className="space-y-6">
          <LoadingSkeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <LoadingSkeleton key={i} className="h-32" />
            ))}
          </div>
          <LoadingSkeleton className="h-96" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">Dashboard</h1>
            <p className="text-gray-400 mt-1">
              Welcome back, {profile?.full_name}
            </p>
          </div>
          <Button
            onClick={handlePurchaseSlot}
            disabled={purchasing}
            className="mt-4 sm:mt-0 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            {purchasing ? 'Purchasing...' : `Purchase Slot (₱${settings.slot_price || 1000})`}
          </Button>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Total Slots</CardTitle>
              <Users className="h-4 w-4 text-emerald-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{slots.length}</div>
              <p className="text-xs text-gray-400">
                {activeSlots.length} active
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Total Earnings</CardTitle>
              <DollarSign className="h-4 w-4 text-emerald-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">₱{totalEarnings.toFixed(2)}</div>
              <p className="text-xs text-gray-400">
                All time earnings
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Available Balance</CardTitle>
              <TrendingUp className="h-4 w-4 text-emerald-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">₱{profile?.available_balance?.toFixed(2) || '0.00'}</div>
              <p className="text-xs text-gray-400">
                Ready for withdrawal
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Active Status</CardTitle>
              <Activity className="h-4 w-4 text-emerald-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{activeSlots.length}/{slots.length}</div>
              <p className="text-xs text-gray-400">
                Slots activated
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Slots Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">My Slots</CardTitle>
              <CardDescription className="text-gray-400">
                Overview of your slot performance
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {slots.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-400 mb-4">No slots purchased yet</p>
                    <Button
                      onClick={handlePurchaseSlot}
                      disabled={purchasing}
                      className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Purchase Your First Slot
                    </Button>
                  </div>
                ) : (
                  slots.slice(0, 5).map((slot) => (
                    <div key={slot.id} className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg border border-gray-700">
                      <div className="flex items-center space-x-3">
                        <div className={`w-2 h-2 rounded-full ${slot.is_active ? 'bg-emerald-400' : 'bg-gray-500'}`} />
                        <div>
                          <p className="text-white font-medium">{slot.slot_name}</p>
                          <p className="text-sm text-gray-400">
                            {slot.is_active ? 'Active' : `Need ${Math.max(0, parseInt(settings.activation_threshold_left || '1') - slot.left_count)}L, ${Math.max(0, parseInt(settings.activation_threshold_right || '1') - slot.right_count)}R`}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-white font-medium">₱{(slot.unilevel_earnings + slot.pairing_earnings).toFixed(2)}</p>
                        <div className="flex items-center space-x-1 text-xs">
                          {slot.is_active ? (
                            <CheckCircle className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Clock className="h-3 w-3 text-yellow-400" />
                          )}
                          {slot.is_matured && <span className="text-blue-400">Matured</span>}
                        </div>
                      </div>
                    </div>
                  ))
                )}
                {slots.length > 5 && (
                  <div className="text-center pt-2">
                    <Button variant="ghost" className="text-emerald-400 hover:text-emerald-300">
                      <Eye className="h-4 w-4 mr-2" />
                      View All Slots
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">System Status</CardTitle>
              <CardDescription className="text-gray-400">
                Current MLM system configuration
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Unilevel System</span>
                  <div className="flex items-center space-x-2">
                    {settings.unilevel_enabled === 'true' ? (
                      <CheckCircle className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-400" />
                    )}
                    <span className="text-white text-sm">
                      {settings.unilevel_enabled === 'true' ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Spillover Rate</span>
                  <span className="text-white">₱{settings.unilevel_rate || 10} per activation</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Daily Cap</span>
                  <span className="text-white">₱{settings.unilevel_daily_cap || 500}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Pairing Bonus</span>
                  <span className="text-white">₱{settings.pairing_bonus || 100} per pair</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-400">Activation Requirement</span>
                  <span className="text-white">
                    {settings.activation_threshold_left || 1}L + {settings.activation_threshold_right || 1}R
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">Quick Actions</CardTitle>
            <CardDescription className="text-gray-400">
              Common tasks and shortcuts
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Button 
                variant="outline" 
                className="h-20 flex-col space-y-2 border-gray-700 text-gray-300 hover:text-white hover:border-emerald-500"
              >
                <Plus className="h-6 w-6" />
                <span>Buy Slot</span>
              </Button>
              <Button 
                variant="outline" 
                className="h-20 flex-col space-y-2 border-gray-700 text-gray-300 hover:text-white hover:border-emerald-500"
              >
                <DollarSign className="h-6 w-6" />
                <span>Request Payout</span>
              </Button>
              <Button 
                variant="outline" 
                className="h-20 flex-col space-y-2 border-gray-700 text-gray-300 hover:text-white hover:border-emerald-500"
              >
                <Users className="h-6 w-6" />
                <span>View Genealogy</span>
              </Button>
              <Button 
                variant="outline" 
                className="h-20 flex-col space-y-2 border-gray-700 text-gray-300 hover:text-white hover:border-emerald-500"
              >
                <Activity className="h-6 w-6" />
                <span>Earnings Report</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}