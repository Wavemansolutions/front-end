'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { DashboardHeader } from '@/components/dashboard/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TwoFASetupModal } from '@/components/auth/2fa-setup-modal';

interface User {
  id: string;
  email: string;
  name: string;
  companyName: string;
  phone: string;
}

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const router = useRouter();
  const supabase = createClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);
  const [showTwoFAModal, setShowTwoFAModal] = useState(false);
  const [isFetchingTwoFAStatus, setIsFetchingTwoFAStatus] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    companyName: '',
    phone: '',
  });

  // Check auth and load user data
  useEffect(() => {
    const loadUser = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session?.user) {
          router.push('/auth/login');
          return;
        }

        // Fetch user profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (profile) {
          const userData: User = {
            id: session.user.id,
            email: session.user.email || '',
            name: profile.full_name || '',
            companyName: profile.company_name || '',
            phone: profile.phone || '',
          };
          setUser(userData);
          setFormData({
            name: userData.name,
            email: userData.email,
            companyName: userData.companyName,
            phone: userData.phone,
          });
          // Fetch avatar from Supabase
          fetchAvatarFromSupabase(session.user.id);
          // Fetch 2FA status
          fetchTwoFAStatus();
          setIsAuthenticated(true);
        }
      } catch (error) {
        console.log('[v0] Error loading user:', error);
        router.push('/auth/login');
      } finally {
        setIsLoading(false);
      }
    };

    loadUser();
  }, [supabase, router]);

  useEffect(() => {
    if (user) {
      // Listen for avatar updates from other tabs/pages
      const handleAvatarUpdate = () => {
        console.log('[v0] Avatar update detected in profile, refreshing...');
        fetchAvatarFromSupabase(user.id);
      };
      
      window.addEventListener('avatarUpdated', handleAvatarUpdate);
      return () => {
        window.removeEventListener('avatarUpdated', handleAvatarUpdate);
      };
    }
  }, [user]);

  const fetchAvatarFromSupabase = async (userId: string) => {
    try {
      if (!userId) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('avatar_url')
        .eq('id', userId)
        .single();

      if (profile?.avatar_url) {
        setAvatarUrl(profile.avatar_url);
        console.log('[v0] Avatar loaded from Supabase');
      } else {
        setAvatarUrl(null);
      }
    } catch (error) {
      console.log('[v0] Avatar fetch error:', error);
    }
  };

  const fetchTwoFAStatus = async () => {
    setIsFetchingTwoFAStatus(true);
    try {
      // Mock 2FA status - no API call needed
      setTwoFAEnabled(false);
    } catch (error) {
      console.error('[v0] Failed to fetch 2FA status:', error);
    } finally {
      setIsFetchingTwoFAStatus(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && user) {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('File size must be less than 5MB');
        return;
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please upload an image file');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setAvatarUrl(result);
        // Save to Supabase (source of truth)
        saveAvatarToSupabase(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const saveAvatarToSupabase = async (avatarDataUrl: string) => {
    try {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      const token = localStorage.getItem('telecom_token');

      if (!supabaseUrl || !supabaseAnonKey || !token || !user?.id) {
        console.log('[v0] Missing required data for avatar upload:', {
          hasUrl: !!supabaseUrl,
          hasKey: !!supabaseAnonKey,
          hasToken: !!token,
          hasUserId: !!user?.id
        });
        return;
      }

      console.log('[v0] Saving avatar to Supabase for user:', user.id);

      // Update profile with avatar URL
      const response = await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${user.id}`, {
        method: 'PATCH',
        headers: {
          'apikey': supabaseAnonKey,
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          avatar_url: avatarDataUrl,
        }),
      });

      const responseText = await response.text();
      console.log('[v0] Supabase response status:', response.status);
      console.log('[v0] Supabase response:', responseText);

      if (response.ok) {
        console.log('[v0] Avatar successfully saved to Supabase');
        // Trigger a window event to notify other tabs/windows to refresh
        window.dispatchEvent(new Event('avatarUpdated'));
      } else {
        console.log('[v0] Failed to save avatar to Supabase:', response.status, responseText);
      }
    } catch (error) {
      console.log('[v0] Error saving avatar to Supabase:', error);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // In a real app, send update to API with avatar
      await new Promise(resolve => setTimeout(resolve, 1000));
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to update profile:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/auth/login');
  };

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 md:p-8 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-4 border-slate-700 border-t-blue-500 animate-spin mx-auto mb-4"></div>
          <p className="text-sm sm:text-base text-slate-400">Loading profile...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader />

      <main className="p-4 sm:p-6 md:p-8 max-w-4xl mx-auto">
        <div className="mb-6 sm:mb-8">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2">Account Settings</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">Manage your profile and account preferences</p>
        </div>

        <div className="grid gap-6">
          {/* Profile Card */}
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <CardTitle className="text-lg sm:text-xl">Profile Information</CardTitle>
                  <CardDescription className="text-xs sm:text-sm">Update your personal details</CardDescription>
                </div>
                <Button
                  variant={isEditing ? 'outline' : 'default'}
                  onClick={() => setIsEditing(!isEditing)}
                  className="text-xs sm:text-sm w-full sm:w-auto flex-shrink-0"
                >
                  {isEditing ? 'Cancel' : 'Edit'}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row sm:items-start gap-4 mb-6">
                {/* Avatar Section */}
                <div className="relative group flex-shrink-0 w-20 h-20">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center border-2 border-primary overflow-hidden">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={user.name}
                        className="w-full h-full object-cover"
                        crossOrigin="anonymous"
                        loading="lazy"
                        onError={() => {
                          console.log('[v0] Profile avatar failed to load');
                          setAvatarUrl(null);
                        }}
                      />
                    ) : (
                      <span className="text-white text-2xl font-bold">{user.name?.charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <button
                    onClick={handleAvatarClick}
                    className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <span className="text-white text-xs font-medium">Upload</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-muted-foreground">User ID</p>
                  <p className="font-mono text-xs sm:text-sm break-all">{user.id}</p>
                  <p className="text-xs text-slate-400 mt-2">Hover over avatar to upload photo</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs sm:text-sm font-medium mb-2 block">Full Name</label>
                  <Input
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    disabled={!isEditing}
                    className="bg-input border-border text-xs sm:text-base"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Email</label>
                  <Input
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    disabled={!isEditing}
                    className="bg-input border-border"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Company Name</label>
                  <Input
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleChange}
                    disabled={!isEditing}
                    className="bg-input border-border"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Phone Number</label>
                  <Input
                    name="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleChange}
                    disabled={!isEditing}
                    className="bg-input border-border"
                  />
                </div>

                {isEditing && (
                  <Button
                    className="w-full"
                    onClick={handleSave}
                    disabled={isSaving}
                  >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Account Status Card */}
          <Card>
            <CardHeader>
              <CardTitle>Account Status</CardTitle>
              <CardDescription>Your account information and status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg bg-card/50 border border-border/50">
                  <div>
                    <p className="text-sm font-medium">Account Type</p>
                    <p className="text-xs text-muted-foreground">Your subscription level</p>
                  </div>
                  <Badge className="bg-accent">Enterprise</Badge>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-card/50 border border-border/50">
                  <div>
                    <p className="text-sm font-medium">Verification Status</p>
                    <p className="text-xs text-muted-foreground">Your account verification</p>
                  </div>
                  <Badge variant="outline" className="bg-green-500/10 text-green-400 border-green-500/20">
                    Verified
                  </Badge>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-card/50 border border-border/50">
                  <div>
                    <p className="text-sm font-medium">Support Level</p>
                    <p className="text-xs text-muted-foreground">Your support tier</p>
                  </div>
                  <Badge variant="outline">Priority 24/7</Badge>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-card/50 border border-border/50">
                  <div>
                    <p className="text-sm font-medium">Member Since</p>
                    <p className="text-xs text-muted-foreground">Account creation date</p>
                  </div>
                  <span className="text-sm font-medium">Jan 15, 2025</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Security Card */}
          <Card>
            <CardHeader>
              <CardTitle>Security</CardTitle>
              <CardDescription>Manage your account security</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button variant="outline" className="w-full justify-start">
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.97 5.95m-1.02-1.02a3 3 0 10-4.243-4.243m9.487 3.649a4 4 0 11-5.656-5.656m1.414-1.414a6 6 0 118.485 8.485" />
                </svg>
                Change Password
              </Button>
              <div className="flex items-center justify-between p-3 rounded-lg bg-card/50 border border-border/50">
                <div className="flex items-center gap-3">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium">Two-Factor Authentication</p>
                    <p className="text-xs text-muted-foreground">Add an extra layer of security</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={twoFAEnabled ? 'destructive' : 'default'}
                  onClick={() => setShowTwoFAModal(true)}
                  disabled={isFetchingTwoFAStatus}
                >
                  {twoFAEnabled ? 'Disable' : 'Enable'}
                </Button>
              </div>
              {twoFAEnabled && (
                <Badge className="w-fit bg-green-500/10 text-green-400 border-green-500/20">
                  Enabled
                </Badge>
              )}
            </CardContent>
          </Card>

          {/* Danger Zone */}
          <Card className="border-destructive/50">
            <CardHeader>
              <CardTitle className="text-destructive">Danger Zone</CardTitle>
              <CardDescription>Irreversible actions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button variant="outline" className="w-full justify-start text-destructive hover:text-destructive">
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Delete Account
              </Button>
              <Button
                onClick={handleLogout}
                className="w-full justify-start bg-destructive hover:bg-destructive/90"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Sign Out
              </Button>
            </CardContent>
          </Card>
        </div>

        <TwoFASetupModal 
          open={showTwoFAModal} 
          onOpenChange={setShowTwoFAModal}
          onComplete={fetchTwoFAStatus}
        />
      </main>
    </div>
  );
}
