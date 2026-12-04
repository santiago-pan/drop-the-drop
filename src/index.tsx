import ReactDOM from 'react-dom/client';
import App from './App';
import '@fontsource/fredoka/400';
import '@fontsource/fredoka/500';
import '@fontsource/fredoka/600';
import './index.css';

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement,
);

root.render(<App />);

