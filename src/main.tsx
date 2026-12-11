import { createRoot } from 'react-dom/client';
import Home from './App';
import './styles.css';
const view = window.location.pathname.replace(/\/+$/, '').endsWith('/peter') ? 'peter' : 'tiff';
createRoot(document.getElementById('root')!).render(<Home view={view}/>);
