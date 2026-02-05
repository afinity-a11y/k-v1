import React, { useState } from 'react';

const SanitizationSettings = ({ config, onChange }) => {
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
    { key: 'company_names', label: 'Company Names', description: 'Inc, LLC, Corp, etc.', icon: '🏢' },
    { key: 'pricing', label: 'Pricing & Amounts', description: '$X,XXX, USD values', icon: '💰' },
    { key: 'emails', label: 'Email Addresses', description: 'user@domain.com', icon: '📧' },
    { key: 'phone_numbers', label: 'Phone Numbers', description: '+1 (XXX) XXX-XXXX', icon: '📞' },
    { key: 'bank_details', label: 'Bank Details', description: 'Account numbers, SWIFT', icon: '🏦' },
    { key: 'tax_ids', label: 'Tax IDs', description: 'EIN, TIN, VAT numbers', icon: '📋' },
  ];

  return (
    <div className="space-y-6">
      {/* Main Toggle Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors ${
              config.enabled 
                ? 'bg-gradient-to-br from-green-400 to-emerald-500' 
                : 'bg-gray-100'
            }`}>
              <svg className={`w-7 h-7 ${config.enabled ? 'text-white' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Data Protection</h3>
              <p className="text-sm text-gray-500">
                {config.enabled 
                  ? 'Sensitive data is being masked before reaching the AI' 
                  : 'Protection is disabled - data sent as-is'}
              </p>
            </div>
          </div>
          
          <button
            onClick={() => onChange({ ...config, enabled: !config.enabled })}
            className={`relative w-14 h-7 rounded-full transition-colors ${
              config.enabled ? 'bg-green-500' : 'bg-gray-300'
            }`}
          >
            <div className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow-md transition-transform ${
              config.enabled ? 'translate-x-8' : 'translate-x-1'
            }`} />
          </button>
        </div>
      </div>

      {/* Entity Types Card */}
      <div className={`bg-white rounded-2xl border border-gray-200 p-6 transition-opacity ${!config.enabled ? 'opacity-50' : ''}`}>
        <h4 className="text-sm font-semibold text-gray-900 mb-4">Protected Entity Types</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {entityTypes.map(({ key, label, description, icon }) => (
            <button
              key={key}
              onClick={() => config.enabled && handleToggle(key)}
              disabled={!config.enabled}
              className={`flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all ${
                config[key] && config.enabled
                  ? 'border-green-500 bg-green-50'
                  : 'border-gray-100 hover:border-gray-200 bg-gray-50'
              } ${!config.enabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <span className="text-2xl">{icon}</span>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900">{label}</p>
                <p className="text-xs text-gray-500 truncate">{description}</p>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                config[key] && config.enabled
                  ? 'border-green-500 bg-green-500'
                  : 'border-gray-300'
              }`}>
                {config[key] && config.enabled && (
                  <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Whitelist Card */}
      <div className={`bg-white rounded-2xl border border-gray-200 p-6 transition-opacity ${!config.enabled ? 'opacity-50' : ''}`}>
        <h4 className="text-sm font-semibold text-gray-900 mb-2">Whitelist</h4>
        <p className="text-xs text-gray-500 mb-4">Terms that should never be masked (e.g., your company name)</p>
        
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={newWhitelist}
            onChange={(e) => setNewWhitelist(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddWhitelist()}
            placeholder="Enter term to whitelist..."
            className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            disabled={!config.enabled}
          />
          <button
            onClick={handleAddWhitelist}
            disabled={!config.enabled || !newWhitelist.trim()}
            className="px-5 py-2.5 bg-gray-900 text-white rounded-xl text-sm font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Add
          </button>
        </div>
        
        {config.whitelist?.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {config.whitelist.map((term, index) => (
              <span
                key={index}
                className="inline-flex items-center gap-2 px-3 py-1.5 bg-gray-100 rounded-lg text-sm group"
              >
                <span className="text-gray-700">{term}</span>
                <button
                  onClick={() => handleRemoveWhitelist(index)}
                  className="text-gray-400 hover:text-red-500 transition-colors"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Custom Replacements Card */}
      <div className={`bg-white rounded-2xl border border-gray-200 p-6 transition-opacity ${!config.enabled ? 'opacity-50' : ''}`}>
        <h4 className="text-sm font-semibold text-gray-900 mb-2">Custom Replacements</h4>
        <p className="text-xs text-gray-500 mb-4">Define your own find & replace rules</p>
        
        <div className="space-y-3 mb-4">
          <div className="grid grid-cols-12 gap-2">
            <input
              type="text"
              value={newPattern.name}
              onChange={(e) => setNewPattern({ ...newPattern, name: e.target.value })}
              placeholder="Label"
              className="col-span-2 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              disabled={!config.enabled}
            />
            <input
              type="text"
              value={newPattern.find}
              onChange={(e) => setNewPattern({ ...newPattern, find: e.target.value })}
              placeholder="Find..."
              className={`col-span-4 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-500 ${newPattern.is_regex ? 'font-mono' : ''}`}
              disabled={!config.enabled}
            />
            <input
              type="text"
              value={newPattern.replace}
              onChange={(e) => setNewPattern({ ...newPattern, replace: e.target.value })}
              placeholder="Replace with..."
              className="col-span-4 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              disabled={!config.enabled}
            />
            <button
              onClick={handleAddPattern}
              disabled={!config.enabled || !newPattern.name || !newPattern.find || !newPattern.replace}
              className="col-span-2 px-4 py-2.5 bg-gray-900 text-white rounded-xl text-sm font-medium hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Add
            </button>
          </div>
          
          <label className="flex items-center gap-2 text-sm text-gray-600 pl-1">
            <input
              type="checkbox"
              checked={newPattern.is_regex}
              onChange={(e) => setNewPattern({ ...newPattern, is_regex: e.target.checked })}
              disabled={!config.enabled}
              className="w-4 h-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
            />
            Use regex pattern
          </label>
        </div>
        
        {config.custom_patterns?.length > 0 && (
          <div className="space-y-2">
            {config.custom_patterns.map((pattern, index) => (
              <div
                key={index}
                className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl text-sm group"
              >
                <span className="font-medium text-gray-500 w-20 truncate">{pattern.name}</span>
                <code className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs truncate max-w-[150px]">
                  {pattern.find}
                </code>
                <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
                <code className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs truncate max-w-[150px]">
                  {pattern.replace}
                </code>
                {pattern.is_regex && (
                  <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded text-xs">regex</span>
                )}
                <button
                  onClick={() => handleRemovePattern(index)}
                  className="ml-auto text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SanitizationSettings;
