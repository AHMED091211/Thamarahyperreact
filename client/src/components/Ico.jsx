import sprite from '../lib/sprite.html?raw';

/* سبرايت الأيقونات (نفس رموز الموقع القديم بالظبط) */
export const Sprite = () => (
  <svg xmlns="http://www.w3.org/2000/svg" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: sprite }} />
);

export const Ico = ({ n, c = '' }) => (
  <svg className={('i ' + c).trim()}><use href={'#i-' + n} /></svg>
);
