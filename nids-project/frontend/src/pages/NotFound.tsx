import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export const NotFound: React.FC = () => {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center text-center p-6">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 mb-4 shadow-xl">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <h1 className="text-4xl font-black font-mono tracking-tight text-white">404</h1>
      <h2 className="mt-2 text-lg font-bold text-slate-200">Security Telemetry Page Not Found</h2>
      <p className="mt-1 max-w-sm text-xs text-slate-400">
        The requested routing endpoint does not exist or has been restricted by the security console.
      </p>
      <Link
        to="/"
        className="mt-6 flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 shadow-lg shadow-blue-500/20"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Return to SOC Dashboard</span>
      </Link>
    </div>
  );
};
