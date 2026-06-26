import { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { Card } from '../components/Card'
import { Button } from '../components/Button'
import { Input } from '../components/Input'
import { Loader } from '../components/Loader'
import { useToast } from '../hooks/useToast'
import { getProfile, updateProfile, changePassword } from '../services/profileService'
import { User, Mail, ShieldAlert, Key, Landmark, Sparkles } from 'lucide-react'

export function Profile() {
  const { user } = useAuth()
  const { showToast } = useToast()
  
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [updatingProfile, setUpdatingProfile] = useState(false)
  
  // Profile editing state
  const [fullName, setFullName] = useState('')
  
  // Password change state
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)

  useEffect(() => {
    if (!user) return

    async function loadProfileData() {
      setLoading(true)
      const { data, error } = await getProfile(user.id, user.email)
      setLoading(false)
      if (error) {
        showToast({ title: 'Profile error', description: error.message, variant: 'danger' })
        return
      }
      setProfile(data)
      setFullName(data?.full_name || '')
    }

    loadProfileData()
  }, [user, showToast])

  const handleUpdateProfile = async (e) => {
    e.preventDefault()
    if (!user || !fullName.trim()) return

    setUpdatingProfile(true)
    const { data, error } = await updateProfile(user.id, { full_name: fullName })
    setUpdatingProfile(false)

    if (error) {
      showToast({ title: 'Profile update failed', description: error.message, variant: 'danger' })
      return
    }

    setProfile(data)
    showToast({ title: 'Profile updated successfully', variant: 'success' })
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (!newPassword.trim()) {
      showToast({ title: 'Password cannot be empty', variant: 'danger' })
      return
    }
    if (newPassword.length < 6) {
      showToast({ title: 'Password too short', description: 'Must be at least 6 characters.', variant: 'danger' })
      return
    }
    if (newPassword !== confirmPassword) {
      showToast({ title: 'Passwords do not match', variant: 'danger' })
      return
    }

    setChangingPassword(true)
    const { error } = await changePassword(newPassword)
    setChangingPassword(false)

    if (error) {
      showToast({ title: 'Password update failed', description: error.message, variant: 'danger' })
      return
    }

    setNewPassword('')
    setConfirmPassword('')
    showToast({ title: 'Password changed successfully', variant: 'success' })
  }

  // Helper to generate initials for avatar
  const getInitials = () => {
    if (profile?.full_name) {
      const parts = profile.full_name.split(' ')
      if (parts.length > 1) {
        return (parts[0][0] + parts[1][0]).toUpperCase()
      }
      return profile.full_name.substring(0, 2).toUpperCase()
    }
    return user?.email ? user.email.substring(0, 2).toUpperCase() : 'ST'
  }

  if (loading) {
    return <Loader label="Loading studio profile details" />
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header Banner */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
          Account Administration
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Studio Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Configure studio details, authentication profile, and security preferences.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_2fr]">
        {/* Left column: Avatar and Info Card */}
        <Card className="rounded-3xl border-slate-200 p-6 shadow-sm flex flex-col items-center text-center space-y-4">
          <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-indigo-800 text-white text-3xl font-extrabold shadow-lg">
            {getInitials()}
            <span className="absolute bottom-0 right-0 rounded-full bg-green-500 p-1.5 border-2 border-white" />
          </div>
          <div>
            <h2 className="font-bold text-slate-900 text-lg">{profile?.full_name || 'Studio Owner'}</h2>
            <p className="text-xs text-slate-400 font-medium">Administrator Profile</p>
          </div>
          <div className="w-full text-xs text-slate-500 pt-3 border-t border-slate-100 space-y-2 text-left">
            <p className="flex justify-between">
              <span className="font-bold">Studio Tier:</span>
              <span>Pro CRM Enterprise</span>
            </p>
            <p className="flex justify-between">
              <span className="font-bold">Member Since:</span>
              <span>{profile?.created_at ? new Date(profile.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short' }) : 'June 2026'}</span>
            </p>
          </div>
        </Card>

        {/* Right column: Edit Details Form */}
        <div className="space-y-6">
          <Card className="rounded-3xl border-slate-200 p-6 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5 border-b border-slate-150 pb-3 mb-5">
              <Landmark className="h-4.5 w-4.5 text-slate-500" /> Studio details
            </h3>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <Input
                label="Studio Owner / Full Name"
                placeholder="Jane Doe"
                icon={<User className="h-4 w-4 text-slate-400" />}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <div className="opacity-75">
                <Input
                  label="Registered Email (Read Only)"
                  type="email"
                  icon={<Mail className="h-4 w-4 text-slate-400" />}
                  value={user?.email || ''}
                  disabled
                />
              </div>
              <div className="pt-2 flex justify-end">
                <Button type="submit" disabled={updatingProfile} className="rounded-xl px-5 py-2.5">
                  {updatingProfile ? 'Saving...' : 'Update Details'}
                </Button>
              </div>
            </form>
          </Card>

          {/* Password Settings */}
          <Card className="rounded-3xl border-slate-200 p-6 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5 border-b border-slate-150 pb-3 mb-5">
              <Key className="h-4.5 w-4.5 text-slate-500" /> Change password
            </h3>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <Input
                label="New Password"
                type="password"
                placeholder="Must be at least 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <Input
                label="Confirm New Password"
                type="password"
                placeholder="Repeat new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              <div className="pt-2 flex justify-end">
                <Button type="submit" disabled={changingPassword} className="rounded-xl px-5 py-2.5">
                  {changingPassword ? 'Updating password...' : 'Update password'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>

      {/* Account Details Footer */}
      <Card className="rounded-3xl border-slate-200 p-5 shadow-sm bg-slate-50/50">
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-amber-500 mt-0.5 shrink-0" />
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              Security Notice <Sparkles className="h-4.5 w-4.5 text-amber-500" />
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Studio settings and credentials sync with Supabase Auth services. Keep credentials safe and avoid sharing passwords. For administrative inquiries, contact support.
            </p>
          </div>
        </div>
      </Card>
    </div>
  )
}
