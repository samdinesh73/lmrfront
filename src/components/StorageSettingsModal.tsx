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
      showToast('Server call recording storage location updated.', 'success');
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
    <div className="fixed inset-0 z-40 bg-[#0f172a]/40 flex items-center justify-center p-4">
      <div className="bg-white border border-[#c7cfd9] border-t-[3px] border-t-[#08306e] rounded-[4px] shadow-lg max-w-md w-full overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#dce1e7] flex items-center justify-between bg-[#fafbfc]">
          <div>
            <h3 className="text-sm font-semibold text-[#111827]">
              Server Recording Storage Location
            </h3>
            <p className="text-[11px] text-[#6b7280]">
              Directory where uploaded telecaller audio files are stored
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-[3px] text-[#6b7280] hover:text-[#111827] cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          {loading ? (
            <p className="text-xs text-[#6b7280]">Loading current path...</p>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Server Folder Path *
                </label>
                <input
                  type="text"
                  required
                  value={recordingsDir}
                  onChange={(e) => setRecordingsDir(e.target.value)}
                  placeholder="./uploads/recordings or D:\LMR_Recordings"
                  className="w-full px-3 py-2 text-sm border border-[#c7cfd9] rounded-[3px] focus:border-[#08306e] focus:outline-none"
                />
                <p className="text-[11px] text-[#6b7280] mt-1">
                  Relative paths resolve from the backend root. Absolute paths
                  such as <code>D:\LMR_Recordings</code> are also supported.
                </p>
              </div>

              {resolvedPath && (
                <div className="bg-[#f6f7f9] rounded-[3px] p-3 border border-[#dce1e7]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
                    Active Resolved Server Directory
                  </div>
                  <div className="text-xs font-mono text-[#111827] mt-1 break-all">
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
              className="px-3.5 py-1.5 rounded-[3px] text-xs font-medium text-[#4b5563] border border-[#c7cfd9] bg-white hover:bg-[#f6f7f9] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || loading}
              className="px-4 py-1.5 rounded-[3px] text-xs font-medium bg-[#08306e] text-white hover:bg-[#062554] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Storage Path'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
