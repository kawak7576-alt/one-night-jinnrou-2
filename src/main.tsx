import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// If opened in an independent browser tab/window (outside AI Studio editor iframe) on the dev URL,
// automatically redirect to the public shared URL (ais-pre-) so the user and friends always see the public version.
if (typeof window !== 'undefined' && window.self === window.top) {
  if (window.location.hostname.startsWith('ais-dev-')) {
    const publicHost = window.location.hostname.replace('ais-dev-', 'ais-pre-');
    window.location.replace(`https://${publicHost}${window.location.pathname}${window.location.search}${window.location.hash}`);
  }
}

createRoot(document.getElementById('root')!).render(<App />);
