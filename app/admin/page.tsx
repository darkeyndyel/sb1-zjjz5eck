'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { MainLayout } from '@/components/layout/main-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { LoadingSkeleton } from '@/components/ui/loading-spinner';
import { getSystemSettings, updateSystemSetting, supabase } from '@/lib/supabase';
import { 
  Settings,
  Users,
  DollarSign,
  TrendingUp,
  Activity,
  Save,
  Shield,
  AlertTriangle
} from 'lucide-react';
import { toast } from 'sonner';

export default function AdminPage() {
  const { profile, loading: authLoading } = useAuth();
  const router = useRouter();
  const [settings, setSettings] = useState<Record<string, any>>({});
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalSlots: 0,
    activeSlots: 0,
    totalEarnings: 0,
    totalPayouts: 0,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Redirect if not admin
  useEffect(() => {
    if (!authLoading && (!profile || !profile.is_admin)) {
      router.push('/dashboard');
    }
  }, [profile, authLoading, router]);

  useEffect(() => {
    const loadData = async () => {
      if (!profile?.is_admin) return;

      try {
        // Load system settings
        const systemSettings = await getSystemSettings();
        setSettings(systemSettings);

        // Load admin stats
        const [
          { count: totalUsers },
          { count: totalSlots },
          { count: activeSlots },
          { data: earningsData },
          { data: payoutsData }
        ] = await Promise.all([
          supabase.from('user_profiles').select('*', { count: 'exact', head: true }),
          supabase.from('slots').select('*', { count: 'exact', head: true }),
          supabase.from('slots').select('*', { count: 'exact', head: true }).eq('is_active', true),
          supabase.from('earnings').select('amount'),
          supabase.from('payout_requests').select('amount').eq('status', 'paid')
        ]);

        const totalEarnings = earningsData?.reduce((sum, earning) => sum + parseFloat(earning.amount), 0) || 0;
        const totalPayouts = payoutsData?.reduce((sum, payout) => sum + parseFloat(payout.amount), 0) || 0;

        setStats({
          totalUsers: totalUsers || 0,
          totalSlots: totalSlots || 0,
          activeSlots: activeSlots || 0,
          totalEarnings,
          totalPayouts,
        });
      } catch (error) {
        console.error('Error loading admin data:', error);
        toast.error('Failed to load admin data');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [profile]);

  const handleSettingChange = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      const settingsToUpdate = [
        'unilevel_enabled',
        'unilevel_rate',
        'unilevel_daily_cap',
        'unilevel_lifetime_cap',
        'activation_threshold_left',
        'activation_threshold_right',
        'pairing_bonus',
        'pairing_daily_cap',
        'pairing_flush_enabled',
        'slot_price'
      ];

      for (const key of settingsToUpdate) {
        if (settings[key] !== undefined) {
          await updateSystemSetting(key, settings[key]);
        }
      }

      toast.success('Settings saved successfully!');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <MainLayout>
        <div className="space-y-6">
          <LoadingSkeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {[...Array(5)].map((_, i) => (
              <LoadingSkeleton key={i} className="h-32" />
            ))}
          </div>
          <LoadingSkeleton className="h-96" />
        </div>
      </MainLayout>
    );
  }

  if (!profile?.is_admin) {
    return null;
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Shield className="h-8 w-8 text-emerald-400" />
            <div>
              <h1 className="text-3xl font-bold text-white">Admin Panel</h1>
              <p className="text-gray-400 mt-1">Site demo management and configuration</p>
            </div>
          </div>
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 flex items-center space-x-2">
            <AlertTriangle className="h-4 w-4 text-red-400" />
            <span className="text-red-400 text-sm">Admin Access</span>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Total Users</CardTitle>
              <Users className="h-4 w-4 text-emerald-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats.totalUsers}</div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Total Slots</CardTitle>
              <Activity className="h-4 w-4 text-blue-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats.totalSlots}</div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Active Slots</CardTitle>
              <TrendingUp className="h-4 w-4 text-emerald-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stats.activeSlots}</div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Total Earnings</CardTitle>
              <DollarSign className="h-4 w-4 text-yellow-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">₱{stats.totalEarnings.toFixed(2)}</div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-300">Total Payouts</CardTitle>
              <DollarSign className="h-4 w-4 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">₱{stats.totalPayouts.toFixed(2)}</div>
            </CardContent>
          </Card>
        </div>

        {/* System Settings */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Unilevel Settings */}
          <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center space-x-2">
                <TrendingUp className="h-5 w-5 text-emerald-400" />
                <span>Unilevel System</span>
              </CardTitle>
              <CardDescription className="text-gray-400">
                Configure spillover income settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="unilevel-enabled" className="text-white">Enable Unilevel System</Label>
                <Switch
                  id="unilevel-enabled"
                  checked={settings.unilevel_enabled === 'true'}
                  onCheckedChange={(checked) => handleSettingChange('unilevel_enabled', checked.toString())}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="unilevel-rate" className="text-white">Rate per Activation (₱)</Label>
                <Input
                  id="unilevel-rate"
                  type="number"
                  value={settings.unilevel_rate || 10}
                  onChange={(e) => handleSettingChange('unilevel_rate', e.target.value)}
                  className="bg-gray-800/50 border-gray-600 text-white"
                />
                <p className="text-xs text-gray-400">Amount credited per new slot activation</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="unilevel-daily-cap" className="text-white">Daily Cap (₱)</Label>
                  <Input
                    id="unilevel-daily-cap"
                    type="number"
                    value={settings.unilevel_daily_cap || 500}
                    onChange={(e) => handleSettingChange('unilevel_daily_cap', e.target.value)}
                    className="bg-gray-800/50 border-gray-600 text-white"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="unilevel-lifetime-cap" className="text-white">Lifetime Cap (₱)</Label>
                  <Input
                    id="unilevel-lifetime-cap"
                    type="number"
                    value={settings.unilevel_lifetime_cap || 5000}
                    onChange={(e) => handleSettingChange('unilevel_lifetime_cap', e.target.value)}
                    className="bg-gray-800/50 border-gray-600 text-white"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pairing Settings */}
          <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center space-x-2">
                <Users className="h-5 w-5 text-blue-400" />
                <span>Pairing System</span>
              </CardTitle>
              <CardDescription className="text-gray-400">
                Configure binary pairing bonus settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pairing-bonus" className="text-white">Pairing Bonus (₱)</Label>
                <Input
                  id="pairing-bonus"
                  type="number"
                  value={settings.pairing_bonus || 100}
                  onChange={(e) => handleSettingChange('pairing_bonus', e.target.value)}
                  className="bg-gray-800/50 border-gray-600 text-white"
                />
                <p className="text-xs text-gray-400">Amount per left+right pair</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pairing-daily-cap" className="text-white">Daily Pair Limit</Label>
                <Input
                  id="pairing-daily-cap"
                  type="number"
                  value={settings.pairing_daily_cap || 10}
                  onChange={(e) => handleSettingChange('pairing_daily_cap', e.target.value)}
                  className="bg-gray-800/50 border-gray-600 text-white"
                />
                <p className="text-xs text-gray-400">Maximum paid pairs per day per slot</p>
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="pairing-flush" className="text-white">Enable Flushing</Label>
                <Switch
                  id="pairing-flush"
                  checked={settings.pairing_flush_enabled === 'true'}
                  onCheckedChange={(checked) => handleSettingChange('pairing_flush_enabled', checked.toString())}
                />
              </div>
              <p className="text-xs text-gray-400">Flush excess pairs and unmatched points daily</p>
            </CardContent>
          </Card>

          {/* Activation Settings */}
          <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center space-x-2">
                <Activity className="h-5 w-5 text-yellow-400" />
                <span>Activation Requirements</span>
              </CardTitle>
              <CardDescription className="text-gray-400">
                Configure slot activation thresholds
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="activation-left" className="text-white">Left Threshold</Label>
                  <Input
                    id="activation-left"
                    type="number"
                    value={settings.activation_threshold_left || 1}
                    onChange={(e) => handleSettingChange('activation_threshold_left', e.target.value)}
                    className="bg-gray-800/50 border-gray-600 text-white"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="activation-right" className="text-white">Right Threshold</Label>
                  <Input
                    id="activation-right"
                    type="number"
                    value={settings.activation_threshold_right || 1}
                    onChange={(e) => handleSettingChange('activation_threshold_right', e.target.value)}
                    className="bg-gray-800/50 border-gray-600 text-white"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="slot-price" className="text-white">Slot Price (₱)</Label>
                <Input
                  id="slot-price"
                  type="number"
                  value={settings.slot_price || 1000}
                  onChange={(e) => handleSettingChange('slot_price', e.target.value)}
                  className="bg-gray-800/50 border-gray-600 text-white"
                />
                <p className="text-xs text-gray-400">Price per slot purchase</p>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center space-x-2">
                <Settings className="h-5 w-5 text-purple-400" />
                <span>Quick Actions</span>
              </CardTitle>
              <CardDescription className="text-gray-400">
                Common administrative tasks
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={handleSaveSettings}
                disabled={saving}
                className="w-full bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700"
              >
                <Save className="h-4 w-4 mr-2" />
                {saving ? 'Saving...' : 'Save All Settings'}
              </Button>

              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" className="border-gray-700 text-gray-300 hover:text-white hover:border-blue-500">
                  <Users className="h-4 w-4 mr-2" />
                  Manage Users
                </Button>
                <Button variant="outline" className="border-gray-700 text-gray-300 hover:text-white hover:border-purple-500">
                  <DollarSign className="h-4 w-4 mr-2" />
                  Payouts
                </Button>
              </div>

              <Button variant="outline" className="w-full border-gray-700 text-gray-300 hover:text-white hover:border-yellow-500">
                Export Data (CSV)
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}