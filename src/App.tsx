import { HashRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './store/context';
import { AppShell } from './components/layout/AppShell';
import { HomeScreen } from './screens/HomeScreen';
import { ListDetailScreen } from './screens/ListDetailScreen';
import { ImportScreen } from './screens/ImportScreen';
import { PickScreen } from './screens/PickScreen';
import { ResultScreen } from './screens/ResultScreen';

export default function App() {
  return (
    <AppProvider>
      <HashRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<HomeScreen />} />
            <Route path="/list/:listId" element={<ListDetailScreen />} />
            <Route path="/import" element={<ImportScreen />} />
            <Route path="/pick" element={<PickScreen />} />
            <Route path="/result/:placeId" element={<ResultScreen />} />
          </Route>
        </Routes>
      </HashRouter>
    </AppProvider>
  );
}
