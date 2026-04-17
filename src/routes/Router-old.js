import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

const RouterOld = () => {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<div style={{ padding: '1rem' }}>App is running.</div>} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default RouterOld;
