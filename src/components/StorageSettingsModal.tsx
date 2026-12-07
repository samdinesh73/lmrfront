'use client';

import React, { useEffect, useState } from 'react';
import { fetchStorageSettings, updateStorageSettings } from '@/lib/api';
import { useToast } from './ToastProvider';

interface StorageSettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function StorageSettingsModal({
  open,
  onClose,
}: StorageSettingsModalProps) {
  const { showToast } = useToast();
  const [recordingsDir, setRecordingsDir] = useState('./uploads/recordings');
  const [resolvedPath, setResolvedPath] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetchStorageSettings()
      .then((res) => {
        setRecordingsDir(res.recordingsDir);
        setResolvedPath(res.resolvedPath);
      })
      .catch((err) => {
        showToast(
          err instanceof Error
            ? err.message
            : 'Failed to load storage settings.',
          'error'
        );
      })
      .finally(() => setLoading(false));
  }, [open, showToast]);

  if (!open) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!recordingsDir.trim()) return;
    setSaving(true);
    try {
      const res = await updateStorageSettings(recordingsDir.trim());
      setRecordingsDir(res.recordingsDir);
      setResolvedPath(res.resolvedPath);
      showToast('Server call recording storage location updated!', 'success');
      onClose();
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Failed to update storage folder.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Server Recording Storage Location
            </h3>
            <p className="text-xs text-slate-500">
              Folder where uploaded telecaller audio files are stored
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4">
          {loading ? (
            <p className="text-xs text-slate-500">Loading current path...</p>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Server Folder Path *
                </label>
                <input
                  type="text"
                  required
                  value={recordingsDir}
                  onChange={(e) => setRecordingsDir(e.target.value)}
                  placeholder="./uploads/recordings or D:\LMR_Recordings"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Relative paths resolve from the backend folder. You can also
                  enter an absolute folder like <code>D:\LMR_Recordings</code>.
                </p>
              </div>

              {resolvedPath && (
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Active Resolved Server Directory
                  </div>
                  <div className="text-xs font-mono text-slate-800 mt-1 break-all">
                    {resolvedPath}
                  </div>
                </div>
              )}
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || loading}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Storage Path'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
