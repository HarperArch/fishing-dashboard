import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Spots } from './pages/Spots';
import { Regulations } from './pages/Regulations';
import { Reports } from './pages/Reports';
import { CatchLog } from './pages/CatchLog';
import { Gear } from './pages/Gear';

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="spots" element={<Spots />} />
        <Route path="regulations" element={<Regulations />} />
        <Route path="reports" element={<Reports />} />
        <Route path="log" element={<CatchLog />} />
        <Route path="gear" element={<Gear />} />
      </Route>
    </Routes>
  );
}

export default App;
