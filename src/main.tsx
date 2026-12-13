import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './responsive-fixes.css';
import './i18n'; // Initialize i18next

createRoot(document.getElementById('root')!).render(<App />);
