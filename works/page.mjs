import { mountWorks } from './ui.mjs';
import { finishedSupport } from '../make/capabilities.mjs';

const gallery = mountWorks(document.getElementById('works'), {
  supports: recipe => finishedSupport(recipe).supported === true,
  onOpen: ({ id }) => {
    window.location.assign('/make/?work=' + encodeURIComponent(id));
  },
});
window.addEventListener('pageshow', event => { if (event.persisted) gallery.refresh(); });
