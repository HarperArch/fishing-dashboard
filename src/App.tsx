import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Spots } from './pages/Spots';
import { FishingChat } from './pages/FishingChat';
import { Reports } from './pages/Reports';
import { CatchLog } from './pages/CatchLog';
import { Gear } from './pages/Gear';
import { OfflineReference } from './pages/OfflineReference';

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="spots" element={<Spots />} />
        <Route path="chat" element={<FishingChat />} />
        <Route path="reports" element={<Reports />} />
        <Route path="log" element={<CatchLog />} />
        <Route path="gear" element={<Gear />} />
        <Route path="reference" element={<OfflineReference />} />
      </Route>
    </Routes>
  );
}

export default App;
