import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { HourlyDetail } from './pages/HourlyDetail';
import { WeeklyOutlook } from './pages/WeeklyOutlook';
import { Spots } from './pages/Spots';
import { AddSpot } from './pages/AddSpot';
import { FishingChat } from './pages/FishingChat';
import { Reports } from './pages/Reports';
import { CatchLog } from './pages/CatchLog';
import { Gear } from './pages/Gear';
import { OfflineReference } from './pages/OfflineReference';
import { Regulations } from './pages/Regulations';
import { Help } from './pages/Help';

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="hourly" element={<HourlyDetail />} />
        <Route path="outlook" element={<WeeklyOutlook />} />
        <Route path="spots" element={<Spots />} />
        <Route path="spots/new" element={<AddSpot />} />
        <Route path="chat" element={<FishingChat />} />
        <Route path="reports" element={<Reports />} />
        <Route path="log" element={<CatchLog />} />
        <Route path="gear" element={<Gear />} />
        <Route path="reference" element={<OfflineReference />} />
        <Route path="regulations" element={<Regulations />} />
        <Route path="help" element={<Help />} />
      </Route>
    </Routes>
  );
}

export default App;
