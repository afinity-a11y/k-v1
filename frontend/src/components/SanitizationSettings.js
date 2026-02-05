import React, { useState } from 'react';

const SanitizationSettings = ({ config, onChange }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [newWhitelist, setNewWhitelist] = useState('');
  const [newPattern, setNewPattern] = useState({ name: '', find: '', replace: '', is_regex: false });

  const handleToggle = (key) => {
    onChange({ ...config, [key]: !config[key] });
  };

  const handleAddWhitelist = () => {
    if (newWhitelist.trim()) {
      onChange({
        ...config,
        whitelist: [...(config.whitelist || []), newWhitelist.trim()]
      });
      setNewWhitelist('');
    }
  };

  const handleRemoveWhitelist = (index) => {
    const updated = [...config.whitelist];
    updated.splice(index, 1);
    onChange({ ...config, whitelist: updated });
  };

  const handleAddPattern = () => {
    if (newPattern.name && newPattern.find && newPattern.replace) {
      onChange({
        ...config,
        custom_patterns: [...(config.custom_patterns || []), { ...newPattern }]
      });
      setNewPattern({ name: '', find: '', replace: '', is_regex: false });
    }
  };

  const handleRemovePattern = (index) => {
    const updated = [...config.custom_patterns];
    updated.splice(index, 1);
    onChange({ ...config, custom_patterns: updated });
  };

  const entityTypes = [
    { key: 'company_names', label: 'Company Names', icon: '🏢' },
    { key: 'pricing', label: 'Pricing & Amounts', icon: '💰' },
    { key: 'emails', label: 'Email Addresses', icon: '📧' },
    { key: 'phone_numbers', label: 'Phone Numbers', icon: '📞' },
    { key: 'bank_details', label: 'Bank Details', icon: '🏦' },
    { key: 'tax_ids', label: 'Tax IDs', icon: '📋' },
  ];

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
            config.enabled ? 'bg-green-100' : 'bg-gray-100'
          }`}>
            <svg className={`w-5 h-5 ${config.enabled ? 'text-green-600' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div className="text-left">
            <h3 className="font-semibold text-gray-800">Data Sanitization</h3>
            <p className="text-sm text-gray-500">
              {config.enabled ? 'Protecting sensitive data' : 'Disabled - data sent as-is'}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Enable Toggle */}
          <div 
            onClick={(e) => { e.stopPropagation(); onChange({ ...config, enabled: !config.enabled }); }}
            className={`relative w-12 h-6 rounded-full cursor-pointer transition-colors ${
              config.enabled ? 'bg-green-500' : 'bg-gray-300'
            }`}
          >
            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
              config.enabled ? 'translate-x-7' : 'translate-x-1'
            }`} />
          </div>
          
          <svg className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {/* Expanded Settings */}
      {isExpanded && (
        <div className="border-t border-gray-200 p-4 space-y-6">
          {/* Entity Types */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3">Entity Types to Mask</h4>
            <div className="grid grid-cols-2 gap-2">
              {entityTypes.map(({ key, label, icon }) => (
                <label
                  key={key}
                  className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors ${
                    config[key] && config.enabled
                      ? 'border-green-300 bg-green-50'
                      : 'border-gray-200 hover:bg-gray-50'
                  } ${!config.enabled ? 'opacity-50' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={config[key]}
                    onChange={() => handleToggle(key)}
                    disabled={!config.enabled}
                    className="sr-only"
                  />
                  <span>{icon}</span>
                  <span className="text-sm text-gray-700">{label}</span>
                  {config[key] && config.enabled && (
                    <svg className="w-4 h-4 text-green-500 ml-auto" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </label>
              ))}
            </div>
          </div>

          {/* Whitelist */}
          <div className={!config.enabled ? 'opacity-50' : ''}>
            <h4 className="text-sm font-medium text-gray-700 mb-3">Whitelist (Never Mask)</h4>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={newWhitelist}
                onChange={(e) => setNewWhitelist(e.target.value)}
                placeholder="e.g., Your Company Name"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                disabled={!config.enabled}
              />
              <button
                onClick={handleAddWhitelist}
                disabled={!config.enabled || !newWhitelist.trim()}
                className="px-3 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add
              </button>
            </div>
            {config.whitelist?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {config.whitelist.map((term, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded text-sm"
                  >
                    {term}
                    <button
                      onClick={() => handleRemoveWhitelist(index)}
                      className="text-gray-400 hover:text-red-500"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Custom Replacements */}
          <div className={!config.enabled ? 'opacity-50' : ''}>
            <h4 className="text-sm font-medium text-gray-700 mb-3">Custom Replacements</h4>
            <div className="space-y-2 mb-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newPattern.name}
                  onChange={(e) => setNewPattern({ ...newPattern, name: e.target.value })}
                  placeholder="Label"
                  className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  disabled={!config.enabled}
                />
                <input
                  type="text"
                  value={newPattern.find}
                  onChange={(e) => setNewPattern({ ...newPattern, find: e.target.value })}
                  placeholder="Find text..."
                  className={`flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500 ${newPattern.is_regex ? 'font-mono' : ''}`}
                  disabled={!config.enabled}
                />
                <span className="flex items-center text-gray-400">→</span>
                <input
                  type="text"
                  value={newPattern.replace}
                  onChange={(e) => setNewPattern({ ...newPattern, replace: e.target.value })}
                  placeholder="Replace with..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  disabled={!config.enabled}
                />
              </div>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm text-gray-600">
                  <input
                    type="checkbox"
                    checked={newPattern.is_regex}
                    onChange={(e) => setNewPattern({ ...newPattern, is_regex: e.target.checked })}
                    disabled={!config.enabled}
                    className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                  />
                  Use regex pattern
                </label>
                <button
                  onClick={handleAddPattern}
                  disabled={!config.enabled || !newPattern.name || !newPattern.find || !newPattern.replace}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Add Rule
                </button>
              </div>
            </div>
            {config.custom_patterns?.length > 0 && (
              <div className="space-y-2">
                {config.custom_patterns.map((pattern, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm"
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <span className="font-medium text-gray-700 shrink-0">{pattern.name}:</span>
                      <code className={`text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded truncate ${pattern.is_regex ? 'font-mono' : ''}`}>
                        {pattern.find}
                      </code>
                      <span className="text-gray-400 shrink-0">→</span>
                      <code className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded truncate">
                        {pattern.replace}
                      </code>
                      {pattern.is_regex && (
                        <span className="text-xs text-purple-600 bg-purple-100 px-1.5 py-0.5 rounded shrink-0">
                          regex
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => handleRemovePattern(index)}
                      className="text-gray-400 hover:text-red-500 ml-2 shrink-0"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs text-gray-400 mt-2">
              Example: Find "Acme Corp" → Replace with "CompanyA"
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default SanitizationSettings;
