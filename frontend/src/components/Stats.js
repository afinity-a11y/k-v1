import React from 'react';

const Stats = ({ totalDocuments, totalChunks }) => {
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
        <div className="text-3xl font-bold">{totalDocuments}</div>
        <div className="text-blue-100 text-sm mt-1">Documents</div>
      </div>
      <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white">
        <div className="text-3xl font-bold">{totalChunks}</div>
        <div className="text-purple-100 text-sm mt-1">Chunks</div>
      </div>
    </div>
  );
};

export default Stats;
