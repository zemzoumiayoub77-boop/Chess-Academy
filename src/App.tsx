import { HashRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import BoardPage from './pages/BoardPage'
import Dashboard from './pages/Dashboard'
import LessonPlayer from './pages/LessonPlayer'
import ComputerPage from './pages/ComputerPage'
import ProgressPage from './pages/ProgressPage'
import TeacherPage from './pages/TeacherPage'
import TwoPlayerPage from './pages/TwoPlayerPage'
import TournamentPage from './pages/TournamentPage'
import PuzzlesPage from './pages/PuzzlesPage'
import OpeningsPage from './pages/OpeningsPage'
import OpeningView from './pages/OpeningView'
import LessonsPage from './pages/LessonsPage'
import Placeholder from './pages/Placeholder'
import Settings from './pages/Settings'
import { SECTIONS } from './nav'
import { SettingsProvider } from './state/settings'

// HashRouter : les liens fonctionnent hors ligne, depuis n'importe quel serveur local, sans réécriture d'URL.
export default function App() {
  return (
    <SettingsProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/board" element={<BoardPage />} />
            <Route path="/learn" element={<LessonsPage />} />
            <Route path="/pieces" element={<LessonsPage />} />
            <Route path="/rules" element={<LessonsPage />} />
            <Route path="/tactics" element={<LessonsPage />} />
            <Route path="/strategy" element={<LessonsPage />} />
            <Route path="/middlegame" element={<LessonsPage />} />
            <Route path="/endgames" element={<LessonsPage />} />
            <Route path="/computer" element={<ComputerPage />} />
            <Route path="/two-players" element={<TwoPlayerPage />} />
            <Route path="/tournament" element={<TournamentPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/teacher" element={<TeacherPage />} />
            <Route path="/puzzles" element={<PuzzlesPage />} />
            <Route path="/puzzles/:id" element={<PuzzlesPage />} />
            <Route path="/lesson/:id" element={<LessonPlayer />} />
            <Route path="/openings" element={<OpeningsPage />} />
            <Route path="/opening/:id" element={<OpeningView />} />
            {SECTIONS.filter((s) => !s.implemented).map((s) => (
              <Route key={s.id} path={s.path} element={<Placeholder />} />
            ))}
            <Route path="*" element={<Dashboard />} />
          </Route>
        </Routes>
      </HashRouter>
    </SettingsProvider>
  )
}
