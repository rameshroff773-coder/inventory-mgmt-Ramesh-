import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import PortalLayout from './components/PortalLayout.jsx';
import Landing from './pages/Landing.jsx';
import { Spinner } from './components/ui.jsx';

const Inventory = lazy(() => import('./pages/portal/Inventory.jsx'));
const AddStock = lazy(() => import('./pages/portal/AddStock.jsx'));
const Cut = lazy(() => import('./pages/portal/Cut.jsx'));
const History = lazy(() => import('./pages/portal/History.jsx'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard.jsx'));
const Products = lazy(() => import('./pages/admin/Products.jsx'));
const Vendors = lazy(() => import('./pages/admin/Vendors.jsx'));

const shared = (
  <>
    <Route path="inventory" element={<Inventory />} />
    <Route path="add-stock" element={<AddStock />} />
    <Route path="cut" element={<Cut />} />
    <Route path="history" element={<History />} />
  </>
);

export default function App() {
  return (
    <Suspense fallback={<Spinner full />}>
      <Routes>
        <Route path="/" element={<Landing section="home" />} />
        <Route path="/products" element={<Landing section="products" />} />
        <Route path="/industries" element={<Landing section="industries" />} />
        <Route path="/capabilities" element={<Landing section="capabilities" />} />
        <Route path="/contact" element={<Landing section="contact" />} />

        <Route path="/employee" element={<PortalLayout kind="employee" />}>
          <Route index element={<Navigate to="inventory" replace />} />
          {shared}
        </Route>
        <Route path="/admin" element={<PortalLayout kind="admin" />}>
          <Route index element={<Dashboard />} />
          {shared}
          <Route path="products" element={<Products />} />
          <Route path="vendors" element={<Vendors />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
