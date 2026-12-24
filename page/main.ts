import '@fontsource/limelight/latin-400.css';
import '@fontsource/josefin-sans/latin-400.css';
import '@fontsource/josefin-sans/latin-600.css';
import './style.css';

import { LOADING, startFeed } from './feed';
import { showList } from './list-view';
import { showView } from './park-view';
import { createStore, freshState } from './store';

const store = createStore(freshState(Date.now(), LOADING));
showList(store);
showView(store);
startFeed(store);
