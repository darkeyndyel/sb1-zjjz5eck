'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/auth';
import {
  Home,
  User,
  DollarSign,
  MessageSquare,
  Settings,
  Shield,
  LogOut,
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: Home },
  { name: 'Profile', href: '/profile', icon: User },
  { name: 'Payouts', href: '/payouts', icon: DollarSign },
  { name: 'Messages', href: '/messages', icon: MessageSquare },
  { name: 'Settings', href: '/settings', icon: Settings },
];

const adminNavigation = [
  { name: 'Admin Panel', href: '/admin', icon: Shield },
];

interface SidebarProps {
  className?: string;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ className, onClose }) => {
  const pathname = usePathname();
  const { profile, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    if (onClose) onClose();
  };

  return (
    <div className={cn('flex flex-col h-full bg-gray-900/50 backdrop-blur-lg border-r border-gray-800', className)}>
      {/* Logo */}
      <div className="flex items-center justify-center h-16 px-4 border-b border-gray-800">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center">
            <span className="text-black font-bold text-sm">RI</span>
          </div>
          <span className="font-bold text-lg text-white">Rising International</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-2">
        {navigation.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onClose}
              className={cn(
                'flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors group',
                isActive
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'text-gray-300 hover:text-white hover:bg-gray-800/50'
              )}
            >
              <item.icon 
                className={cn(
                  'mr-3 h-5 w-5',
                  isActive ? 'text-emerald-400' : 'text-gray-400 group-hover:text-gray-300'
                )} 
              />
              {item.name}
            </Link>
          );
        })}

        {profile?.is_admin && (
          <>
            <div className="pt-4 mt-4 border-t border-gray-800">
              <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Admin
              </p>
            </div>
            {adminNavigation.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    'flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors group',
                    isActive
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'text-gray-300 hover:text-white hover:bg-gray-800/50'
                  )}
                >
                  <item.icon 
                    className={cn(
                      'mr-3 h-5 w-5',
                      isActive ? 'text-emerald-400' : 'text-gray-400 group-hover:text-gray-300'
                    )} 
                  />
                  {item.name}
                </Link>
              );
            })}
          </>
        )}
      </nav>

      {/* User menu */}
      <div className="px-4 py-4 border-t border-gray-800">
        <div className="flex items-center mb-3">
          <div className="w-8 h-8 bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center">
            <span className="text-black font-bold text-xs">
              {profile?.full_name?.charAt(0) || 'U'}
            </span>
          </div>
          <div className="ml-3 flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">
              {profile?.full_name || 'User'}
            </p>
            <p className="text-xs text-gray-400 truncate">
              Balance: ₱{profile?.available_balance?.toFixed(2) || '0.00'}
            </p>
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="flex items-center w-full px-3 py-2 text-sm font-medium text-gray-300 rounded-lg hover:text-white hover:bg-gray-800/50 transition-colors"
        >
          <LogOut className="mr-3 h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
};