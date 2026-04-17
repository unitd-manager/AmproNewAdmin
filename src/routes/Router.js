/* eslint-disable */
import React, { lazy, useMemo } from 'react';
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import FullLayout from '../layouts/FullLayout';
import LoginFormik from '../views/auth/LoginFormik';
import UserToken from '../components/UserToken';
import Loadable from '../layouts/loader/Loadable';

/* ================================
   🔥 AUTO IMPORT MODULES
================================ */
const tableModules = import.meta.glob(['../views/smartconTables/*.{js,jsx}', '!../views/smartconTables/*.test.{js,jsx}']);
const editModules = import.meta.glob(['../views/EditData/*.{js,jsx}', '!../views/EditData/*.test.{js,jsx}']);
const detailModules = import.meta.glob(['../views/detailTable/*.{js,jsx}', '!../views/detailTable/*.test.{js,jsx}']);
const componentModules = import.meta.glob(['../components/**/*.{js,jsx}', '!../components/UserToken.js', '!../components/**/*.test.{js,jsx}']);

const SalesCreditTable = Loadable(lazy(() => import('../views/smartconTables/SalesCredit')));

/* ================================
   🔧 HELPERS
================================ */
const normalize = (str = '') =>
  str.toLowerCase().replace(/[^a-z0-9]/g, '');

const getFileName = (path) =>
  path.split(/[/\\]/).pop().replace(/\.(js|jsx)$/i, '');

const findModule = (modules, name) => {
  const target = normalize(name);

  const match = Object.entries(modules).find(([path]) => {
    const file = normalize(getFileName(path));
    return file === target;
  });

  return match ? match[1] : null;
};

/* ================================
   🧠 SMART RESOLVER
================================ */
const resolveComponent = (segment = '') => {
  if (!segment) return null;

  const lower = segment.toLowerCase();

  // 🔹 Edit pages
  if (lower.endsWith('edit')) {
    const editStem = segment.slice(0, -4);
    return (
      findModule(editModules, segment) ||
      findModule(editModules, `${editStem}Edit`) ||
      findModule(editModules, `${editStem}edit`)
    );
  }

  // 🔹 Detail pages
  if (lower.endsWith('details') || lower.endsWith('detail')) {
    const detailStem = lower.endsWith('details') ? segment.slice(0, -7) : segment.slice(0, -6);
    return (
      findModule(detailModules, segment) ||
      findModule(detailModules, `${detailStem}Details`) ||
      findModule(detailModules, `${detailStem}Detail`)
    );
  }

  // 🔹 Table pages
  let table = findModule(tableModules, segment);
  if (table) return table;

  // 🔹 Fallback: check edit modules directly (handles names like PaymodeEditCL)
  const editFallback = findModule(editModules, segment);
  if (editFallback) return editFallback;

  // 🔹 Fallback: check detail modules directly
  const detailFallback = findModule(detailModules, segment);
  if (detailFallback) return detailFallback;

  // 🔹 Components (WeeklySchedule, Modals, etc.)
  const component = findModule(componentModules, segment);
  if (component) return component;

  return null;
};

/* ================================
   📄 AUTO PAGE LOADER
================================ */
const AutoPage = () => {
  const { segment } = useParams();

  const Component = useMemo(() => {
    const loader = resolveComponent(segment);

    if (!loader) {
      return () => (
        <div style={{ padding: '20px' }}>
          <h4>❌ Page Not Found</h4>
          <p>{segment}</p>
        </div>
      );
    }

    return Loadable(lazy(loader));
  }, [segment]);

  return <Component />;
};

/* ================================
   🚀 ROUTER
================================ */
const Routernew = () => {
  const { token, setToken } = UserToken();

  // 🔐 Auth handling
  if (!token) {
    return (
      <Routes>
        <Route path="/login" element={<LoginFormik setToken={setToken} />} />
        <Route path="*" element={<LoginFormik setToken={setToken} />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<FullLayout />}>

        {/* Default Page */}
        <Route index element={<Navigate to="/Dashboard" replace />} />

        {/* Explicit high-priority routes */}
        <Route path="SalesCredit" element={<SalesCreditTable />} />

        {/* 🔥 Fully Dynamic Routing */}
        <Route path=":segment" element={<AutoPage />} />
        <Route path=":segment/:id" element={<AutoPage />} />
        <Route path=":segment/:id/:extraId" element={<AutoPage />} />

      </Route>

      {/* Redirect unknown routes */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default Routernew;