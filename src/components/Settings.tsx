import React, { useState, useEffect } from 'react';

interface SettingsProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export function Settings({ isOpen, onClose, onSaved }: SettingsProps) {
  const [provider, setProvider] = useState<string>('openai');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('');
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (isOpen && !loaded) {
      window.electronAPI.getAISettings().then((settings) => {
        setProvider(settings.provider || 'openai');
        setApiKey(settings.apiKey || '');
        setModel(settings.model || '');
        setLoaded(true);
      });
    }
  }, [isOpen, loaded]);

  if (!isOpen) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      await window.electronAPI.saveAISettings({ provider, apiKey, model });
      onSaved?.();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const defaultModel = provider === 'openai' ? 'gpt-4o' : 'claude-sonnet-4-20250514';

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
        <h3>AI Settings</h3>

        <div className="form-row">
          <label>
            AI Provider
            <select value={provider} onChange={(e) => { setProvider(e.target.value); setModel(''); }}>
              <option value="openai">OpenAI</option>
              <option value="anthropic">Anthropic</option>
            </select>
          </label>
        </div>

        <div className="form-row">
          <label>
            API Key
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={provider === 'openai' ? 'sk-...' : 'sk-ant-...'}
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            Model
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={`Default: ${defaultModel}`}
            />
          </label>
          <small className="hint">Leave empty for default ({defaultModel})</small>
        </div>

        <div className="settings-actions">
          <button onClick={handleSave} className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
          <button onClick={onClose} className="btn">Cancel</button>
        </div>
      </div>
    </div>
  );
}
