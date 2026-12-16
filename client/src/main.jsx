import { createRoot } from 'react-dom/client';
import App from './App';
// الترتيب مهم: ستايل المكوّنات الأول، وبعدها ستايل الموقع، وبعدها الحركة (عشان تفوز في أي تعارض)
import './styles/legacy.css';
import './styles/fx.css';
import './styles/pro.css';
import './styles/store.css';
import './styles/design.css';

createRoot(document.getElementById('root')).render(<App />);

if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
