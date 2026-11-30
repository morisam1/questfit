import { render } from 'preact';
import '@fontsource-variable/bricolage-grotesque/standard.css';
import './styles.css';
import './lib/theme';
import { App } from './app';

render(<App />, document.getElementById('app')!);
