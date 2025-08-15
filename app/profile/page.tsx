'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { MainLayout } from '@/components/layout/main-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LoadingSkeleton } from '@/components/ui/loading-spinner';
import { getUserSlots, Slot } from '@/lib/supabase';
import { 
  Copy,
  Share2,
  Eye,
  TrendingUp,
  Users,
  Calendar,
  Award,
  ExternalLink
} from 'lucide-react';
import { toast } from 'sonner';

export default function ProfilePage() {
  const { user, profile } = useAuth();
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSlots = async () => {
      if (!user) return;

      try {
        const userSlots = await getUserSlots(user.id);
        setSlots(userSlots);
      } catch (error) {
        console.error('Error loading slots:', error);
        toast.error('Failed to load slots');
      } finally {
        setLoading(false);
      }
    };

    loadSlots();
  }, [user]);

  const copyReferralLink = (slotId?: string) => {
    const baseUrl = window.location.origin;
    const referralLink = slotId 
      ? `${baseUrl}/auth/register?ref=${slotId}`
      : `${baseUrl}/auth/register?ref=${user?.id}`;
    
    navigator.clipboard.writeText(referralLink);
    toast.success('Referral link copied to clipboard!');
  };

  const shareReferralLink = async (slotId?: string) => {
    const baseUrl = window.location.origin;
    const referralLink = slotId 
      ? `${baseUrl}/auth/register?ref=${slotId}`
      : `${baseUrl}/auth/register?ref=${user?.id}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join Rising International',
          text: 'Join me on Rising International MLM Platform',
          url: referralLink,
        });
      } catch (error) {
        copyReferralLink(slotId);
      }
    } else {
      copyReferralLink(slotId);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="space-y-6">
          <LoadingSkeleton className="h-8 w-64" />
          <LoadingSkeleton className="h-64" />
          <LoadingSkeleton className="h-96" />
        </div>
      </MainLayout>
    );
  }

  const activeSlots = slots.filter(slot => slot.is_active);
  const maturedSlots = slots.filter(slot => slot.is_matured);
  const totalEarnings = slots.reduce((sum, slot) => sum + slot.unilevel_earnings + slot.pairing_earnings, 0);

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-white">Profile</h1>
          <p className="text-gray-400 mt-1">
            Manage your account and view slot performance
          </p>
        </div>

        {/* Profile Overview */}
        <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center">
                <span className="text-black font-bold text-lg">
                  {profile?.full_name?.charAt(0) || 'U'}
                </span>
              </div>
              <div>
                <span>{profile?.full_name}</span>
                <p className="text-sm text-gray-400 font-normal">{profile?.email}</p>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="text-center p-4 bg-gray-800/30 rounded-lg border border-gray-700">
                <Users className="h-8 w-8 text-emerald-400 mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">{slots.length}</div>
                <div className="text-sm text-gray-400">Total Slots</div>
              </div>
              
              <div className="text-center p-4 bg-gray-800/30 rounded-lg border border-gray-700">
                <TrendingUp className="h-8 w-8 text-blue-400 mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">{activeSlots.length}</div>
                <div className="text-sm text-gray-400">Active Slots</div>
              </div>
              
              <div className="text-center p-4 bg-gray-800/30 rounded-lg border border-gray-700">
                <Award className="h-8 w-8 text-yellow-400 mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">{maturedSlots.length}</div>
                <div className="text-sm text-gray-400">Matured Slots</div>
              </div>
              
              <div className="text-center p-4 bg-gray-800/30 rounded-lg border border-gray-700">
                <Calendar className="h-8 w-8 text-purple-400 mx-auto mb-2" />
                <div className="text-2xl font-bold text-white">
                  {profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : 'N/A'}
                </div>
                <div className="text-sm text-gray-400">Member Since</div>
              </div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-4">
              <Button
                onClick={() => copyReferralLink()}
                className="flex-1 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700"
              >
                <Copy className="h-4 w-4 mr-2" />
                Copy General Referral Link
              </Button>
              <Button
                onClick={() => shareReferralLink()}
                variant="outline"
                className="flex-1 border-gray-700 text-gray-300 hover:text-white hover:border-emerald-500"
              >
                <Share2 className="h-4 w-4 mr-2" />
                Share Referral Link
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Slots Details */}
        <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">My Slots</CardTitle>
            <CardDescription className="text-gray-400">
              Detailed view of all your slots and their performance
            </CardDescription>
          </CardHeader>
          <CardContent>
            {slots.length === 0 ? (
              <div className="text-center py-12">
                <Users className="h-16 w-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Slots Yet</h3>
                <p className="text-gray-400 mb-6">Purchase your first slot to get started with Rising International</p>
                <Button className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700">
                  Purchase First Slot
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {slots.map((slot) => (
                  <div key={slot.id} className="p-6 bg-gray-800/30 rounded-lg border border-gray-700">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-4">
                      <div className="flex items-center space-x-3 mb-4 lg:mb-0">
                        <div className={`w-3 h-3 rounded-full ${slot.is_active ? 'bg-emerald-400' : 'bg-gray-500'}`} />
                        <div>
                          <h3 className="text-lg font-semibold text-white">{slot.slot_name}</h3>
                          <div className="flex items-center space-x-2 mt-1">
                            <Badge 
                              variant={slot.is_active ? 'default' : 'secondary'}
                              className={slot.is_active ? 'bg-emerald-500/20 text-emerald-400' : 'bg-gray-500/20 text-gray-400'}
                            >
                              {slot.is_active ? 'Active' : 'Inactive'}
                            </Badge>
                            {slot.is_matured && (
                              <Badge className="bg-blue-500/20 text-blue-400">
                                Matured
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copyReferralLink(slot.id)}
                          className="border-gray-700 text-gray-300 hover:text-white hover:border-emerald-500"
                        >
                          <Copy className="h-4 w-4 mr-1" />
                          Copy Link
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-gray-700 text-gray-300 hover:text-white hover:border-emerald-500"
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View Tree
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                      <div className="text-center">
                        <div className="text-sm text-gray-400">Left Count</div>
                        <div className="text-lg font-semibold text-white">{slot.left_count}</div>
                      </div>
                      
                      <div className="text-center">
                        <div className="text-sm text-gray-400">Right Count</div>
                        <div className="text-lg font-semibold text-white">{slot.right_count}</div>
                      </div>
                      
                      <div className="text-center">
                        <div className="text-sm text-gray-400">Left Points</div>
                        <div className="text-lg font-semibold text-white">{slot.left_points}</div>
                      </div>
                      
                      <div className="text-center">
                        <div className="text-sm text-gray-400">Right Points</div>
                        <div className="text-lg font-semibold text-white">{slot.right_points}</div>
                      </div>
                      
                      <div className="text-center">
                        <div className="text-sm text-gray-400">Unilevel</div>
                        <div className="text-lg font-semibold text-emerald-400">₱{slot.unilevel_earnings.toFixed(2)}</div>
                      </div>
                      
                      <div className="text-center">
                        <div className="text-sm text-gray-400">Pairing</div>
                        <div className="text-lg font-semibold text-blue-400">₱{slot.pairing_earnings.toFixed(2)}</div>
                      </div>
                    </div>

                    {!slot.is_active && (
                      <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                        <p className="text-yellow-400 text-sm">
                          <strong>Activation Required:</strong> This slot needs {Math.max(0, 1 - slot.left_count)} more left downline(s) 
                          and {Math.max(0, 1 - slot.right_count)} more right downline(s) to become active.
                        </p>
                      </div>
                    )}

                    {slot.activation_date && (
                      <div className="mt-4 text-sm text-gray-400">
                        Activated on: {new Date(slot.activation_date).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Earnings Summary */}
        <Card className="bg-gray-900/50 backdrop-blur-lg border-gray-700">
          <CardHeader>
            <CardTitle className="text-white">Earnings Summary</CardTitle>
            <CardDescription className="text-gray-400">
              Breakdown of your earnings across all slots
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-6 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                <TrendingUp className="h-12 w-12 text-emerald-400 mx-auto mb-4" />
                <div className="text-3xl font-bold text-emerald-400">
                  ₱{slots.reduce((sum, slot) => sum + slot.unilevel_earnings, 0).toFixed(2)}
                </div>
                <div className="text-sm text-gray-400">Total Unilevel Earnings</div>
              </div>
              
              <div className="text-center p-6 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <Users className="h-12 w-12 text-blue-400 mx-auto mb-4" />
                <div className="text-3xl font-bold text-blue-400">
                  ₱{slots.reduce((sum, slot) => sum + slot.pairing_earnings, 0).toFixed(2)}
                </div>
                <div className="text-sm text-gray-400">Total Pairing Earnings</div>
              </div>
              
              <div className="text-center p-6 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                <Award className="h-12 w-12 text-purple-400 mx-auto mb-4" />
                <div className="text-3xl font-bold text-purple-400">
                  ₱{totalEarnings.toFixed(2)}
                </div>
                <div className="text-sm text-gray-400">Total Earnings</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}