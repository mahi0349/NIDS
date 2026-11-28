import React, { useState, useEffect } from 'react';
import { User, Lock, BrainCircuit, Server, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi, modelsApi } from '../services/api';
import { useToast } from '../components/common/Toast';
import { MLModel } from '../types';

export const Settings: React.FC = () => {
  const { user, updateUser } = useAuth();
  const [fullName, setFullName] = useState<string>(user?.full_name || '');
  const [email, setEmail] = useState<string>(user?.email || '');
  const [savingProfile, setSavingProfile] = useState<boolean>(false);

  // Password change
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [savingPassword, setSavingPassword] = useState<boolean>(false);

  // Models
  const [models, setModels] = useState<MLModel[]>([]);
  const [selectedDefaultModel, setSelectedDefaultModel] = useState<string>('random_forest');

  const toast = useToast();

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setEmail(user.email || '');
    }
    const loadModels = async () => {
      try {
        const m = await modelsApi.list();
        setModels(m.filter((x) => x.status === 'trained'));
        const active = m.find((x) => x.is_active);
        if (active) setSelectedDefaultModel(active.name);
      } catch (e) {
        // Silent
      }
    };
    loadModels();
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await authApi.updateProfile({ full_name: fullName, email });
      updateUser(updated);
      toast.success('User profile updated successfully');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }

    setSavingPassword(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      toast.success('Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to change password');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSetDefaultModel = async (modelName: string) => {
    const target = models.find((m) => m.name === modelName);
    if (!target) return;
    try {
      await modelsApi.activate(target.id);
      setSelectedDefaultModel(modelName);
      toast.success(`${target.display_name} activated as primary detector`);
    } catch (e) {
      toast.error('Failed to change active model');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="border-b border-slate-800/70 pb-5">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
          System Settings &amp; Profile
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Manage administrator account credentials, default model preferences, and environment parameters
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Card */}
        <div className="soc-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-800/80 pb-3">
            <User className="h-5 w-5 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">Analyst Account Profile</h3>
          </div>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                Username (Read-only)
              </label>
              <input
                type="text"
                disabled
                value={user?.username || ''}
                className="w-full rounded-lg border border-slate-800 bg-[#090d16] p-2.5 text-xs text-slate-400 font-mono"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#070b13] p-2.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#070b13] p-2.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
            >
              <Save className="h-4 w-4" />
              <span>{savingProfile ? 'Updating Profile...' : 'Save Profile Changes'}</span>
            </button>
          </form>
        </div>

        {/* Change Password Card */}
        <div className="soc-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-800/80 pb-3">
            <Lock className="h-5 w-5 text-rose-400" />
            <h3 className="text-sm font-bold text-white">Change Security Password</h3>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-700 bg-[#070b13] p-2.5 text-xs text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
                placeholder="••••••••"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-700 bg-[#070b13] p-2.5 text-xs text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
                placeholder="Minimum 6 characters"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-400 block mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-700 bg-[#070b13] p-2.5 text-xs text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
                placeholder="Re-enter new password"
              />
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="w-full py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
            >
              <Lock className="h-4 w-4" />
              <span>{savingPassword ? 'Changing Password...' : 'Update Password'}</span>
            </button>
          </form>
        </div>
      </div>

      {/* Detection Preferences and System Architecture */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="soc-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-800/80 pb-3">
            <BrainCircuit className="h-5 w-5 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">Primary Detection Model</h3>
          </div>

          <p className="text-xs text-slate-300">
            Select the machine learning pipeline used by default during batch traffic analysis:
          </p>

          <div className="space-y-2.5">
            {models.map((m) => (
              <label
                key={m.id}
                className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                  selectedDefaultModel === m.name
                    ? 'border-cyan-500/60 bg-cyan-500/10'
                    : 'border-slate-800 bg-[#090d16] hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="defaultModel"
                    checked={selectedDefaultModel === m.name}
                    onChange={() => handleSetDefaultModel(m.name)}
                    className="text-cyan-500 focus:ring-cyan-500"
                  />
                  <div>
                    <span className="text-xs font-bold text-white block">{m.display_name}</span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Accuracy: {(m.accuracy * 100).toFixed(1)}% · F1: {(m.f1_score * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
                {m.is_active && (
                  <span className="text-[9px] uppercase font-bold text-cyan-300 font-mono bg-cyan-500/15 px-2 py-0.5 rounded">
                    ACTIVE
                  </span>
                )}
              </label>
            ))}
          </div>
        </div>

        <div className="soc-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-800/80 pb-3">
            <Server className="h-5 w-5 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">System Stack &amp; Environment</h3>
          </div>

          <div className="space-y-2.5 text-xs font-mono">
            <div className="flex justify-between border-b border-slate-800/80 pb-2">
              <span className="text-slate-400">Application</span>
              <span className="text-white">Cyber-NIDS v1.0.0</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/80 pb-2">
              <span className="text-slate-400">Backend Framework</span>
              <span className="text-white">FastAPI + Pydantic v2</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/80 pb-2">
              <span className="text-slate-400">Database Engine</span>
              <span className="text-cyan-400">SQLite (nids.db)</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/80 pb-2">
              <span className="text-slate-400">ML Engine</span>
              <span className="text-white">Scikit-Learn + Joblib</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/80 pb-2">
              <span className="text-slate-400">Frontend Stack</span>
              <span className="text-white">React 18 + Vite + Tailwind CSS</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Hosting Mode</span>
              <span className="text-emerald-400 font-bold">100% Free / Localhost</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
